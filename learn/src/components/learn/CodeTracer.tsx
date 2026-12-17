"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { freshNamespace, getPyodide, prepare } from "./pyodide";

// "Watch it run": plays a short program one line at a time. The line that
// just ran is lit up, and a panel shows the watched variables after it, with
// anything that changed flashed. The steps aren't scripted by hand: the code
// really runs in Pyodide under Python's own line tracer (sys.settrace), so
// the animation always matches what Python does.

type Frame = { line: number | null; vars: Record<string, string | null>; out: string };

// Python that runs `src` under a line tracer and returns the frames as JSON.
// JSON string literals are also valid Python string literals.
function tracerSource(prelude: string, src: string, watch: string[]) {
  return `
import sys, io, json, contextlib
_G = {}
exec(${JSON.stringify(prelude)}, _G)
_SRC = ${JSON.stringify(src)}
_WATCH = ${JSON.stringify(watch)}
_frames = []
_out = io.StringIO()

def _fmt(v):
    if type(v).__module__.startswith("numpy") and getattr(v, "ndim", 1) == 0: return _fmt(v.item())
    if type(v).__name__ in ("Series", "DataFrame"): return type(v).__name__ + " (" + str(len(v)) + " rows)"
    if isinstance(v, bool): return repr(v)
    if isinstance(v, float): return repr(round(v, 4))
    if isinstance(v, (int, str)): return repr(v)
    if isinstance(v, list):
        items = [_fmt(x) for x in v]
        if len(items) > 6: items = items[:3] + ["…"] + items[-2:]
        return "[" + ", ".join(items) + "]"
    return repr(v)

def _snap(g, l):
    d = {}
    for e in _WATCH:
        try: d[e] = _fmt(eval(e, g, l))
        except Exception: d[e] = None
    return d

def _tr(frame, event, arg):
    if frame.f_code.co_filename != "<lesson>": return None
    if event == "line" and len(_frames) < 400:
        _frames.append({"line": frame.f_lineno, "vars": _snap(frame.f_globals, frame.f_locals), "out": _out.getvalue()})
    return _tr

_code = compile(_SRC, "<lesson>", "exec")
with contextlib.redirect_stdout(_out):
    sys.settrace(_tr)
    try:
        exec(_code, _G)
    finally:
        sys.settrace(None)
_frames.append({"line": None, "vars": _snap(_G, _G), "out": _out.getvalue()})
json.dumps(_frames)
`;
}

export function CodeTracer({
  code,
  prelude = "",
  watch,
  captions = {},
  speedMs = 1300,
  files,
}: {
  /** Data files from public/data/learn/ the code reads. */
  files?: string[];
  code: string;
  prelude?: string;
  /** Variables or expressions to show, e.g. ["i", "closes[i]"]. */
  watch: string[];
  /** Line number (from 1) -> one-sentence explanation shown while it's lit. */
  captions?: Record<number, string>;
  speedMs?: number;
}) {
  const [frames, setFrames] = useState<Frame[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  async function load(): Promise<Frame[] | null> {
    if (frames) return frames;
    setLoading(true);
    setError("");
    try {
      const py = await getPyodide();
      await prepare(py, prelude + "\n" + code, files);
      const ns = freshNamespace(py);
      const raw = (await py.runPythonAsync(tracerSource(prelude, code, watch), { globals: ns })) as string;
      ns.destroy?.();
      // Frame k = "line k just ran": its line, with the state *after* it,
      // which is what the tracer saw at the start of the next line.
      const t = JSON.parse(raw) as Frame[];
      const shown = t.slice(0, -1).map((f, k) => ({ line: f.line, vars: t[k + 1].vars, out: t[k + 1].out }));
      setFrames(shown);
      return shown;
    } catch (e) {
      setError(e instanceof Error ? e.message.split("\n").slice(-1)[0] : String(e));
      return null;
    } finally {
      setLoading(false);
    }
  }

  // Autoplay: advance one frame per tick, stop at the end.
  useEffect(() => {
    if (!playing || !frames) return;
    if (idx >= frames.length - 1) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- stop at the last frame
      setPlaying(false);
      return;
    }
    timer.current = setTimeout(() => setIdx((i) => i + 1), speedMs);
    return () => clearTimeout(timer.current);
  }, [playing, idx, frames, speedMs]);

  async function play() {
    const f = await load();
    if (!f) return;
    if (idx >= f.length - 1) setIdx(0);
    setPlaying(true);
  }
  async function step(d: number) {
    setPlaying(false);
    const wasLoaded = frames !== null;
    const f = await load();
    if (!f) return;
    // The first Step press only loads and shows frame 1; after that, move.
    if (!wasLoaded) return setIdx(0);
    setIdx((i) => Math.min(Math.max(i + d, 0), f.length - 1));
  }

  const lines = code.split("\n");
  const cur = frames?.[idx];
  const prev = frames && idx > 0 ? frames[idx - 1] : null;
  const started = frames !== null;
  const atEnd = started && idx === frames.length - 1;
  // A loop's last visit to its header (jumping back *up* on the final frame)
  // is Python finding nothing left, not starting another round.
  const loopExit = atEnd && prev?.line != null && cur?.line != null && cur.line < prev.line;
  const caption = loopExit
    ? "Nothing left to loop over, so the loop ends. Done."
    : cur?.line
      ? captions[cur.line]
      : undefined;

  return (
    <div className="my-5 overflow-hidden rounded-[var(--radius)] border border-accent/40 bg-background">
      <div className="flex items-center justify-between border-b border-border bg-panel px-3 py-1.5">
        <span className="text-[10px] caps text-accent">watch it run</span>
        {started && (
          <span className="text-[11px] tabular-nums text-zinc-500">
            step {idx + 1} of {frames.length}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[1fr_15rem]">
        {/* The code, with the line that just ran lit up. */}
        <pre className="overflow-x-auto py-2 font-mono text-[13px] leading-6">
          {lines.map((l, i) => {
            const on = started && cur?.line === i + 1;
            return (
              <div
                key={i}
                className={`flex px-3 transition-colors duration-300 ${on ? "bg-accent/15 text-foreground" : "text-foreground/70"}`}
              >
                <span className={`w-6 shrink-0 select-none text-right ${on ? "text-accent" : "text-zinc-600"}`}>
                  {on ? "▶" : i + 1}
                </span>
                <span className="ml-3 whitespace-pre">{l || " "}</span>
              </div>
            );
          })}
        </pre>

        {/* Variables after that line ran. */}
        <div className="border-t border-border bg-panel/60 p-3 sm:border-l sm:border-t-0">
          <p className="text-[10px] caps text-zinc-500">variables</p>
          <dl className="mt-2 space-y-1.5 font-mono text-[12px]">
            {watch.map((w) => {
              const v = cur?.vars[w] ?? null;
              const changed = started && prev !== null && prev.vars[w] !== v;
              return (
                <div key={w} className="flex items-baseline justify-between gap-2">
                  <dt className="shrink-0 text-zinc-500">{w}</dt>
                  <dd
                    key={`${w}-${idx}`}
                    className={`min-w-0 break-all text-right ${v === null ? "text-zinc-600" : "text-foreground"} ${
                      changed ? "learn-flash" : ""
                    }`}
                  >
                    {v ?? "—"}
                  </dd>
                </div>
              );
            })}
          </dl>
          {started && cur?.out && (
            <>
              <p className="mt-3 text-[10px] caps text-zinc-500">printed so far</p>
              <pre className="mt-1 max-h-32 overflow-y-auto whitespace-pre-wrap font-mono text-[12px] text-foreground">{cur.out}</pre>
            </>
          )}
        </div>
      </div>

      <div className="min-h-[2.75rem] border-t border-border px-3 py-2 text-[14px] leading-6 text-foreground/85">
        {!started
          ? "Press Play to watch Python run this code one line at a time."
          : (caption ?? " ") + (atEnd && !loopExit ? " That's the whole program." : "")}
        {error && <span className="text-bad"> Error: {error}</span>}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border bg-panel px-3 py-2">
        {playing ? (
          <Button onClick={() => setPlaying(false)}>Pause</Button>
        ) : (
          <Button onClick={() => void play()} loading={loading} loadingLabel="Loading Python">
            {started && idx >= frames.length - 1 ? "Replay" : "Play"}
          </Button>
        )}
        <Button variant="outline" onClick={() => void step(-1)} disabled={!started || idx === 0}>
          ◀ Back
        </Button>
        <Button variant="outline" onClick={() => void step(1)} disabled={started && idx >= frames.length - 1}>
          Step ▶
        </Button>
        <span className="hidden text-[11px] text-zinc-500 sm:inline">Use Step to go at your own pace.</span>
      </div>
    </div>
  );
}

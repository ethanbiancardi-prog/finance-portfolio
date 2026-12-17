"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui";
import { freshNamespace, getPyodide, markPassed, prepare, takeFigures, type Pyodide } from "./pyodide";

// An editable Python box that runs in the visitor's own browser via Pyodide
// (see ./pyodide.ts). No server, no key.
//
// Each run gets a fresh, empty namespace, so a cell only sees its own code
// plus its `prelude` (data the lesson hands you, like a list of prices).
// If the cell has a `check`, that hidden Python runs afterwards in the same
// namespace and raises AssertionError("hint") when the answer is wrong.
// Passing it is remembered (markPassed), which unlocks Next in focus mode.

// Python tracebacks are long; a beginner needs the last line ("NameError: ...").
// `withLine` is off for the hidden check, whose line numbers mean nothing to the learner.
function shortError(e: unknown, withLine = true): string {
  const text = e instanceof Error ? e.message : String(e);
  const lines = text.trim().split("\n");
  const last = lines[lines.length - 1];
  if (!withLine) return last;
  // Point at the line in *their* code, when Python says which one.
  const where = [...lines].reverse().find((l) => l.includes('File "<exec>"'));
  const lineNo = where?.match(/line (\d+)/)?.[1];
  return lineNo ? `${last}  (line ${lineNo})` : last;
}

type Status = "idle" | "loading" | "running" | "pass" | "fail" | "error";

export function PythonCell({
  id,
  starter,
  solution,
  prelude = "",
  check,
  hint,
  rows,
  errorHelp,
  files,
}: {
  /** Friendly explanations for errors a beginner is likely to hit here:
   *  if Python's error message contains the key, the value is shown first. */
  errorHelp?: Record<string, string>;
  /** Unique per lesson; your edits are saved in this browser under it. */
  id: string;
  starter: string;
  solution?: string;
  prelude?: string;
  check?: string;
  hint?: string;
  rows?: number;
  /** Data files from public/data/learn/ the code reads, e.g. ["aapl.csv"]. */
  files?: string[];
}) {
  const storageKey = `learn:cell:${id}`;
  const [code, setCode] = useState(starter);
  const [output, setOutput] = useState("");
  const [figures, setFigures] = useState<string[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const [showHint, setShowHint] = useState(false);

  // Restore saved work after hydration (localStorage isn't there on the server).
  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from storage
    if (saved !== null) setCode(saved);
  }, [storageKey]);

  function update(next: string) {
    setCode(next);
    localStorage.setItem(storageKey, next);
  }

  async function run() {
    setOutput("");
    setFigures([]);
    setMessage("");
    let py: Pyodide;
    try {
      setStatus("loading");
      py = await getPyodide();
      await prepare(py, [prelude, code, check ?? ""].join("\n"), files);
    } catch (e) {
      setStatus("error");
      setMessage(e instanceof Error ? e.message : String(e));
      return;
    }
    setStatus("running");
    const out: string[] = [];
    py.setStdout({ batched: (s) => out.push(s) });
    py.setStderr({ batched: (s) => out.push(s) });
    const ns = freshNamespace(py);
    try {
      if (prelude) await py.runPythonAsync(prelude, { globals: ns });
      await py.runPythonAsync(code, { globals: ns });
    } catch (e) {
      setOutput(out.join("\n"));
      await takeFigures(py).catch(() => []);
      setStatus("error");
      const m = shortError(e);
      const help = Object.entries({ "name '___' is not defined": "A blank (___) is still empty. Replace it with your answer.", ...errorHelp }).find(([k]) => m.includes(k))?.[1];
      setMessage(help ? `${help}  (Python said: ${m})` : m);
      ns.destroy?.();
      return;
    }
    setOutput(out.join("\n"));
    setFigures(await takeFigures(py).catch(() => []));
    if (!check) {
      setStatus("idle");
      ns.destroy?.();
      return;
    }
    try {
      await py.runPythonAsync(check, { globals: ns });
      setStatus("pass");
      setMessage("Correct.");
      markPassed(id);
    } catch (e) {
      setStatus("fail");
      const m = shortError(e, false).replace(/^AssertionError:?\s*/, "");
      setMessage(m || "Not quite. Check your answer and try again.");
    } finally {
      ns.destroy?.();
    }
  }

  // Tab indents (Python cares about indentation); Ctrl/Cmd+Enter runs.
  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      void run();
      return;
    }
    if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      const t = e.currentTarget;
      const { selectionStart: a, selectionEnd: b } = t;
      const next = code.slice(0, a) + "    " + code.slice(b);
      update(next);
      requestAnimationFrame(() => t.setSelectionRange(a + 4, a + 4));
    }
  }

  const busy = status === "loading" || status === "running";
  const lineCount = rows ?? Math.max(4, code.split("\n").length + 1);

  return (
    <div className="my-4 overflow-hidden rounded-[var(--radius)] border border-border bg-background">
      <textarea
        value={code}
        onChange={(e) => update(e.target.value)}
        onKeyDown={onKeyDown}
        rows={lineCount}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        aria-label="Python code"
        className="block w-full resize-y bg-transparent p-3 font-mono text-[13px] leading-5 text-foreground outline-none"
      />
      <div className="flex flex-wrap items-center gap-2 border-t border-border bg-panel px-3 py-2">
        <Button onClick={() => void run()} loading={busy} loadingLabel={status === "loading" ? "Loading Python" : "Running"}>
          Run
        </Button>
        <span className="hidden text-[10px] text-zinc-600 sm:inline">Ctrl + Enter</span>
        <span className="flex-1" />
        {hint && (
          <Button variant="outline" onClick={() => setShowHint((h) => !h)}>
            Hint
          </Button>
        )}
        {solution && (
          <Button variant="outline" onClick={() => update(solution)}>
            Show answer
          </Button>
        )}
        <Button variant="outline" onClick={() => update(starter)}>
          Reset
        </Button>
      </div>
      {showHint && hint && (
        <p className="border-t border-border px-3 py-2 text-[14px] leading-6 text-foreground/80">
          <span className="caps text-[10px] text-accent">hint · </span>
          {hint}
        </p>
      )}
      {(output || message || figures.length > 0) && (
        <div className="border-t border-border px-3 py-2">
          {output && (
            <pre className="overflow-x-auto whitespace-pre font-mono text-[13px] leading-5 text-foreground">{output}</pre>
          )}
          {figures.map((src, k) => (
            // eslint-disable-next-line @next/next/no-img-element -- a PNG the code just drew, not a site asset
            <img key={k} src={`data:image/png;base64,${src}`} alt="Chart drawn by your code" className="mt-2 w-full max-w-[40rem] rounded-sm bg-white" />
          ))}
          {message && (
            <p
              className={`text-[14px] leading-6 ${output ? "mt-1" : ""} ${
                status === "pass" ? "text-good" : status === "fail" || status === "error" ? "text-bad" : "text-zinc-400"
              }`}
            >
              {status === "pass" ? "✓ " : status === "fail" ? "✗ " : status === "error" ? "Error: " : ""}
              {message}
            </p>
          )}
        </div>
      )}
      {status === "loading" && (
        <p className="border-t border-border px-3 py-2 text-[11px] text-zinc-500">
          Downloading Python{/\b(pandas|matplotlib|numpy)\b/.test(prelude + code) ? " and its data tools" : ""} into your browser (first run only, can take 20 seconds)…
        </p>
      )}
    </div>
  );
}

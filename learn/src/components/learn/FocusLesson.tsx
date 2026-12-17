"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { hasPassed, onPassed } from "./pyodide";

// Focus mode: one step of a lesson on screen at a time, in a single readable
// column, with a progress bar and Back / Next. A step with a `gate` (the id of
// a checked PythonCell) unlocks Next once that check passes; "skip for now"
// is always there so nobody gets stuck. Your place is saved per lesson.

export type FocusStep = { title: string; gate?: string; body: ReactNode };

export function FocusLesson({ slug, steps }: { slug: string; steps: FocusStep[] }) {
  const placeKey = `learn:place:${slug}`;
  const [i, setI] = useState(0);
  const [passed, setPassed] = useState<Set<string>>(new Set());
  const top = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);

  // Restore place and earlier passes after hydration.
  useEffect(() => {
    const saved = Number(localStorage.getItem(placeKey));
    const done = new Set(steps.map((s) => s.gate).filter((g): g is string => !!g && hasPassed(g)));
    /* eslint-disable react-hooks/set-state-in-effect -- one-time restore from storage */
    if (saved > 0 && saved < steps.length) setI(saved);
    setPassed(done);
    /* eslint-enable react-hooks/set-state-in-effect */
    return onPassed((id) => setPassed((p) => new Set(p).add(id)));
  }, [placeKey, steps]);

  // Save place; bring the new step's top into view (not on first load).
  useEffect(() => {
    localStorage.setItem(placeKey, String(i));
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [i, placeKey]);

  const s = steps[i];
  const locked = !!s.gate && !passed.has(s.gate);
  const last = i === steps.length - 1;

  return (
    <div ref={top} className="mx-auto mt-6 w-full max-w-[44rem] scroll-mt-20">
      {/* Progress: one segment per step. Click a segment to jump. */}
      <div className="flex items-center gap-3">
        <div className="flex flex-1 gap-1" role="list" aria-label="Lesson progress">
          {steps.map((st, k) => (
            <button
              key={k}
              type="button"
              role="listitem"
              aria-label={`Step ${k + 1}: ${st.title}`}
              aria-current={k === i ? "step" : undefined}
              onClick={() => setI(k)}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                k === i ? "bg-accent" : k < i || (st.gate && passed.has(st.gate)) ? "bg-accent/45" : "bg-border"
              }`}
            />
          ))}
        </div>
        <span className="shrink-0 text-[11px] tabular-nums text-zinc-500">
          {i + 1} / {steps.length}
        </span>
      </div>

      <h2 className="mt-6 text-[22px] font-semibold leading-tight text-foreground">{s.title}</h2>

      {/* Reading column: larger, brighter type than the rest of the site. */}
      <div key={i} className="page-enter learn-prose mt-4 space-y-4 text-[16px] leading-7 text-foreground/85">
        {s.body}
      </div>

      <div className="mt-8 flex items-center gap-3 border-t border-border pt-4">
        <button
          type="button"
          onClick={() => setI((k) => Math.max(k - 1, 0))}
          disabled={i === 0}
          className="rounded-[var(--radius-sm)] border border-border px-3 py-1.5 text-[12px] caps text-zinc-400 transition-colors hover:border-accent hover:text-accent disabled:opacity-30"
        >
          ← Back
        </button>
        <span className="flex-1 text-right text-[13px] text-zinc-500">
          {locked && "Pass the check above to continue."}
        </span>
        {!last && (
          <>
            {locked && (
              <button type="button" onClick={() => setI((k) => k + 1)} className="text-[12px] text-zinc-500 underline underline-offset-4 hover:text-foreground">
                skip for now
              </button>
            )}
            <button
              type="button"
              onClick={() => setI((k) => k + 1)}
              disabled={locked}
              className="rounded-[var(--radius-sm)] bg-accent px-4 py-1.5 text-[12px] caps text-background transition-colors hover:bg-accent/85 disabled:cursor-not-allowed disabled:opacity-35"
            >
              Next →
            </button>
          </>
        )}
      </div>
    </div>
  );
}

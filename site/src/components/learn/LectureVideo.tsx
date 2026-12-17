"use client";

import { useState } from "react";

// An optional lecture video from a trusted source (MIT OpenCourseWare so far).
// Nothing loads from YouTube until it's clicked, and then only from the
// privacy-enhanced youtube-nocookie.com domain. Every video id here was
// checked against the official OCW course page before it was added.
export function LectureVideo({
  youtubeId,
  title,
  source,
  sourceUrl,
  why,
}: {
  youtubeId: string;
  title: string;
  /** e.g. "MIT 6.100L, Fall 2022 · Dr. Ana Bell" */
  source: string;
  sourceUrl: string;
  /** One line on what to watch it for. */
  why: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="my-5 overflow-hidden rounded-[var(--radius)] border border-border bg-panel">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5">
        <span className="text-[10px] caps text-zinc-500">optional lecture</span>
        <span className="text-[14px] text-foreground">{title}</span>
        <span className="flex-1" />
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="rounded-[var(--radius-sm)] border border-border px-2 py-1 text-[11px] caps text-zinc-400 transition-colors hover:border-accent hover:text-accent"
        >
          {open ? "Hide video" : "▶ Watch"}
        </button>
      </div>
      <p className="px-3 pb-2.5 text-[13px] leading-5 text-zinc-500">
        {why}{" "}
        <a href={sourceUrl} target="_blank" rel="noreferrer" className="text-accent underline decoration-accent/40 underline-offset-4">
          {source}
        </a>
      </p>
      {open && (
        <div className="relative aspect-video w-full border-t border-border bg-black">
          <iframe
            className="absolute inset-0 h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0`}
            title={title}
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
          />
        </div>
      )}
    </div>
  );
}

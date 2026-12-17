"use client";

import { useMemo, useState } from "react";
import { Callout, Card, Field, PageShell } from "@/components/ui";
import { NOTES } from "./content";

// Search matches title, summary, tags and glossary terms, so looking up a word
// someone half-remembers ("what's a margin") lands somewhere rather than
// returning nothing.
function haystack(note: (typeof NOTES)[number]) {
  return [note.title, note.body, note.label, ...note.tags, ...note.detail.glossary.map((g) => g.term)]
    .join(" ")
    .toLowerCase();
}

export default function Reference() {
  const [query, setQuery] = useState("");

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return NOTES.filter((n) => q === "" || haystack(n).includes(q)).sort((a, b) => a.level - b.level);
  }, [query]);

  return (
    <PageShell
      eyebrow="reference"
      title="Reference notes"
      description="One finance concept per note, ordered so each one only assumes what came before it. Plain English first, then the formula, then a worked example with real numbers."
    >
      <Callout label="new here?" className="mt-4">
        Start with <strong className="text-foreground">Reading an Income Statement</strong> and go down the list. Nothing here assumes
        you have taken a finance class, and every note says what to do if it is not clicking.
      </Callout>

      <div className="mt-5 sm:w-60">
        <Field
          label="Search"
          type="search"
          placeholder="margin, drawdown, risk..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {shown.length === 0 && (
        <p className="mt-6 text-xs leading-5 text-zinc-500">
          Nothing matches {`"${query}"`}. Try a plainer word, or clear the search to see all {NOTES.length} notes.
        </p>
      )}

      <div className="mt-4 space-y-2">
        {shown.map((note) => (
          <Card key={note.slug} href={`/reference/${note.slug}`} interactive>
            <h2 className="display text-[18px] text-foreground">{note.title}</h2>
            <p className="mt-2 max-w-2xl text-xs leading-5 text-zinc-400">{note.body}</p>
            <p className="mt-3 inline-block rounded-[var(--radius-sm)] border border-border bg-background px-2 py-1 font-mono text-[11px] text-zinc-400">
              {note.formula}
            </p>
            <p className="mt-3 text-[11px] caps text-accent">Read the note →</p>
          </Card>
        ))}
      </div>
    </PageShell>
  );
}

import Link from "next/link";
import { Callout, Card, PageShell, SectionHeader } from "@/components/ui";
import { WEEKS } from "./curriculum";

export default function LearnHome() {
  return (
    <PageShell
      eyebrow="prism learn"
      title="Quantitative finance, from zero"
      description="A four-week course: learn Python on real market data, then use it to build and test trading strategies. Every lesson runs Python right in this page, and every claim cites its original source."
    >
      <Callout label="how each lesson works" className="mt-4">
        Read a short explanation, run a worked example, then fill in the blanks in a code box. A hidden check tells you
        if your answer is right. Your code is saved in this browser, so you can come back to it.
      </Callout>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {WEEKS.map((w) => (
          <Card as="section" key={w.n}>
            <SectionHeader label={`week ${w.n}`} description={w.goal} />
            <p className="mt-2 text-sm font-medium text-foreground">{w.title}</p>
            <ol className="mt-3 divide-y divide-border/60 border-t border-border/60">
              {w.lessons.map((l, i) => (
                <li key={l.slug} className="flex gap-3 py-2">
                  <span className="w-5 shrink-0 text-[10px] tabular-nums text-zinc-600">
                    {w.n}.{i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    {l.ready ? (
                      <Link
                        href={`/learn/${l.slug}`}
                        className="text-xs text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent"
                      >
                        {l.title}
                      </Link>
                    ) : (
                      <span className="text-xs text-zinc-500">{l.title}</span>
                    )}
                    <p className="mt-0.5 text-[11px] leading-4 text-zinc-500">{l.blurb}</p>
                  </div>
                  {!l.ready && <span className="shrink-0 text-[10px] caps text-zinc-600">soon</span>}
                </li>
              ))}
            </ol>
          </Card>
        ))}
      </div>

      <p className="mt-6 text-[11px] text-zinc-500">Educational, not investment advice.</p>
    </PageShell>
  );
}

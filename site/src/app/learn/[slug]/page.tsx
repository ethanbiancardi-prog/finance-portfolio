import Link from "next/link";
import { notFound } from "next/navigation";
import type { ComponentType } from "react";
import { LESSONS } from "../curriculum";
import EventStudies from "../lessons/EventStudies";
import Functions from "../lessons/Functions";
import MatricesJustEnough from "../lessons/MatricesJustEnough";
import Momentum from "../lessons/Momentum";
import MovingAverageBacktest from "../lessons/MovingAverageBacktest";
import PairsTrading from "../lessons/PairsTrading";
import PandasIntro from "../lessons/PandasIntro";
import PositionSizing from "../lessons/PositionSizing";
import PythonOnPrices from "../lessons/PythonOnPrices";
import RiskAndReward from "../lessons/RiskAndReward";
import WhyBacktestsLie from "../lessons/WhyBacktestsLie";

// slug -> lesson body. Add a line here when a lesson is written (and flip
// its `ready` flag in curriculum.ts).
const BODIES: Record<string, ComponentType> = {
  "python-on-prices": PythonOnPrices,
  functions: Functions,
  "pandas-intro": PandasIntro,
  "risk-and-reward": RiskAndReward,
  "moving-average-backtest": MovingAverageBacktest,
  "why-backtests-lie": WhyBacktestsLie,
  momentum: Momentum,
  "matrices-just-enough": MatricesJustEnough,
  "position-sizing": PositionSizing,
  "event-studies": EventStudies,
  "pairs-trading": PairsTrading,
};

export function generateStaticParams() {
  return LESSONS.filter((l) => l.ready && BODIES[l.slug]).map((l) => ({ slug: l.slug }));
}

const linkClass =
  "text-[11px] caps text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent";

// A quiet, centred header (not the site's big PageShell) so the lesson
// column below has the reader's full attention.
export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const idx = LESSONS.findIndex((l) => l.slug === slug);
  const lesson = LESSONS[idx];
  const Body = BODIES[slug];
  if (!lesson || !lesson.ready || !Body) notFound();

  const weekLessons = LESSONS.filter((l) => l.week === lesson.week);
  const num = `${lesson.week}.${weekLessons.findIndex((l) => l.slug === slug) + 1}`;
  const next = LESSONS[idx + 1];

  return (
    <main className="flex w-full flex-1 flex-col bg-background px-4 pb-16 pt-6 sm:px-6">
      <div className="mx-auto w-full max-w-[44rem]">
        <Link href="/learn" className={linkClass}>
          ← curriculum
        </Link>
        <p className="mt-5 text-[11px] caps-wide text-zinc-500">
          week {lesson.week} · lesson {num}
        </p>
        <h1 className="mt-1 text-[28px] font-semibold leading-tight text-foreground">{lesson.title}</h1>
      </div>

      <Body />

      <div className="mx-auto mt-10 flex w-full max-w-[44rem] flex-wrap items-center justify-between gap-3 text-[11px]">
        <span className="text-zinc-500">Educational, not investment advice.</span>
        {next &&
          (next.ready ? (
            <Link href={`/learn/${next.slug}`} className={linkClass}>
              next lesson: {next.title} →
            </Link>
          ) : (
            <span className="caps text-zinc-600">next lesson: {next.title} (coming soon)</span>
          ))}
      </div>
    </main>
  );
}

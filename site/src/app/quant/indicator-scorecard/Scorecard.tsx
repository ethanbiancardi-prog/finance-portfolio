"use client";

// The Indicator Scorecard: for 13 classic chart signals, what each stock did
// over the next 5 / 20 / 60 trading days after the signal fired, compared with
// an average stock on an average day. Nothing is computed here: the numbers
// come from public/data/indicator-scorecard.json, built offline by
// site/scripts/indicator-scorecard.ts (math in lib/indicatorScorecard.ts).
import { Fragment, useEffect, useMemo, useState } from "react";
import {
  Callout,
  Card,
  ChartLoading,
  SectionHeader,
  StatCard,
  Tabs,
  tableCellClass,
  tableCellStrongClass,
  tableHeadCellClass,
  tableHeadRowClass,
  tableRowClass,
} from "@/components/ui";

type Verdict = "works" | "weak" | "opposite" | "none";
type Stat = {
  n: number;
  mean: number;
  edge: number;
  beat: number;
  t: number;
  periods: number;
  firstHalf: number;
  secondHalf: number;
  verdict: Verdict;
};
type Signal = {
  key: string;
  name: string;
  family: string;
  rule: string;
  expect: "up" | "down";
  events: number;
  stats: Record<string, Stat>;
  recent: { symbol: string; date: string }[];
};
type Data = {
  generated: string;
  start: string;
  end: string;
  split: string;
  stocks: number;
  cooldown: number;
  horizons: number[];
  baseline: Record<string, { mean: number; beat: number }>;
  signals: Signal[];
};

const HORIZON_TABS = [
  { key: "5", label: "Next week (5 days)" },
  { key: "20", label: "Next month (20 days)" },
  { key: "60", label: "Next 3 months (60 days)" },
] as const;
type HorizonKey = (typeof HORIZON_TABS)[number]["key"];

const VERDICT: Record<Verdict, { label: string; className: string; help: string }> = {
  works: { label: "Edge", className: "text-good", help: "Moved the way its fans say, strongly (t of 3+), in both halves of the period." },
  weak: { label: "Maybe", className: "text-foreground", help: "Right direction in both halves, but the evidence is thin (t between 2 and 3)." },
  opposite: { label: "Backwards", className: "text-bad", help: "Moved the opposite way to what its fans say, in both halves." },
  none: { label: "No edge", className: "text-zinc-500", help: "No reliable difference from an average day." },
};

const pct = (x: number, digits = 2) => (Number.isFinite(x) ? `${x > 0 ? "+" : ""}${(x * 100).toFixed(digits)}%` : "–");
const fmtDate = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

export default function Scorecard() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [h, setH] = useState<HorizonKey>("20");
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    fetch("/data/indicator-scorecard.json")
      .then((r) => {
        if (!r.ok) throw new Error("The results couldn't load.");
        return r.json();
      })
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "The results couldn't load."));
  }, []);

  const counts = useMemo(() => {
    const c: Record<Verdict, number> = { works: 0, weak: 0, opposite: 0, none: 0 };
    data?.signals.forEach((s) => c[s.stats[h].verdict]++);
    return c;
  }, [data, h]);

  if (error) return <p className="text-xs text-bad">{error}</p>;
  if (!data) return <ChartLoading className="h-64" />;

  const base = data.baseline[h];
  const years = `${data.start.slice(0, 4)}–${data.end.slice(0, 4)}`;
  const splitYear = Number(data.split.slice(0, 4));
  const totalEvents = data.signals.reduce((a, s) => a + s.events, 0);

  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatCard label="Signals tested" value={String(data.signals.length)} />
        <StatCard label="Times they fired" value={totalEvents.toLocaleString("en-US")} />
        <StatCard label="Stocks" value={String(data.stocks)} />
        <StatCard label="With a real edge" value={`${counts.works} of ${data.signals.length}`} />
      </div>

      <Card className="mt-4">
        <SectionHeader label="the scorecard" />
        <p className="mt-1 text-xs leading-5 text-zinc-500 dark:text-zinc-400">
          Each row: every time the signal fired on one of {data.stocks} large US stocks, {years}. &ldquo;Vs average day&rdquo; is how much
          better or worse the stock did than SPY afterwards, minus what an average stock on an average day did ({pct(base.mean)} over this
          horizon). Zero means the signal told you nothing.
        </p>
        <div className="mt-3">
          <Tabs tabs={[...HORIZON_TABS]} active={h} onChange={setH} />
        </div>

        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[20rem] text-left">
            <thead>
              <tr className={tableHeadRowClass}>
                <th className={tableHeadCellClass}>Signal</th>
                <th className={`${tableHeadCellClass} hidden text-right sm:table-cell`}>Times</th>
                <th className={`${tableHeadCellClass} text-right`}>Vs average day</th>
                <th className={`${tableHeadCellClass} hidden text-right md:table-cell`}>Beat SPY</th>
                <th className={`${tableHeadCellClass} hidden text-right md:table-cell`}>
                  {years.slice(0, 4)}–{String(splitYear - 1).slice(2)} / {splitYear}–{data.end.slice(2, 4)}
                </th>
                <th className={`${tableHeadCellClass} hidden text-right sm:table-cell`}>t</th>
                <th className={`${tableHeadCellClass} text-right`}>Verdict</th>
              </tr>
            </thead>
            <tbody>
              {data.signals.map((s) => {
                const r = s.stats[h];
                const v = VERDICT[r.verdict];
                const isOpen = open === s.key;
                return (
                  <Fragment key={s.key}>
                    <tr className={`${tableRowClass} cursor-pointer`} onClick={() => setOpen(isOpen ? null : s.key)}>
                      <td className={`${tableCellStrongClass} pr-2`}>
                        <span className="mr-1 text-zinc-500">{isOpen ? "▾" : "▸"}</span>
                        {s.name}
                        <span className="block pl-4 text-[10px] text-zinc-500">
                          {s.family} · fans expect {s.expect === "up" ? "a rise" : "a fall"}
                        </span>
                      </td>
                      <td className={`${tableCellClass} hidden text-right sm:table-cell`}>{r.n.toLocaleString("en-US")}</td>
                      <td className={`${tableCellStrongClass} text-right`}>{pct(r.edge)}</td>
                      <td className={`${tableCellClass} hidden text-right md:table-cell`}>{(r.beat * 100).toFixed(0)}%</td>
                      <td className={`${tableCellClass} hidden text-right md:table-cell`}>
                        {pct(r.firstHalf, 1)} / {pct(r.secondHalf, 1)}
                      </td>
                      <td className={`${tableCellClass} hidden text-right sm:table-cell`}>{Number.isFinite(r.t) ? r.t.toFixed(1) : "–"}</td>
                      <td className={`py-1 text-right text-xs ${v.className}`} title={v.help}>
                        {v.label}
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className="border-b border-border/50">
                        <td colSpan={7} className="py-2 pl-4 text-xs leading-5 text-zinc-500 dark:text-zinc-400">
                          <p>
                            <span className="text-foreground">Rule:</span> {s.rule}
                          </p>
                          <p className="mt-1">
                            Fired {r.n.toLocaleString("en-US")} times. Afterwards the stock beat SPY {(r.beat * 100).toFixed(0)}% of the time
                            (an average day: {(base.beat * 100).toFixed(0)}%). Edge in {years.slice(0, 4)}–{splitYear - 1}: {pct(r.firstHalf)}; in{" "}
                            {splitYear}–{data.end.slice(0, 4)}: {pct(r.secondHalf)}. t = {Number.isFinite(r.t) ? r.t.toFixed(2) : "–"}, from{" "}
                            {r.periods} {Number(h) > 20 ? "quarters" : "months"}. {v.help}
                          </p>
                          {s.recent.length > 0 && (
                            <p className="mt-1">
                              Latest: {s.recent.map((e) => `${e.symbol} (${fmtDate(e.date)})`).join(", ")}. Examples only, not picks.
                            </p>
                          )}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-zinc-500">Tap a row for the rule, both halves and the latest times it fired.</p>
      </Card>

      <Callout label="what this shows" className="mt-4">
        <p>
          {counts.works === 0
            ? "None of these signals had a reliable edge on these stocks over this horizon. "
            : `${counts.works} of ${data.signals.length} signals had a reliable edge over this horizon. `}
          That isn&apos;t a fluke of this test: when a rule is famous and free to compute, enough traders act on it that its edge gets traded
          away. The small differences you see in the table are about what you&apos;d expect from noise across {data.signals.length} signals
          and 3 horizons.
        </p>
      </Callout>

      <Callout label="how this was tested" className="mt-4">
        <ul className="list-disc space-y-1 pl-4">
          <li>
            Daily closing prices, adjusted for splits and dividends, for the {data.stocks} stocks in the Strategy Lab, {fmtDate(data.start)} to{" "}
            {fmtDate(data.end)}. 2016 was used only to warm up the 200-day and 52-week signals.
          </li>
          <li>
            A signal uses prices up to that day&apos;s close only. The return is measured from the <em>next</em> day&apos;s close, so nothing
            peeks ahead. Each stock counts at most once per signal every {data.cooldown} trading days.
          </li>
          <li>
            Returns are measured against SPY over the same days, then compared with the average stock on an average day, because these
            stocks beat SPY on most days just by being the survivors.
          </li>
          <li>
            Signals bunch up: in a sell-off dozens of stocks cross below their 200-day average on the same day. So the t-statistic is
            computed from monthly (quarterly for 60 days) averages, not single events, which would overstate the evidence.
          </li>
          <li>
            With 39 tests, a t of 2 turns up by luck a couple of times. &ldquo;Edge&rdquo; needs a t of 3 or more, the bar Harvey, Liu and
            Zhu (2016) suggest for new findings, and the same direction in both halves.
          </li>
          <li>
            The stock list is today&apos;s, so companies that collapsed along the way are missing. Before trading costs. Educational, not
            investment advice.
          </li>
        </ul>
      </Callout>
    </>
  );
}

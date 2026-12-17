// Builds public/data/indicator-scorecard.json for /quant/indicator-scorecard
// (idea #12): every time 13 classic chart signals fired on the ~94 Strategy
// Lab stocks since 2017, and what happened next. Math in
// src/lib/indicatorScorecard.ts.
//
// Uses the daily bars cached by scripts/ml/fetch-data.ts (.ml-cache/core/
// bars.json: Alpaca SIP, adjusted for splits and dividends). No API calls.
//
// Usage, from site/:  npx tsx scripts/indicator-scorecard.ts

import { readFileSync, writeFileSync } from "node:fs";
import {
  baselineStats,
  COOLDOWN,
  findEvents,
  HORIZONS,
  SIGNALS,
  summarize,
  verdict,
  type Closes,
  type Stat,
  type Verdict,
} from "../src/lib/indicatorScorecard";
import { labUniverse } from "../src/lib/strategyLabData";

type Bars = { t: string[]; c: number[] };
const all: Record<string, Bars> = JSON.parse(readFileSync(".ml-cache/core/bars.json", "utf8"));

const START = "2017-01-01"; // 2016 is warm-up: the 52-week and 200-day signals need a year of history
const SPLIT = "2022-01-01"; // first half 2017-2021, second half 2022 on

// Line every stock up on SPY's trading days (NaN before it listed; a missing
// day after listing carries the last close forward).
const dates = all.SPY.t.map((d) => d.slice(0, 10));
const index = new Map(dates.map((d, i) => [d, i]));
const closes = new Map<string, Closes>();
for (const [symbol, b] of Object.entries(all)) {
  const series = new Array<number>(dates.length).fill(NaN);
  b.t.forEach((d, i) => {
    const k = index.get(d.slice(0, 10));
    if (k !== undefined) series[k] = b.c[i];
  });
  for (let i = 1; i < series.length; i++) if (Number.isNaN(series[i]) && !Number.isNaN(series[i - 1])) series[i] = series[i - 1];
  closes.set(symbol, series);
}
const spy = closes.get("SPY")!;
const universe = labUniverse().filter((s) => closes.has(s));
const missing = labUniverse().filter((s) => !closes.has(s));
const from = dates.findIndex((d) => d >= START);

console.log(`${universe.length} stocks, ${dates[from]} to ${dates.at(-1)}${missing.length ? `; no bars for ${missing.join(", ")}` : ""}`);

const events = findEvents(dates, closes, universe, spy, from);
const baseline = Object.fromEntries(HORIZONS.map((h) => [h, baselineStats(dates, closes, universe, spy, from, h)]));

const signals = SIGNALS.map((def) => {
  const ev = events.get(def.key)!;
  const stats: Record<string, Stat & { verdict: Verdict }> = {};
  for (const h of HORIZONS) {
    const s = summarize(ev, dates, closes, spy, h, baseline[h].mean, SPLIT);
    stats[h] = { ...s, verdict: verdict(s, def.expect) };
  }
  // The latest few times it fired, as concrete examples.
  const recent = ev
    .slice()
    .sort((a, b) => b.t - a.t)
    .slice(0, 6)
    .map((e) => ({ symbol: e.symbol, date: dates[e.t] }));
  const meta = { key: def.key, name: def.name, family: def.family, rule: def.rule, expect: def.expect };
  return { ...meta, events: ev.length, stats, recent };
});

const round = (_k: string, v: unknown) => (typeof v === "number" ? Number(v.toPrecision(5)) : v);
writeFileSync(
  "public/data/indicator-scorecard.json",
  JSON.stringify(
    {
      generated: new Date().toISOString().slice(0, 10),
      start: dates[from],
      end: dates.at(-1),
      split: SPLIT,
      stocks: universe.length,
      cooldown: COOLDOWN,
      horizons: HORIZONS,
      baseline,
      signals,
    },
    round,
  ),
);

for (const s of signals) {
  const r = s.stats[20];
  console.log(
    `${s.name.padEnd(42)} n=${String(r.n).padStart(5)}  20d edge ${(r.edge * 100).toFixed(2).padStart(6)}%  t=${r.t.toFixed(2).padStart(6)}  halves ${(r.firstHalf * 100).toFixed(2)} / ${(r.secondHalf * 100).toFixed(2)}  ${r.verdict}`,
  );
}
console.log("wrote public/data/indicator-scorecard.json");

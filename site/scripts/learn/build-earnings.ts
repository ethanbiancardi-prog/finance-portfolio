// Builds learn/public/data/learn/earnings.csv (the PRISM Learn site, a
// separate app in this repo) for PRISM Learn lesson 4.1 (event
// studies): one row per earnings release (8-K item 2.02) since Jul 2021 for
// the stocks in learn/public/data/learn/prices.csv.
//
// Input: .ml-cache/diffusion/events.json (scripts/diffusion/fetch-events.ts,
// SEC EDGAR acceptance times). The reaction day uses the same rule as the
// News Speed page (scripts/diffusion/sessions.ts): filed before the close on a
// trading day -> that day; after the close or on a non-trading day -> the next
// trading day. Filings made during market hours are dropped, so the reaction
// day's close-to-close return is all "after the news".
//
// Run from site/: npx tsx scripts/learn/build-earnings.ts

import { readFileSync, writeFileSync } from "node:fs";
import { CLOSE, nyParts, OPEN, reactionSession } from "../diffusion/sessions";

type Event = { ticker: string; accepted: string; items: string[] };

const prices = readFileSync("../learn/public/data/learn/prices.csv", "utf8").trim().split("\n");
const tickers = new Set(prices[0].split(",").slice(1).filter((t) => t !== "SPY"));
const calendar = prices.slice(1).map((l) => l.slice(0, 10));
const events = JSON.parse(readFileSync(".ml-cache/diffusion/events.json", "utf8")) as Event[];

const seen = new Set<string>();
const rows: string[] = [];
let intraday = 0;
for (const e of events) {
  if (!tickers.has(e.ticker) || !e.items.includes("2.02")) continue;
  const { minute } = nyParts(e.accepted);
  const s = reactionSession(e.accepted, calendar);
  if (!s) continue; // after the last price in the file
  if (s.intraday || (minute >= OPEN && minute < CLOSE && calendar.includes(nyParts(e.accepted).date))) {
    intraday++;
    continue;
  }
  const key = `${e.ticker}|${s.day}`;
  if (seen.has(key)) continue; // one release per company per day
  seen.add(key);
  const { date } = nyParts(e.accepted);
  const hhmm = `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
  rows.push(`${e.ticker},${date} ${hhmm},${s.day}`);
}
rows.sort((a, b) => a.split(",")[2].localeCompare(b.split(",")[2]) || a.localeCompare(b));
writeFileSync("../learn/public/data/learn/earnings.csv", "ticker,filed_ny,reaction_day\n" + rows.join("\n") + "\n");
console.log(`${rows.length} earnings releases for ${tickers.size} stocks (${intraday} filed during market hours, dropped)`);

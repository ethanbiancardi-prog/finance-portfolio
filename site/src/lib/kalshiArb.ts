// Kalshi mispricing scanner (idea #16, phase 1: find and alert, never trade).
// Reads every open Kalshi event from the public API (no account, no key) and
// looks for prices that can't all be right at once, after Kalshi's fees.
//
// Every Kalshi contract pays $1 if it resolves YES and $0 if not. Three checks:
//
// 1. "Buy every NO" (any event where at most one outcome can win, e.g. "Who
//    will be the next NATO Secretary General?"). Buying NO on all n outcomes
//    pays at least $(n-1), because at most one of them can resolve YES. If the
//    NOs together cost less than that, the difference is locked in.
//
// 2. "Buy every YES" (events split into ranges, e.g. "GDP growth: below 0%,
//    0-1%, 1-2%, ..., above 4%"). Exactly one range must win, so the set pays
//    exactly $1. If the YESes together cost less than $1, the gap is profit.
//    Only counted when the ranges include both open ends ("below X" and
//    "above Y"), because a set of names ("Smith, Jones, ...") can all lose.
//
// 3. Ladders ("S&P above 6,000", "above 6,100", ...). "Above 6,100" can never
//    be more likely than "above 6,000". If someone pays more for the higher
//    one, buy YES on the lower and NO on the higher: at least one of the two
//    always pays $1, and sometimes both do.
//
// Fees: Kalshi's published taker fee is 7% x price x (1 - price) per
// contract, rounded up to the next cent (some series charge less; 7% is the
// worst case, so real profits can only be a little higher). Fees are charged
// on every leg.
//
// Only prices someone is actually offering count, and every find records how
// many full sets are for sale at those prices (the smallest leg's size).

import type { RawMarket } from "./kalshi";

const BASE = "https://external-api.kalshi.com/trade-api/v2";

export type ArbMarket = RawMarket & {
  no_ask_dollars?: string;
  yes_ask_size_fp?: string;
  yes_bid_size_fp?: string;
  strike_type?: string;
  floor_strike?: number;
  cap_strike?: number;
  custom_strike?: Record<string, string>; // the market's subject: a team, a player, ...
  rules_primary?: string;
};

type RawEvent = {
  event_ticker: string;
  series_ticker?: string;
  title?: string;
  sub_title?: string;
  category?: string;
  mutually_exclusive?: boolean;
  markets?: ArbMarket[];
};

export type ArbKind = "all-no" | "all-yes" | "ladder";

export type ArbLeg = { ticker: string; label: string; side: "yes" | "no"; price: number; available: number };

export type ArbFind = {
  id: string; // kind + tickers + prices: the same find at the same prices keeps the same id
  kind: ArbKind;
  eventTicker: string;
  title: string;
  category: string;
  legs: ArbLeg[];
  cost: number; // $ for one full set, before fees
  fees: number; // $ for one full set, worst case
  payout: number; // $ the set is guaranteed to pay at least
  profit: number; // $ per set after fees
  returnPct: number; // profit / (cost + fees)
  sets: number; // full sets for sale at these prices
  maxProfit: number; // profit x sets
  settleTime: string | null; // latest expected settlement among the legs: when all the money is back
  daysToSettle: number | null;
  url: string;
};

const cents = (x: number) => Math.round(x * 100) / 100;

// Kalshi's taker fee for one contract at this price, rounded up to the cent.
export function takerFee(price: number): number {
  return Math.ceil(0.07 * price * (1 - price) * 100 - 1e-9) / 100;
}

const num = (s: string | undefined) => (s === undefined || s === "" ? NaN : Number(s));
// A price someone is really offering: strictly between 0 and 1, with size.
const offered = (price: number, size: number) => price > 0 && price < 1 && size > 0;

function label(m: ArbMarket): string {
  return (m.yes_sub_title || m.title || m.ticker).trim();
}

function settleOf(markets: ArbMarket[]): { settleTime: string | null; daysToSettle: number | null } {
  const times = markets
    .map((m) => new Date(m.expected_expiration_time ?? m.close_time ?? "").getTime())
    .filter((t) => Number.isFinite(t));
  if (!times.length) return { settleTime: null, daysToSettle: null };
  const latest = Math.max(...times);
  return {
    settleTime: new Date(latest).toISOString(),
    daysToSettle: Math.max(0, Math.round(((latest - Date.now()) / 86_400_000) * 10) / 10),
  };
}

function build(ev: RawEvent, kind: ArbKind, legs: ArbLeg[], payout: number, markets: ArbMarket[]): ArbFind | null {
  const cost = legs.reduce((s, l) => s + l.price, 0);
  const fees = legs.reduce((s, l) => s + takerFee(l.price), 0);
  const profit = payout - cost - fees;
  if (profit < 0.005) return null; // under half a cent a set isn't real
  const sets = Math.floor(Math.min(...legs.map((l) => l.available)));
  if (sets < 1) return null;
  const series = ev.series_ticker ?? ev.event_ticker.split("-")[0];
  return {
    id: `${kind}:${legs.map((l) => `${l.ticker}@${l.side}${Math.round(l.price * 100)}`).join(",")}`,
    kind,
    eventTicker: ev.event_ticker,
    title: [ev.title, ev.sub_title].filter(Boolean).join(" · ") || ev.event_ticker,
    category: ev.category || "Other",
    legs,
    cost: cents(cost),
    fees: cents(fees),
    payout,
    profit: cents(profit),
    returnPct: Math.round((profit / (cost + fees)) * 10_000) / 100,
    sets,
    maxProfit: cents(profit * sets),
    ...settleOf(markets),
    url: `https://kalshi.com/markets/${series.toLowerCase()}`,
  };
}

// Do the ranges cover every possible result? True when there's an open
// "below" end and an open "above" end; the ranges between are Kalshi's.
function coversEverything(markets: ArbMarket[]): boolean {
  const types = markets.map((m) => m.strike_type ?? "");
  const rangeTypes = new Set(["between", "greater", "greater_or_equal", "less", "less_or_equal"]);
  return (
    markets.length >= 2 &&
    types.every((t) => rangeTypes.has(t)) &&
    types.some((t) => t === "less" || t === "less_or_equal") &&
    types.some((t) => t === "greater" || t === "greater_or_equal")
  );
}

// Checks 1 and 2: the whole event as one set.
function checkSets(ev: RawEvent, markets: ArbMarket[]): ArbFind[] {
  if (!ev.mutually_exclusive || markets.length < 2) return [];
  const out: ArbFind[] = [];

  const noLegs: ArbLeg[] = [];
  for (const m of markets) {
    const price = num(m.no_ask_dollars);
    const size = num(m.yes_bid_size_fp); // a NO ask is someone's YES bid
    if (!offered(price, size)) break;
    noLegs.push({ ticker: m.ticker, label: label(m), side: "no", price, available: size });
  }
  if (noLegs.length === markets.length) {
    const f = build(ev, "all-no", noLegs, markets.length - 1, markets);
    if (f) out.push(f);
  }

  if (coversEverything(markets)) {
    const yesLegs: ArbLeg[] = [];
    for (const m of markets) {
      const price = num(m.yes_ask_dollars);
      const size = num(m.yes_ask_size_fp);
      if (!offered(price, size)) break;
      yesLegs.push({ ticker: m.ticker, label: label(m), side: "yes", price, available: size });
    }
    if (yesLegs.length === markets.length) {
      const f = build(ev, "all-yes", yesLegs, 1, markets);
      if (f) out.push(f);
    }
  }
  return out;
}

// Which ladder a market belongs to. One Kalshi event can hold several
// ladders: a game's "Spread" event has one per team ("Minnesota wins by
// over 3.5", "New England wins by over 3.5"), and a "Receiving Yards" event
// one per player. Kalshi tags each market's subject in custom_strike, and the
// ticker's tail names it too (…-MIN28, …-NERDOUBS87-10), so both are used.
function ladderKey(m: ArbMarket): string {
  const tagged = m.custom_strike ? JSON.stringify(Object.entries(m.custom_strike).sort()) : "";
  const tail = m.ticker.startsWith(`${m.event_ticker}-`) ? m.ticker.slice(m.event_ticker.length + 1) : m.ticker;
  return `${m.strike_type}|${tagged}|${tail.replace(/-?[TB]?[\d.]+$/, "")}`;
}

// The strike type alone isn't trusted. Kalshi tags some "exactly 8" markets
// as "less", and some events hold rungs with different deadlines ("by 2025"
// and "by 2030"). So two markets only count as rungs of one ladder when
// their written rules match word for word except for one number (the line),
// and neither rule says "exactly".
function sameLadder(a: ArbMarket, b: ArbMarket): boolean {
  const ra = a.rules_primary ?? "";
  const rb = b.rules_primary ?? "";
  if (!ra || !rb || /\bexactly\b/i.test(ra) || /\bexactly\b/i.test(rb)) return false;
  const split = (s: string) => s.split(/(\d[\d,.]*)/); // odd positions are the numbers
  const pa = split(ra);
  const pb = split(rb);
  if (pa.length !== pb.length) return false;
  let numbersDiffer = 0;
  for (let i = 0; i < pa.length; i++) {
    if (pa[i] === pb[i]) continue;
    if (i % 2 === 0) return false; // the words differ
    numbersDiffer++;
  }
  return numbersDiffer === 1;
}

// Check 3: "above" ladders and "below" ladders, one ladder at a time (same
// subject, same strike type, so "above" and "at least" never mix). For each
// pair, the "wide" market is the one that should be more likely (the lower
// "above" line, or the higher "below" line). Keeps the best pair per ladder.
function checkLadders(ev: RawEvent, markets: ArbMarket[]): ArbFind[] {
  const ladders = new Map<string, ArbMarket[]>();
  for (const m of markets) {
    if (!["greater", "greater_or_equal", "less", "less_or_equal"].includes(m.strike_type ?? "")) continue;
    const key = ladderKey(m);
    ladders.set(key, [...(ladders.get(key) ?? []), m]);
  }
  const out: ArbFind[] = [];
  for (const ladder of ladders.values()) {
    const above = ladder[0].strike_type!.startsWith("greater");
    const rungs = ladder
      .map((m) => ({ m, strike: above ? m.floor_strike : m.cap_strike }))
      .filter((r): r is { m: ArbMarket; strike: number } => typeof r.strike === "number")
      // Widest first: lowest "above" line, or highest "below" line.
      .sort((a, b) => (above ? a.strike - b.strike : b.strike - a.strike));
    let best: ArbFind | null = null;
    for (let i = 0; i < rungs.length; i++) {
      const wide = rungs[i].m;
      const yesPrice = num(wide.yes_ask_dollars);
      const yesSize = num(wide.yes_ask_size_fp);
      if (!offered(yesPrice, yesSize)) continue;
      for (let j = i + 1; j < rungs.length; j++) {
        if (rungs[j].strike === rungs[i].strike || !sameLadder(wide, rungs[j].m)) continue;
        const narrow = rungs[j].m;
        const noPrice = num(narrow.no_ask_dollars);
        const noSize = num(narrow.yes_bid_size_fp);
        if (!offered(noPrice, noSize) || yesPrice + noPrice >= 1) continue;
        const f = build(
          ev,
          "ladder",
          [
            { ticker: wide.ticker, label: label(wide), side: "yes", price: yesPrice, available: yesSize },
            { ticker: narrow.ticker, label: label(narrow), side: "no", price: noPrice, available: noSize },
          ],
          1,
          [wide, narrow],
        );
        if (f && (!best || f.maxProfit > best.maxProfit)) best = f;
      }
    }
    if (best) out.push(best);
  }
  return out;
}

// Every check on one event. Events with any market that isn't trading right
// now are skipped: a closed or decided market means the set isn't whole.
export function scanEvent(ev: RawEvent): ArbFind[] {
  const markets = ev.markets ?? [];
  if (!markets.length || markets.some((m) => m.status !== "active")) return [];
  return [...checkSets(ev, markets), ...checkLadders(ev, markets)];
}

async function fetchPage(cursor: string): Promise<{ events: RawEvent[]; cursor: string }> {
  const q = new URLSearchParams({ status: "open", with_nested_markets: "true", limit: "200" });
  if (cursor) q.set("cursor", cursor);
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${BASE}/events?${q}`, { headers: { accept: "application/json" }, cache: "no-store" });
    if (res.status === 429 && attempt < 4) {
      await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
      continue;
    }
    if (!res.ok) throw new Error(`Kalshi answered ${res.status} for /events`);
    const body = (await res.json()) as { events?: RawEvent[]; cursor?: string };
    return { events: body.events ?? [], cursor: body.cursor ?? "" };
  }
}

export type ScanResult = {
  scannedAt: string;
  seconds: number;
  events: number;
  markets: number;
  complete: boolean; // false if it stopped early (time limit)
  finds: ArbFind[]; // best first
};

// Reads every open event page by page (~95 pages, ~20 s) and checks each
// page as it arrives, so the 160,000 markets never sit in memory at once.
export async function scanKalshi(opts: { maxSeconds?: number } = {}): Promise<ScanResult> {
  const started = Date.now();
  const deadline = started + (opts.maxSeconds ?? 90) * 1000;
  const finds: ArbFind[] = [];
  let events = 0;
  let markets = 0;
  let cursor = "";
  let complete = false;
  for (let page = 0; page < 400; page++) {
    const body = await fetchPage(cursor);
    for (const ev of body.events) {
      events++;
      markets += ev.markets?.length ?? 0;
      finds.push(...scanEvent(ev));
    }
    cursor = body.cursor;
    if (!cursor) {
      complete = true;
      break;
    }
    if (Date.now() > deadline) break;
  }
  finds.sort((a, b) => b.maxProfit - a.maxProfit);
  return {
    scannedAt: new Date(started).toISOString(),
    seconds: Math.round((Date.now() - started) / 100) / 10,
    events,
    markets,
    complete,
    finds,
  };
}

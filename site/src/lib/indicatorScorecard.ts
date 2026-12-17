// Indicator Scorecard (idea #12): for every time a classic chart signal fired
// on one of the ~94 Strategy Lab stocks since 2017, how did the stock do over
// the next 5, 20 and 60 trading days compared with SPY, and compared with an
// average stock on an average day?
//
// Pure functions only. The offline script scripts/indicator-scorecard.ts runs
// them on the cached daily bars and writes public/data/indicator-scorecard.json,
// which the /quant/indicator-scorecard page reads. Nothing here runs on a
// page load.
//
// Timing, so nothing peeks ahead: a signal is computed from closes up to and
// including day t. The position is assumed bought at the NEXT day's close
// (t + 1) and measured to the close h trading days after that (t + 1 + h).

export const HORIZONS = [5, 20, 60] as const;
export type Horizon = (typeof HORIZONS)[number];

// A signal fires for a stock at most once every COOLDOWN trading days, so
// "RSI under 30" sitting there for a week counts once, not five times.
export const COOLDOWN = 20;

/** Closes aligned to `dates`; NaN before a stock listed. */
export type Closes = number[];

export type SignalDef = {
  key: string;
  name: string;
  family: "Trend" | "Breakouts and highs" | "Mean reversion" | "Big moves" | "Momentum";
  rule: string;
  /** What the signal's fans say happens next. */
  expect: "up" | "down";
  /** Does the signal fire for this stock on day t? Uses data up to t only. */
  fires?: (c: Closes, t: number, spy: Closes) => boolean;
};

// --- Indicator helpers (each reads closes up to and including t) -----------

export function sma(c: Closes, t: number, n: number): number {
  if (t + 1 < n) return NaN;
  let sum = 0;
  for (let i = t - n + 1; i <= t; i++) sum += c[i];
  return sum / n;
}

export function maxOf(c: Closes, from: number, to: number): number {
  let m = -Infinity;
  for (let i = from; i <= to; i++) m = Math.max(m, c[i]);
  return from < 0 || !Number.isFinite(m) ? NaN : m;
}

export function minOf(c: Closes, from: number, to: number): number {
  let m = Infinity;
  for (let i = from; i <= to; i++) m = Math.min(m, c[i]);
  return from < 0 || !Number.isFinite(m) ? NaN : m;
}

// Short-window RSI as used by the Strategy Lab's mean-reversion rule: up-moves
// over all moves in the last n days, 0-100.
export function rsiSimple(c: Closes, t: number, n: number): number {
  if (t < n) return NaN;
  let up = 0;
  let down = 0;
  for (let i = t - n + 1; i <= t; i++) {
    const ch = c[i] - c[i - 1];
    if (ch > 0) up += ch;
    else down -= ch;
  }
  if (!Number.isFinite(up + down)) return NaN;
  return up + down === 0 ? 50 : (100 * up) / (up + down);
}

// Wilder's 14-day RSI (Wilder, 1978), the version charting sites show:
// average gain and loss smoothed with factor 1/14. Computed once for the
// whole series because each day depends on the one before.
export function wilderRsi(c: Closes, n = 14): number[] {
  const out = new Array<number>(c.length).fill(NaN);
  let gain = 0;
  let loss = 0;
  let count = 0;
  for (let i = 1; i < c.length; i++) {
    const ch = c[i] - c[i - 1];
    if (!Number.isFinite(ch)) {
      gain = loss = count = 0;
      continue;
    }
    const g = Math.max(ch, 0);
    const l = Math.max(-ch, 0);
    if (count < n) {
      gain += g / n;
      loss += l / n;
      count++;
      if (count < n) continue;
    } else {
      gain = (gain * (n - 1) + g) / n;
      loss = (loss * (n - 1) + l) / n;
    }
    out[i] = gain + loss === 0 ? 50 : (100 * gain) / (gain + loss);
  }
  return out;
}

const crossAbove = (a0: number, b0: number, a1: number, b1: number) => a0 <= b0 && a1 > b1;
const crossBelow = (a0: number, b0: number, a1: number, b1: number) => a0 >= b0 && a1 < b1;
const dayExcess = (c: Closes, spy: Closes, t: number) => c[t] / c[t - 1] - spy[t] / spy[t - 1];

// RSI(14) series are cached per series object so each is computed once.
const rsiCache = new WeakMap<Closes, number[]>();
const rsi14 = (c: Closes) => {
  let r = rsiCache.get(c);
  if (!r) rsiCache.set(c, (r = wilderRsi(c, 14)));
  return r;
};

// --- The signals --------------------------------------------------------------

export const SIGNALS: SignalDef[] = [
  {
    key: "above200",
    name: "Crossed above its 200-day average",
    family: "Trend",
    rule: "Closed above its 200-day average after closing at or below it the day before.",
    expect: "up",
    fires: (c, t) => crossAbove(c[t - 1], sma(c, t - 1, 200), c[t], sma(c, t, 200)),
  },
  {
    key: "below200",
    name: "Crossed below its 200-day average",
    family: "Trend",
    rule: "Closed below its 200-day average after closing at or above it the day before.",
    expect: "down",
    fires: (c, t) => crossBelow(c[t - 1], sma(c, t - 1, 200), c[t], sma(c, t, 200)),
  },
  {
    key: "golden",
    name: "Golden cross",
    family: "Trend",
    rule: "The 50-day average crossed above the 200-day average.",
    expect: "up",
    fires: (c, t) => crossAbove(sma(c, t - 1, 50), sma(c, t - 1, 200), sma(c, t, 50), sma(c, t, 200)),
  },
  {
    key: "death",
    name: "Death cross",
    family: "Trend",
    rule: "The 50-day average crossed below the 200-day average.",
    expect: "down",
    fires: (c, t) => crossBelow(sma(c, t - 1, 50), sma(c, t - 1, 200), sma(c, t, 50), sma(c, t, 200)),
  },
  {
    key: "high52",
    name: "New 52-week high",
    family: "Breakouts and highs",
    rule: "Closed above its highest close of the previous 252 trading days.",
    expect: "up",
    fires: (c, t) => c[t] > maxOf(c, t - 252, t - 1),
  },
  {
    key: "low52",
    name: "New 52-week low",
    family: "Breakouts and highs",
    rule: "Closed below its lowest close of the previous 252 trading days.",
    expect: "down",
    fires: (c, t) => c[t] < minOf(c, t - 252, t - 1),
  },
  {
    key: "breakout55",
    name: "55-day breakout",
    family: "Breakouts and highs",
    rule: "Closed above its highest close of the previous 55 trading days (the Strategy Lab's breakout entry).",
    expect: "up",
    fires: (c, t) => c[t] > maxOf(c, t - 55, t - 1),
  },
  {
    key: "momTop10",
    name: "Joined the momentum top 10",
    family: "Momentum",
    rule: "On the month's first trading day, entered the top 10 of the ~94 stocks by 12-month return skipping the latest month (the Strategy Lab's momentum pick).",
    expect: "up",
    // Cross-sectional: computed for all stocks at once in findEvents.
  },
  {
    key: "rsiUnder30",
    name: "RSI fell under 30",
    family: "Mean reversion",
    rule: "The 14-day RSI (Wilder) dropped below 30, the classic 'oversold' line.",
    expect: "up",
    fires: (c, t) => {
      const r = rsi14(c);
      return r[t - 1] >= 30 && r[t] < 30;
    },
  },
  {
    key: "rsiOver70",
    name: "RSI rose over 70",
    family: "Mean reversion",
    rule: "The 14-day RSI (Wilder) rose above 70, the classic 'overbought' line.",
    expect: "down",
    fires: (c, t) => {
      const r = rsi14(c);
      return r[t - 1] <= 70 && r[t] > 70;
    },
  },
  {
    key: "rsi2",
    name: "2-day RSI under 10, in an uptrend",
    family: "Mean reversion",
    rule: "The 2-day RSI fell under 10 while the stock was above its 200-day average (the Strategy Lab's dip-buying entry).",
    expect: "up",
    fires: (c, t) => rsiSimple(c, t, 2) < 10 && c[t] > sma(c, t, 200),
  },
  {
    key: "bigDrop",
    name: "Fell 5%+ more than the market in a day",
    family: "Big moves",
    rule: "The day's return was at least 5 percentage points below SPY's.",
    expect: "up",
    fires: (c, t, spy) => dayExcess(c, spy, t) <= -0.05,
  },
  {
    key: "bigJump",
    name: "Rose 5%+ more than the market in a day",
    family: "Big moves",
    rule: "The day's return was at least 5 percentage points above SPY's.",
    expect: "down",
    fires: (c, t, spy) => dayExcess(c, spy, t) >= 0.05,
  },
];

// --- Events -------------------------------------------------------------------

export type Event = { symbol: string; t: number };

/** Every (stock, day) where each signal fired, from day `from` on, with the cooldown. */
export function findEvents(
  dates: string[],
  closes: Map<string, Closes>,
  universe: string[],
  spy: Closes,
  from: number,
): Map<string, Event[]> {
  const out = new Map<string, Event[]>(SIGNALS.map((s) => [s.key, []]));
  for (const def of SIGNALS) {
    if (!def.fires) continue;
    for (const symbol of universe) {
      const c = closes.get(symbol)!;
      let last = -Infinity;
      for (let t = Math.max(from, 1); t < dates.length; t++) {
        if (!Number.isFinite(c[t]) || !Number.isFinite(c[t - 1])) continue;
        if (t - last < COOLDOWN) continue;
        if (def.fires(c, t, spy)) {
          out.get(def.key)!.push({ symbol, t });
          last = t;
        }
      }
    }
  }
  // Momentum top 10: rank on each month's first trading day by price 21 days
  // ago vs 252 days ago (12-1 momentum); an event = a stock new to the top 10.
  let prev = new Set<string>();
  for (let t = Math.max(from, 252); t < dates.length; t++) {
    if (dates[t].slice(0, 7) === dates[t - 1].slice(0, 7)) continue;
    const top = universe
      .map((s) => {
        const c = closes.get(s)!;
        return { s, r: c[t - 21] / c[t - 252] - 1, ok: Number.isFinite(c[t]) };
      })
      .filter((x) => x.ok && Number.isFinite(x.r))
      .sort((a, b) => b.r - a.r)
      .slice(0, 10)
      .map((x) => x.s);
    for (const s of top) if (!prev.has(s) && prev.size > 0) out.get("momTop10")!.push({ symbol: s, t });
    prev = new Set(top);
  }
  return out;
}

// --- Statistics -----------------------------------------------------------------

/** Return of `c` from the close of t+1 to the close of t+1+h, minus SPY's over the same days. */
export function excessReturn(c: Closes, spy: Closes, t: number, h: number): number {
  const a = t + 1;
  const b = t + 1 + h;
  if (b >= c.length) return NaN;
  return c[b] / c[a] - 1 - (spy[b] / spy[a] - 1);
}

export type Stat = {
  n: number;
  /** Average return beyond SPY's after the signal. */
  mean: number;
  /** mean minus the average stock-day's (the "average day" baseline). */
  edge: number;
  /** Share of events where the stock beat SPY. */
  beat: number;
  /** t-statistic of the edge, with events grouped into periods (see below). */
  t: number;
  /** How many periods the t-statistic was computed from. */
  periods: number;
  /** Edge in 2017-2021 and in 2022-2026 separately. */
  firstHalf: number;
  secondHalf: number;
};

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

// Events cluster: when the market drops, dozens of stocks cross below their
// 200-day average on the same day, and their next 20 days are not independent
// draws. Treating them as independent overstates the evidence. So the edge is
// averaged within each calendar period first (a month for 5- and 20-day
// horizons, a quarter for 60 days, so periods don't overlap much), and the
// t-statistic is taken across those period averages.
export function periodKey(date: string, h: number): string {
  if (h <= 20) return date.slice(0, 7);
  const q = Math.floor((Number(date.slice(5, 7)) - 1) / 3) + 1;
  return `${date.slice(0, 4)}Q${q}`;
}

export function summarize(
  events: Event[],
  dates: string[],
  closes: Map<string, Closes>,
  spy: Closes,
  h: number,
  baseline: number,
  split: string,
): Stat {
  const rows = events
    .map((e) => ({ d: dates[e.t], x: excessReturn(closes.get(e.symbol)!, spy, e.t, h) }))
    .filter((r) => Number.isFinite(r.x));
  const xs = rows.map((r) => r.x);
  const byPeriod = new Map<string, number[]>();
  for (const r of rows) {
    const k = periodKey(r.d, h);
    if (!byPeriod.has(k)) byPeriod.set(k, []);
    byPeriod.get(k)!.push(r.x - baseline);
  }
  const pm = [...byPeriod.values()].map(mean);
  const m = pm.length > 1 ? mean(pm) : NaN;
  const sd = pm.length > 1 ? Math.sqrt(pm.reduce((a, b) => a + (b - m) ** 2, 0) / (pm.length - 1)) : NaN;
  const half = (early: boolean) => {
    const ys = rows.filter((r) => (r.d < split) === early).map((r) => r.x);
    return ys.length ? mean(ys) - baseline : NaN;
  };
  return {
    n: xs.length,
    mean: xs.length ? mean(xs) : NaN,
    edge: xs.length ? mean(xs) - baseline : NaN,
    beat: xs.length ? xs.filter((x) => x > 0).length / xs.length : NaN,
    t: sd > 0 ? m / (sd / Math.sqrt(pm.length)) : NaN,
    periods: pm.length,
    firstHalf: half(true),
    secondHalf: half(false),
  };
}

/** The "average day": mean excess return over SPY of every stock on every day. */
export function baselineStats(
  dates: string[],
  closes: Map<string, Closes>,
  universe: string[],
  spy: Closes,
  from: number,
  h: number,
): { mean: number; beat: number } {
  let sum = 0;
  let wins = 0;
  let n = 0;
  for (const s of universe) {
    const c = closes.get(s)!;
    for (let t = from; t < dates.length; t++) {
      const x = excessReturn(c, spy, t, h);
      if (!Number.isFinite(x)) continue;
      sum += x;
      if (x > 0) wins++;
      n++;
    }
  }
  return { mean: sum / n, beat: wins / n };
}

export type Verdict = "works" | "weak" | "opposite" | "none";

// Many signals x 3 horizons = dozens of tests, so a t of 2 is expected a few
// times by luck alone. "Works" needs |t| >= 3 (the hurdle Harvey, Liu & Zhu,
// 2016, suggest for new findings) in the advertised direction AND the same
// direction in both halves of the period.
export function verdict(s: Stat, expect: "up" | "down"): Verdict {
  if (!Number.isFinite(s.t) || s.n < 30) return "none";
  const dir = expect === "up" ? 1 : -1;
  const right = Math.sign(s.edge) === dir;
  const halvesAgree = Math.sign(s.firstHalf) === Math.sign(s.secondHalf);
  if (right && Math.abs(s.t) >= 3 && halvesAgree) return "works";
  if (right && Math.abs(s.t) >= 2 && halvesAgree) return "weak";
  if (!right && Math.abs(s.t) >= 2 && halvesAgree) return "opposite";
  return "none";
}

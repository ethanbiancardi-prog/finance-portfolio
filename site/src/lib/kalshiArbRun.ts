// Records the Kalshi mispricing scanner's results (lib/kalshiArb.ts) in
// Redis and emails Ethan when something worth a look appears.
// Phase 1: it only finds and reports. It has no Kalshi account and can't trade.
//
// The scan itself runs on GitHub, not Vercel (scripts/kalshi-scan.ts, called by
// .github/workflows/kalshi-scanner.yml): reading every open market is ~365 MB
// and ~7 CPU-seconds, and 96 of those a day would use up Vercel's free
// compute. GitHub posts only the finds to /api/kalshi-arb/run, which calls
// recordScan() here.
//
// Redis keys:
//   kalshi-arb:last     the latest scan (counts + its finds)
//   kalshi-arb:open     finds still there at the last scan: id -> { find, firstSeen, lastSeen, scans }
//   kalshi-arb:history  finds that have gone away, newest first, with how long they lasted
//   kalshi-arb:scans    one line per scan, newest first (last ~3 days)
//   kalshi-arb:stats    running totals: scans, scans with finds, finds, emails
//
// How long a gap stays open is the main thing phase 1 measures: one that
// lasts a single 15-minute check is gone before anyone could act on it.

import type { ArbFind, ScanResult } from "./kalshiArb";
import { getRedis, kvConfigured } from "./kv";

// What counts as worth an email. Smaller finds are still recorded.
export const ALERT = {
  minProfitPerSet: 0.02, // $ per set after fees
  minMaxProfit: 1, // $ across every set for sale
  maxDaysToSettle: 365, // money locked up longer than a year isn't worth it
};

const KEYS = {
  last: "kalshi-arb:last",
  open: "kalshi-arb:open",
  history: "kalshi-arb:history",
  scans: "kalshi-arb:scans",
  stats: "kalshi-arb:stats",
  emailed: (id: string) => `kalshi-arb:emailed:${id}`,
};
const KEEP_HISTORY = 500;
const KEEP_SCANS = 300; // ~3 days at one scan every 15 minutes
const MAX_STORED_FINDS = 50;

export type OpenFind = { find: ArbFind; firstSeen: string; lastSeen: string; scans: number };
export type ClosedFind = OpenFind & { minutesOpen: number };
export type ScanLine = { at: string; seconds: number; events: number; markets: number; complete: boolean; finds: number; best: number };
export type ArbStats = { scans: number; scansWithFinds: number; finds: number; emails: number };

export const worthAnEmail = (f: ArbFind) =>
  f.profit >= ALERT.minProfitPerSet &&
  f.maxProfit >= ALERT.minMaxProfit &&
  (f.daysToSettle === null || f.daysToSettle <= ALERT.maxDaysToSettle);

const money = (x: number) => `$${x.toFixed(2)}`;
const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const KIND_TEXT: Record<ArbFind["kind"], string> = {
  "all-no": "Buy NO on every outcome (at most one can win)",
  "all-yes": "Buy YES on every range (exactly one must win)",
  ladder: "Ladder out of order (buy YES on the likelier line, NO on the other)",
};

function emailHtml(finds: ArbFind[]): string {
  const rows = finds
    .map(
      (f) =>
        `<h3 style="margin:18px 0 4px">${escapeHtml(f.title)}</h3>` +
        `<p style="margin:0 0 6px;color:#555">${KIND_TEXT[f.kind]} · ${escapeHtml(f.category)}` +
        (f.daysToSettle !== null ? ` · settles in ~${f.daysToSettle} days` : "") +
        `</p>` +
        `<p style="margin:0 0 6px"><b>${money(f.profit)} per set after fees</b> (${f.returnPct}%) · ` +
        `${f.sets} sets for sale · up to <b>${money(f.maxProfit)}</b></p>` +
        `<p style="margin:0 0 6px;color:#555">Cost ${money(f.cost)} + fees ${money(f.fees)} → pays at least ${money(f.payout)}</p>` +
        `<ul style="margin:0 0 6px">${f.legs
          .map((l) => `<li>Buy ${l.side.toUpperCase()} at ${Math.round(l.price * 100)}¢: ${escapeHtml(l.label)} <span style="color:#888">(${l.ticker}, ${Math.floor(l.available)} for sale)</span></li>`)
          .join("")}</ul>` +
        `<p style="margin:0"><a href="${f.url}">Open on Kalshi</a></p>`,
    )
    .join("");
  return (
    `<p>The Kalshi scanner found ${finds.length === 1 ? "a price gap" : `${finds.length} price gaps`} worth a look.</p>` +
    rows +
    `<p style="color:#888;margin-top:22px">Before acting: read each market's rules on Kalshi to confirm the outcomes really ` +
    `can't overlap, and check the prices are still there (gaps usually close within minutes). Fees assume Kalshi's ` +
    `standard 7% formula. Research only, not advice. Sent by the scanner on your site; nothing was traded.</p>`
  );
}

async function sendEmail(finds: ArbFind[]): Promise<boolean> {
  if (!process.env.RESEND_API_KEY || !finds.length) return false;
  const best = finds[0];
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      // Resend's shared sender only delivers to the account owner's address,
      // which is the address this goes to.
      from: process.env.CONTACT_FROM_EMAIL ?? "Kalshi scanner <onboarding@resend.dev>",
      to: [process.env.CONTACT_TO_EMAIL ?? "ethanbiancardi@gmail.com"],
      subject: `[Kalshi scanner] ${money(best.maxProfit)} gap: ${best.title.slice(0, 70)}`,
      html: emailHtml(finds),
    }),
  }).catch(() => null);
  return !!res?.ok;
}

export type RecordResult = { finds: number; newFinds: number; closed: number; emailed: number; emailSent: boolean };

export async function recordScan(scan: ScanResult): Promise<RecordResult> {
  if (!kvConfigured()) throw new Error("Redis isn't configured");
  const now = scan.scannedAt;

  const redis = getRedis();
  const open = ((await redis.hgetall<Record<string, OpenFind>>(KEYS.open)) ?? {}) as Record<string, OpenFind>;
  const current = new Map(scan.finds.map((f) => [f.id, f]));

  // Still there: refresh. New: start tracking.
  const nextOpen: Record<string, OpenFind> = {};
  let newFinds = 0;
  for (const [id, f] of current) {
    const prev = open[id];
    if (!prev) newFinds++;
    nextOpen[id] = prev ? { find: f, firstSeen: prev.firstSeen, lastSeen: now, scans: prev.scans + 1 } : { find: f, firstSeen: now, lastSeen: now, scans: 1 };
  }
  // Gone: move to history with how long it lasted. Only judged after a full
  // scan, so a scan cut short by the time limit never "closes" anything.
  const closed: ClosedFind[] = [];
  if (scan.complete) {
    for (const [id, o] of Object.entries(open)) {
      if (current.has(id)) continue;
      closed.push({ ...o, minutesOpen: Math.round((new Date(o.lastSeen).getTime() - new Date(o.firstSeen).getTime()) / 60_000) });
    }
  } else {
    for (const [id, o] of Object.entries(open)) if (!current.has(id)) nextOpen[id] = o;
  }

  // Email each find once (per day, in case the same gap reopens tomorrow).
  const toEmail: ArbFind[] = [];
  for (const f of scan.finds.filter(worthAnEmail)) {
    const first = await redis.set(KEYS.emailed(f.id), 1, { nx: true, ex: 86_400 });
    if (first) toEmail.push(f);
  }
  const emailSent = await sendEmail(toEmail);

  const line: ScanLine = {
    at: now,
    seconds: scan.seconds,
    events: scan.events,
    markets: scan.markets,
    complete: scan.complete,
    finds: scan.finds.length,
    best: scan.finds[0]?.maxProfit ?? 0,
  };
  const p = redis.pipeline();
  p.del(KEYS.open);
  if (Object.keys(nextOpen).length) p.hset(KEYS.open, nextOpen);
  for (const c of closed) p.lpush(KEYS.history, c);
  p.ltrim(KEYS.history, 0, KEEP_HISTORY - 1);
  p.lpush(KEYS.scans, line);
  p.ltrim(KEYS.scans, 0, KEEP_SCANS - 1);
  p.set(KEYS.last, { ...scan, finds: scan.finds.slice(0, MAX_STORED_FINDS) });
  p.hincrby(KEYS.stats, "scans", 1);
  if (scan.finds.length) p.hincrby(KEYS.stats, "scansWithFinds", 1);
  if (newFinds) p.hincrby(KEYS.stats, "finds", newFinds);
  if (emailSent) p.hincrby(KEYS.stats, "emails", 1);
  await p.exec();

  return { finds: scan.finds.length, newFinds, closed: closed.length, emailed: emailSent ? toEmail.length : 0, emailSent };
}

// Everything recorded so far, for the read-only route.
export async function getArbRecord() {
  if (!kvConfigured()) return null;
  const redis = getRedis();
  const [last, open, history, scans, stats] = await Promise.all([
    redis.get<ScanResult>(KEYS.last),
    redis.hgetall<Record<string, OpenFind>>(KEYS.open),
    redis.lrange<ClosedFind>(KEYS.history, 0, 99),
    redis.lrange<ScanLine>(KEYS.scans, 0, 95),
    redis.hgetall<Record<string, string>>(KEYS.stats),
  ]);
  const n = (k: string) => Number(stats?.[k] ?? 0);
  return {
    last,
    open: Object.values(open ?? {}),
    history,
    scans,
    stats: { scans: n("scans"), scansWithFinds: n("scansWithFinds"), finds: n("finds"), emails: n("emails") } satisfies ArbStats,
    alertRule: ALERT,
  };
}

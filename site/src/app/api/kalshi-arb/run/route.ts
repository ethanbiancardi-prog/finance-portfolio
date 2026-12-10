import { NextResponse } from "next/server";
import type { ArbFind, ScanResult } from "@/lib/kalshiArb";
import { recordScan } from "@/lib/kalshiArbRun";

// Receives one Kalshi mispricing scan and records it (lib/kalshiArbRun.ts):
// Redis history, plus an email to Ethan about new finds worth a look.
// The scan itself runs on GitHub (site/scripts/kalshi-scan.ts, every 15
// minutes from .github/workflows/kalshi-scanner.yml), because reading all
// 160,000 Kalshi markets would use up Vercel's free compute. This route only
// gets the results, so it's quick and cheap. Nothing here trades.
// Same two secrets as /api/signal-trader/run: SIGNAL_TRADER_SECRET
// (cron-job.org) and CRON_SECRET (GitHub Actions).

const MAX_FINDS = 200;

const isFind = (f: unknown): f is ArbFind => {
  const x = f as ArbFind;
  return (
    !!x && typeof x.id === "string" && typeof x.title === "string" && Array.isArray(x.legs) &&
    ["all-no", "all-yes", "ladder"].includes(x.kind) &&
    [x.profit, x.maxProfit, x.cost, x.fees, x.payout, x.sets].every((n) => typeof n === "number" && Number.isFinite(n))
  );
};

export async function POST(request: Request) {
  const allowed = [process.env.SIGNAL_TRADER_SECRET, process.env.CRON_SECRET]
    .filter((s): s is string => !!s)
    .map((s) => `Bearer ${s}`);
  if (!allowed.includes(request.headers.get("authorization") ?? "")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as ScanResult | null;
  if (
    !body || typeof body.scannedAt !== "string" || Number.isNaN(Date.parse(body.scannedAt)) ||
    !Array.isArray(body.finds) || body.finds.length > MAX_FINDS || !body.finds.every(isFind)
  ) {
    return NextResponse.json({ error: "That doesn't look like a scan." }, { status: 400 });
  }
  try {
    return NextResponse.json(await recordScan(body));
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}

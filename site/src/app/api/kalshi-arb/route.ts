import { NextResponse } from "next/server";
import { getArbRecord } from "@/lib/kalshiArbRun";

// Read-only: what the Kalshi mispricing scanner has seen (lib/kalshiArbRun.ts).
// Serves Redis only, never calls Kalshi. Research data, not advice.
export async function GET() {
  const record = await getArbRecord().catch(() => null);
  if (!record) return NextResponse.json({ error: "No scanner data yet." }, { status: 503 });
  return NextResponse.json(record, { headers: { "Cache-Control": "public, s-maxage=60" } });
}

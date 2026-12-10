// One run of the Kalshi mispricing scanner (src/lib/kalshiArb.ts): reads
// every open Kalshi market (public data, no key), then posts the finds to the
// site, which records them and emails Ethan about new ones
// (/api/kalshi-arb/run). Runs on GitHub every 15 minutes
// (.github/workflows/kalshi-scanner.yml) so the heavy reading never touches
// Vercel's free compute. Never trades.
//
// Usage, from site/:
//   npx tsx scripts/kalshi-scan.ts --dry     scan and print, post nothing
//   CRON_SECRET=... npx tsx scripts/kalshi-scan.ts   scan and post to the live site
// SCAN_POST_URL overrides where it posts (e.g. a local dev server).

import { scanKalshi } from "../src/lib/kalshiArb";

const POST_URL = process.env.SCAN_POST_URL ?? "https://ethanbiancardi.vercel.app/api/kalshi-arb/run";
const MAX_FINDS = 200; // the route refuses more

async function main() {
  const dry = process.argv.includes("--dry");
  const scan = await scanKalshi({ maxSeconds: 150 });
  console.log(
    `Scanned ${scan.events.toLocaleString()} events / ${scan.markets.toLocaleString()} markets in ${scan.seconds}s` +
      `${scan.complete ? "" : " (stopped early)"}: ${scan.finds.length} finds`,
  );
  for (const f of scan.finds.slice(0, 10)) {
    console.log(`  ${f.kind.padEnd(7)} $${f.profit.toFixed(2)}/set x ${f.sets} = $${f.maxProfit.toFixed(2)}  ${f.daysToSettle ?? "?"}d  ${f.title}`);
  }
  if (dry) return;

  const secret = process.env.CRON_SECRET;
  if (!secret) throw new Error("CRON_SECRET isn't set (or pass --dry)");
  const res = await fetch(POST_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ...scan, finds: scan.finds.slice(0, MAX_FINDS) }),
  });
  const text = await res.text();
  console.log(`Site answered ${res.status}: ${text.slice(0, 500)}`);
  if (!res.ok) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

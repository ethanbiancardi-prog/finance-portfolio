import type { Metadata } from "next";
import { PageShell } from "@/components/ui";
import Scorecard from "./Scorecard";

export const metadata: Metadata = { title: "Indicator Scorecard" };

export default function Page() {
  return (
    <PageShell
      eyebrow="quant tools"
      title="Indicator Scorecard"
      description="Thirteen chart signals traders swear by, tested on every time they fired since 2017. Did the stock do better afterwards than on an average day? Mostly, no."
    >
      <Scorecard />
    </PageShell>
  );
}

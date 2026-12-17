import type { Metadata } from "next";
import LearnNav from "@/components/learn/LearnNav";

export const metadata: Metadata = {
  title: "PRISM Learn",
  description: "Quantitative finance from zero: Python, statistics and trading strategies, built on primary sources.",
};

// The site-wide Nav hides itself under /learn (see components/Nav.tsx), so
// this is the only header on these pages.
export default function LearnLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <LearnNav />
      {children}
    </>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MotifMark } from "@/components/Motif";
import ThemeSwitcher from "@/components/ThemeSwitcher";

// PRISM Learn's own header. On purpose it has no links into the trading side
// of the site: Learn is a separate course that happens to share the domain.
export default function LearnNav() {
  const pathname = usePathname();
  const home = pathname === "/learn";
  return (
    <nav className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
      <div className="flex w-full items-center gap-2 px-3 py-1.5 sm:px-6 lg:px-10">
        <Link
          href="/learn"
          aria-label="PRISM Learn home"
          className={`inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-1 py-0.5 ${
            home ? "text-foreground" : "text-zinc-400 hover:text-foreground"
          }`}
        >
          <MotifMark size={26} />
          <span className="text-[15px] font-semibold tracking-[0.18em]">PRISM</span>
          <span className="text-[11px] caps text-accent">Learn</span>
        </Link>
        <span className="flex-1" />
        <Link
          href="/learn"
          className={`rounded-[var(--radius-sm)] px-2 py-1 text-[11px] caps ${
            home ? "bg-accent text-background" : "text-zinc-500 hover:bg-border/60 hover:text-foreground"
          }`}
        >
          Curriculum
        </Link>
        <ThemeSwitcher />
      </div>
    </nav>
  );
}

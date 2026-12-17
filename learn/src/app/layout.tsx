import type { Metadata } from "next";
import LearnNav from "@/components/learn/LearnNav";
import "./globals.css";

// PRISM Learn is its own site (its own Vercel project, built from learn/ in
// the repo). It shares no pages, links or code with the trading site; the
// UI pieces in components/ are copies so the two can change independently.

export const metadata: Metadata = {
  title: { default: "PRISM Learn", template: "%s · PRISM Learn" },
  description: "Quantitative finance from zero: Python, statistics and trading strategies, built on primary sources.",
};

// Applies the saved theme (mode + accent + style) before first paint, so
// there is no flash of the default theme. Same script as the trading site.
const THEME_INIT_SCRIPT = `(function(){try{var p=localStorage.getItem('theme-mode')||'dark';var a=localStorage.getItem('theme-accent');var s=localStorage.getItem('theme-style');var isDark=p==='dark'||(p==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);var r=document.documentElement;r.setAttribute('data-mode',isDark?'dark':'light');if(a&&a!=='amber')r.setAttribute('data-accent',a);if(s!=='terminal')r.setAttribute('data-style','modern');}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <LearnNav />
        {children}
        <footer className="mt-auto border-t border-border px-3 py-4 text-[11px] text-zinc-500 sm:px-6 lg:px-10">
          PRISM Learn · by Ethan Biancardi · Educational, not investment advice.
        </footer>
      </body>
    </html>
  );
}

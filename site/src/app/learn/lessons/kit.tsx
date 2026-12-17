import type { ReactNode } from "react";

// Small pieces every lesson uses: inline code, bold, "Your turn" callouts,
// formula boxes, glossary and sources lists.

export function Code({ children }: { children: ReactNode }) {
  return <code className="rounded-sm bg-border/60 px-1 py-px font-mono text-[14px] text-foreground">{children}</code>;
}

export function B({ children }: { children: ReactNode }) {
  return <strong className="font-semibold text-foreground">{children}</strong>;
}

export function YourTurn({ children }: { children: ReactNode }) {
  return (
    <p className="border-l-2 border-accent pl-3">
      <B>Your turn.</B> {children}
    </p>
  );
}

export function Note({ title, children }: { title: string; children: ReactNode }) {
  return (
    <p className="border-l-2 border-accent pl-3">
      <B>{title}</B> {children}
    </p>
  );
}

export function Formula({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-[var(--radius-sm)] border border-border bg-panel px-4 py-3 text-center font-mono text-[15px] text-foreground">
      {children}
    </p>
  );
}

export const linkClass = "text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent";

export function A({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className={linkClass} href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

export function Glossary({ items }: { items: [string, string][] }) {
  return (
    <>
      <h3 className="pt-2 text-[13px] caps text-zinc-500">glossary</h3>
      <dl className="divide-y divide-border/60 text-[15px]">
        {items.map(([t, d]) => (
          <div key={t} className="grid grid-cols-1 gap-1 py-2 sm:grid-cols-[9rem_1fr] sm:gap-3">
            <dt className="font-mono text-[14px] text-foreground">{t}</dt>
            <dd>{d}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

export function Sources({ children }: { children: ReactNode }) {
  return (
    <>
      <h3 className="pt-2 text-[13px] caps text-zinc-500">sources</h3>
      <ul className="space-y-2 text-[14px] leading-6">{children}</ul>
    </>
  );
}

/** Prices since 2016 (Alpaca daily bars, adjusted for splits and dividends). */
export const PRICE_DATA_NOTE =
  "Price data: daily bars from Alpaca (SIP feed), adjusted for splits and dividends, Jan 4 2016 – Nov 3 2026, from the site's own data cache.";

// Shared Python preludes.
export const LOAD_AAPL = `import pandas as pd
df = pd.read_csv("aapl.csv", parse_dates=["date"], index_col="date")
`;

export const LOAD_PRICES = `import pandas as pd
prices = pd.read_csv("prices.csv", parse_dates=["date"], index_col="date")
`;

export const MCKINNEY = (
  <li>
    McKinney, W. (2010). Data Structures for Statistical Computing in Python. <em>Proceedings of the 9th Python in
    Science Conference</em>, 56–61. <A href="https://doi.org/10.25080/Majora-92bf1922-00a">doi:10.25080/Majora-92bf1922-00a</A>{" "}
    (the original pandas paper)
  </li>
);

export const HUNTER = (
  <li>
    Hunter, J. D. (2007). Matplotlib: A 2D Graphics Environment. <em>Computing in Science &amp; Engineering</em>, 9(3),
    90–95. <A href="https://doi.org/10.1109/MCSE.2007.55">doi:10.1109/MCSE.2007.55</A>
  </li>
);

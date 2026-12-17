# PRISM Learn

A beginner course in quantitative finance, separate from the PRISM trading
site. Its own Next.js app and its own Vercel project (root directory
`learn/`). It shares no pages, links or code with `site/`; the few UI pieces
in `src/components` are copies.

- `/` the curriculum, `/<slug>` each of the 13 lessons (`src/app/curriculum.ts`,
  bodies in `src/app/lessons/`). Python runs in the browser via Pyodide
  (`src/components/learn/`).
- `/reference` and `/reference/<slug>`: eight finance reference notes
  (`src/app/reference/content.ts`).
- Data: `public/data/learn/` (aapl.csv, prices.csv, earnings.csv). earnings.csv
  is rebuilt from the trading site's SEC 8-K cache by
  `site/scripts/learn/build-earnings.ts`, run from `site/`.

Rules: every number in a lesson comes from running its code; every cited paper
has a DOI checked on Crossref; mobile-friendly; "Educational, not investment
advice" stays in the footer.

    npm install
    npm run dev

// PRISM Learn: a month-long quantitative-finance course, from zero Python.
// Kept apart from the trading pages on purpose (own nav, no links across).
// A lesson with `ready: false` shows on the home page as "coming soon".

export type Lesson = { slug: string; title: string; blurb: string; ready: boolean };
export type Week = { n: number; title: string; goal: string; lessons: Lesson[] };

export const WEEKS: Week[] = [
  {
    n: 1,
    title: "Python on stock prices",
    goal: "Write your first Python, on real Apple prices. Variables, lists, loops, then pandas.",
    lessons: [
      {
        slug: "python-on-prices",
        title: "Your first Python on real stock prices",
        blurb: "Variables, math, lists and a loop. Ends with every daily return of Apple over two weeks.",
        ready: true,
      },
      {
        slug: "functions",
        title: "Functions: reusable calculations",
        blurb: "Package the return math once, then run it on Apple, Microsoft and Coca-Cola. Ends with compounding.",
        ready: true,
      },
      { slug: "pandas-intro", title: "pandas: the spreadsheet inside Python", blurb: "Load years of prices into a table and chart them.", ready: true },
    ],
  },
  {
    n: 2,
    title: "Your first real strategy",
    goal: "Build a trend-following backtest, then learn every way a backtest can fool you.",
    lessons: [
      { slug: "risk-and-reward", title: "Volatility, Sharpe ratio, drawdown", blurb: "How quants score a strategy.", ready: true },
      { slug: "moving-average-backtest", title: "Backtest a moving-average strategy", blurb: "Your first strategy, coded by you.", ready: true },
      { slug: "why-backtests-lie", title: "Why backtests lie", blurb: "Overfitting, look-ahead bias, and the deflated Sharpe ratio.", ready: true },
    ],
  },
  {
    n: 3,
    title: "Ranking stocks",
    goal: "Momentum across many stocks, plus just enough matrix math to size positions.",
    lessons: [
      { slug: "momentum", title: "The momentum effect", blurb: "Rank 52 stocks by past returns each month, and test whether it is luck.", ready: true },
      { slug: "matrices-just-enough", title: "Matrices, just enough", blurb: "Correlation tables and portfolio variance without a linear algebra class.", ready: true },
      { slug: "position-sizing", title: "Sizing positions by risk", blurb: "Why equal dollars isn't equal risk.", ready: true },
    ],
  },
  {
    n: 4,
    title: "Events and pairs",
    goal: "Use the t-tests and regression from basic stats on real trading questions.",
    lessons: [
      { slug: "event-studies", title: "Event studies: earnings drift", blurb: "Do prices keep moving after earnings news?", ready: true },
      { slug: "pairs-trading", title: "Pairs trading", blurb: "Regression hedge ratios, cointegration, and trading the spread.", ready: true },
    ],
  },
];

export const LESSONS = WEEKS.flatMap((w) => w.lessons.map((l) => ({ ...l, week: w.n })));

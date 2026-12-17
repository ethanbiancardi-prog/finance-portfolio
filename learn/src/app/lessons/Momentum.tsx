import { FocusLesson, type FocusStep } from "@/components/learn/FocusLesson";
import { PythonCell } from "@/components/learn/PythonCell";
import { A, B, Code, Formula, Glossary, LOAD_PRICES, Note, PRICE_DATA_NOTE, Sources, YourTurn } from "./kit";

// Lesson 3.1. Data: public/data/learn/prices.csv, month-ends Jan 2016 – Oct
// 2026 (Nov 2026 is cut: only 3 days). Every number in the text was computed
// from that file with pandas 2.3.1 / scipy 1.14.1 in Pyodide 0.28.3 (Dec 17 2026).

const F = ["prices.csv"];
const MONTHLY = `${LOAD_PRICES}import numpy as np
m = prices.loc[:"2026-10-31"].resample("ME").last()     # last close of each month
stocks = m.drop(columns="SPY")
`;
const MRET = `${MONTHLY}mret = stocks.pct_change()
`;
const SCORE = `${MRET}score = stocks.shift(1) / stocks.shift(12) - 1
`;
const TOP = `${SCORE}rank = score.rank(axis=1, ascending=False)
top = (rank <= 10).astype(float)
`;
const PORT = `${TOP}winners = (mret * top.shift(1)).sum(axis=1) / 10
everyone = mret.mean(axis=1)
spy = m["SPY"].pct_change()
start = score.dropna().index[0]                       # first month every stock has a score
months = mret.loc[start:].index[1:]                    # months we can actually hold a portfolio

def scorecard(r):
    r = r.loc[months]
    growth = (1 + r).cumprod()
    return {
        "return": growth.iloc[-1] ** (12 / len(r)) - 1,
        "volatility": r.std() * np.sqrt(12),
        "sharpe": r.mean() / r.std() * np.sqrt(12),
        "max_drawdown": (growth / growth.cummax() - 1).min(),
    }
`;

const STEPS: FocusStep[] = [
  {
    title: "Winners keep winning (sometimes)",
    body: (
      <>
        <p>
          In 1993, Narasimhan Jegadeesh and Sheridan Titman published one of the most famous results in finance:
          stocks that rose the most over the past 3 to 12 months tended to <B>keep outperforming</B> over the next few
          months, and past losers kept underperforming. They found it in US stocks from 1965 to 1989. It has since
          been found in other countries and other markets too (Asness, Moskowitz &amp; Pedersen, 2013). This is{" "}
          <B>momentum</B>.
        </p>
        <p>The standard recipe, which you&apos;ll code this lesson:</p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>At each month-end, score every stock by its return over the past 12 months, <B>skipping</B> the most recent month.</li>
          <li>Rank the stocks by that score.</li>
          <li>Hold the top 10, equal weight, for the next month. Repeat.</li>
        </ol>
        <Note title="Why skip the last month?">
          Over very short horizons, about one month, returns tend to <em>reverse</em> slightly (Jegadeesh, 1990).
          Leaving that month out keeps the reversal from muddying the momentum score.
        </Note>
      </>
    ),
  },
  {
    title: "Step 1: from days to months",
    gate: "l7-ex1",
    body: (
      <>
        <p>
          Momentum trades monthly, so first turn daily prices into month-end prices. <Code>.resample(&quot;ME&quot;)</Code>{" "}
          groups the rows by month (&ldquo;ME&rdquo; = month end) and <Code>.last()</Code> keeps each month&apos;s last
          close. November 2026 is cut off because the data stops on Nov 3.
        </p>
        <YourTurn>
          <Code>m</Code> and <Code>stocks</Code> (month-end prices, SPY removed) are loaded. Set <Code>mret</Code> to
          every stock&apos;s monthly return.
        </YourTurn>
        <PythonCell
          id="l7-ex1"
          files={F}
          prelude={MONTHLY}
          starter={`mret = ___\n\nprint(stocks.shape, "= (months, stocks)")\nprint(mret[["AAPL", "NVDA", "XOM"]].tail(3).round(3))`}
          solution={`mret = stocks.pct_change()\n\nprint(stocks.shape, "= (months, stocks)")\nprint(mret[["AAPL", "NVDA", "XOM"]].tail(3).round(3))`}
          check={`assert mret.shape == stocks.shape and abs(mret["AAPL"].iloc[-1] - stocks["AAPL"].iloc[-1] / stocks["AAPL"].iloc[-2] + 1) < 1e-12, "mret = stocks.pct_change(), the same as daily returns but on monthly prices"`}
          hint="mret = stocks.pct_change()"
        />
      </>
    ),
  },
  {
    title: "Step 2: the momentum score",
    gate: "l7-ex2",
    body: (
      <>
        <p>
          The &ldquo;12 minus 1&rdquo; score is the return from 12 months ago to 1 month ago. With month-end prices
          that&apos;s
        </p>
        <Formula>score = price 1 month ago / price 12 months ago − 1</Formula>
        <p>
          <Code>.shift(1)</Code> gives the price one row (month) earlier and <Code>.shift(12)</Code> twelve rows
          earlier, for every stock at once.
        </p>
        <YourTurn>Set <Code>score</Code>.</YourTurn>
        <PythonCell
          id="l7-ex2"
          files={F}
          prelude={MRET}
          starter={`score = ___\n\nprint("latest scores (end of Oct 2026), highest first:")\nprint(score.iloc[-1].sort_values(ascending=False).head(5).round(2))`}
          solution={`score = stocks.shift(1) / stocks.shift(12) - 1\n\nprint("latest scores (end of Oct 2026), highest first:")\nprint(score.iloc[-1].sort_values(ascending=False).head(5).round(2))`}
          check={`_w = stocks.shift(1) / stocks.shift(12) - 1\nassert ((score - _w).abs().max().max()) < 1e-12, "score = stocks.shift(1) / stocks.shift(12) - 1"`}
          hint="score = stocks.shift(1) / stocks.shift(12) - 1"
        />
        <p>
          <Code>.iloc[-1]</Code> is the last row: one score per stock. The first 12 months have no score (no price 12
          months earlier), so the strategy starts in February 2017.
        </p>
      </>
    ),
  },
  {
    title: "Step 3: rank and pick the top 10",
    gate: "l7-ex3",
    body: (
      <>
        <p>
          <Code>.rank(axis=1, ascending=False)</Code> ranks across each <B>row</B> (each month&apos;s stocks against
          each other, that&apos;s what <Code>axis=1</Code> means), highest score = rank 1. Then{" "}
          <Code>rank &lt;= 10</Code> is True for the top 10.
        </p>
        <YourTurn>
          Set <Code>rank</Code>, then <Code>top</Code>: 1.0 for the 10 best-ranked stocks each month, 0.0 otherwise.
        </YourTurn>
        <PythonCell
          id="l7-ex3"
          files={F}
          prelude={SCORE}
          starter={`rank = ___\ntop = ___\n\nlatest = top.iloc[-1]\nprint("the top 10 at the end of Oct 2026:", list(latest[latest == 1].index))\nprint("stocks held each month:", top.loc["2017":].sum(axis=1).unique())`}
          solution={`rank = score.rank(axis=1, ascending=False)\ntop = (rank <= 10).astype(float)\n\nlatest = top.iloc[-1]\nprint("the top 10 at the end of Oct 2026:", list(latest[latest == 1].index))\nprint("stocks held each month:", top.loc["2017":].sum(axis=1).unique())`}
          check={`_r = score.rank(axis=1, ascending=False)\nassert ((rank - _r).abs().max().max()) < 1e-12, "rank = score.rank(axis=1, ascending=False)"\nassert (top == (_r <= 10).astype(float)).all().all(), "top = (rank <= 10).astype(float)"`}
          hint="rank = score.rank(axis=1, ascending=False) and top = (rank <= 10).astype(float)"
        />
        <p>
          A mix: oil companies (Exxon, ConocoPhillips, Chevron), chip and network stocks (Intel, AMD, Cisco) and
          drugmakers (Merck, J&amp;J, Lilly). Momentum doesn&apos;t care what a company does, only how its price
          moved.
        </p>
      </>
    ),
  },
  {
    title: "Step 4: the portfolio's return",
    gate: "l7-ex4",
    body: (
      <>
        <p>
          Lesson 2.3, again: the top 10 picked at the end of January can only earn <B>February&apos;s</B> return. So
          shift the picks one month before multiplying. Each month the portfolio earns the average return of the 10
          stocks it holds:
        </p>
        <Formula>winners = (mret × top.shift(1)).sum(axis=1) / 10</Formula>
        <YourTurn>
          Set <Code>winners</Code>, and <Code>everyone</Code> to the equal-weighted average of <em>all</em> 52 stocks
          (lesson 2.3&apos;s <Code>.mean(axis=1)</Code>): the fair benchmark, since it has the same survivorship bias.
        </YourTurn>
        <PythonCell
          id="l7-ex4"
          files={F}
          prelude={TOP}
          starter={`winners = ___\neveryone = ___\n\nprint(pd.DataFrame({"winners": winners, "everyone": everyone}).loc["2024-01":"2024-06"].round(3))`}
          solution={`winners = (mret * top.shift(1)).sum(axis=1) / 10\neveryone = mret.mean(axis=1)\n\nprint(pd.DataFrame({"winners": winners, "everyone": everyone}).loc["2024-01":"2024-06"].round(3))`}
          check={`_w = (mret * top.shift(1)).sum(axis=1) / 10\nassert ((winners - _w).abs().max()) < 1e-12, "winners = (mret * top.shift(1)).sum(axis=1) / 10. Did you shift top by 1?"\nassert ((everyone - mret.mean(axis=1)).abs().max()) < 1e-12, "everyone = mret.mean(axis=1)"`}
          hint="winners = (mret * top.shift(1)).sum(axis=1) / 10 and everyone = mret.mean(axis=1)"
        />
      </>
    ),
  },
  {
    title: "Step 5: the scorecard",
    body: (
      <>
        <p>
          Your scorecard, adjusted for monthly data (√12 instead of √252), over the 117 months from February 2017 to
          October 2026. Press <B>Run</B>:
        </p>
        <PythonCell
          id="l7-score"
          files={F}
          prelude={PORT}
          starter={`table = pd.DataFrame({"momentum top 10": scorecard(winners), "all 52 stocks": scorecard(everyone), "SPY": scorecard(spy)}).T\nprint(table.round(3))\n\nimport matplotlib.pyplot as plt\nfor name, r in [("momentum top 10", winners), ("all 52 stocks", everyone), ("SPY", spy)]:\n    (1 + r.loc[months]).cumprod().plot(figsize=(8, 3.5), label=name, logy=True)\nplt.legend()\nplt.title("Value of $1, monthly, Feb 2017 – Oct 2026")`}
        />
        <div className="overflow-hidden rounded-[var(--radius-sm)] border border-border">
          <table className="w-full text-right text-[14px] tabular-nums">
            <thead className="bg-panel text-[11px] caps text-zinc-500">
              <tr>
                <th className="px-3 py-1.5 text-left font-normal" />
                <th className="px-3 py-1.5 font-normal">return / yr</th>
                <th className="px-3 py-1.5 font-normal">volatility</th>
                <th className="px-3 py-1.5 font-normal">Sharpe</th>
                <th className="px-3 py-1.5 font-normal">max drawdown</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {[
                ["momentum top 10", "25.5%", "20.9%", "1.20", "−20.7%"],
                ["all 52 stocks", "18.9%", "15.7%", "1.19", "−22.4%"],
                ["SPY", "14.8%", "15.5%", "0.97", "−23.9%"],
              ].map((row) => (
                <tr key={row[0]} className="border-t border-border/60">
                  {row.map((c, k) => (
                    <td key={k} className={`px-3 py-1.5 ${k === 0 ? "text-left" : ""}`}>
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Momentum earned the most, <B>25.5%</B> a year. But look at the Sharpe column: <B>1.20 vs 1.19</B>. It took
          more risk to get there, so per unit of risk it was no better than owning all 52 stocks. And both beat SPY
          mostly thanks to survivorship bias (lesson 2.3).
        </p>
      </>
    ),
  },
  {
    title: "Challenge: is it real, or luck?",
    gate: "l7-challenge",
    body: (
      <>
        <p>
          Time for your stats class. Each month, momentum either beat the equal-weight benchmark or didn&apos;t. If
          momentum has no real edge, the average of those monthly differences should be zero. That&apos;s a{" "}
          <B>one-sample t-test</B> with the null hypothesis &ldquo;mean difference = 0.&rdquo;
        </p>
        <YourTurn>
          Set <Code>diff</Code> to <Code>winners − everyone</Code> over the holding <Code>months</Code>, then{" "}
          <Code>test</Code> to <Code>ttest_1samp(diff, 0)</Code>.
        </YourTurn>
        <PythonCell
          id="l7-challenge"
          files={F}
          prelude={PORT}
          starter={`from scipy.stats import ttest_1samp\n\ndiff = ___\ntest = ___\n\nprint("average monthly edge:", round(diff.mean() * 100, 2), "%")\nprint("months it won:", (diff > 0).sum(), "of", len(diff))\nprint("t =", round(test.statistic, 2), "  p =", round(test.pvalue, 3))`}
          solution={`from scipy.stats import ttest_1samp\n\ndiff = (winners - everyone).loc[months]\ntest = ttest_1samp(diff, 0)\n\nprint("average monthly edge:", round(diff.mean() * 100, 2), "%")\nprint("months it won:", (diff > 0).sum(), "of", len(diff))\nprint("t =", round(test.statistic, 2), "  p =", round(test.pvalue, 3))`}
          check={`assert len(diff) == len(months), "Keep only the holding months: (winners - everyone).loc[months]"\nassert abs(test.statistic - ttest_1samp((winners - everyone).loc[months], 0).statistic) < 1e-9, "test = ttest_1samp(diff, 0)"`}
          hint="diff = (winners - everyone).loc[months] and test = ttest_1samp(diff, 0)"
        />
        <p>
          <B>t ≈ 1.40, p ≈ 0.165.</B> Not significant at 5%. With only 52 stocks and ten years, the edge is too small
          compared with the noise to tell it apart from luck. That doesn&apos;t mean momentum is fake: Jegadeesh and
          Titman had thousands of stocks and 25 years, and later checks found it continued in the 1990s (Jegadeesh
          &amp; Titman, 2001). It means <em>this</em> test can&apos;t confirm it, and you should say so.
        </p>
        <Note title="And a warning from the research:">
          momentum sometimes <B>crashes</B>. When a bear market ends, beaten-down losers can rebound violently, and a
          strategy that bets against them (or just isn&apos;t holding them) gets hit hard (Daniel &amp; Moskowitz,
          2016).
        </Note>
      </>
    ),
  },
  {
    title: "Wrap-up",
    body: (
      <>
        <p>
          You built a cross-sectional strategy, one that compares many stocks against each other each month: monthly
          prices, a 12-minus-1 score, a ranking, the top 10, a one-month delay, a benchmark with the same biases, and
          a t-test. This is the skeleton of most stock-picking quant strategies. Only the score changes.
        </p>
        <Note title="Next:">
          the top 10 got equal dollars, but Intel moves far more than Johnson &amp; Johnson. To size positions by risk
          you need to know how stocks move <em>together</em>, which means matrices. Just enough of them.
        </Note>
        <Glossary
          items={[
            ["momentum", "Recent winners tend to keep outperforming for a few months."],
            ["12-minus-1", "Return from 12 months ago to 1 month ago, skipping the latest month."],
            ["cross-sectional", "Comparing many stocks against each other at the same time."],
            [".resample(\"ME\")", "Group daily rows into months (ME = month end)."],
            [".rank(axis=1)", "Rank the values across each row."],
            ["t-test", "Is the average different from 0 by more than noise would explain?"],
            ["momentum crash", "A sudden, large loss when past losers rebound sharply."],
          ]}
        />
        <Sources>
          <li>
            Jegadeesh, N. &amp; Titman, S. (1993). Returns to Buying Winners and Selling Losers: Implications for Stock
            Market Efficiency. <em>Journal of Finance</em>, 48(1), 65–91.{" "}
            <A href="https://doi.org/10.1111/j.1540-6261.1993.tb04702.x">doi:10.1111/j.1540-6261.1993.tb04702.x</A>
          </li>
          <li>
            Jegadeesh, N. &amp; Titman, S. (2001). Profitability of Momentum Strategies: An Evaluation of Alternative
            Explanations. <em>Journal of Finance</em>, 56(2), 699–720.{" "}
            <A href="https://doi.org/10.1111/0022-1082.00342">doi:10.1111/0022-1082.00342</A>
          </li>
          <li>
            Jegadeesh, N. (1990). Evidence of Predictable Behavior of Security Returns. <em>Journal of Finance</em>,
            45(3), 881–898. <A href="https://doi.org/10.1111/j.1540-6261.1990.tb05110.x">doi:10.1111/j.1540-6261.1990.tb05110.x</A>
          </li>
          <li>
            Asness, C. S., Moskowitz, T. J. &amp; Pedersen, L. H. (2013). Value and Momentum Everywhere.{" "}
            <em>Journal of Finance</em>, 68(3), 929–985.{" "}
            <A href="https://doi.org/10.1111/jofi.12021">doi:10.1111/jofi.12021</A>
          </li>
          <li>
            Daniel, K. &amp; Moskowitz, T. J. (2016). Momentum crashes. <em>Journal of Financial Economics</em>,
            122(2), 221–247. <A href="https://doi.org/10.1016/j.jfineco.2015.12.002">doi:10.1016/j.jfineco.2015.12.002</A>
          </li>
          <li>{PRICE_DATA_NOTE}</li>
        </Sources>
      </>
    ),
  },
];

export default function Momentum() {
  return <FocusLesson slug="momentum" steps={STEPS} />;
}

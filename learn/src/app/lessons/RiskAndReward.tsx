import { CodeTracer } from "@/components/learn/CodeTracer";
import { FocusLesson, type FocusStep } from "@/components/learn/FocusLesson";
import { PythonCell } from "@/components/learn/PythonCell";
import { A, B, Code, Formula, Glossary, LOAD_PRICES, MCKINNEY, Note, PRICE_DATA_NOTE, Sources, YourTurn } from "./kit";

// Lesson 2.1. Data: public/data/learn/prices.csv (daily closes since 2016 for
// SPY and 52 large US stocks). Every number in the text was computed from that
// file with pandas 2.3.1 in Pyodide 0.28.3 (Dec 17 2026). Risk-free rate set
// to 0 on purpose, and the text says so.

const F = ["prices.csv"];
const RETS = `${LOAD_PRICES}import numpy as np
rets = prices.pct_change().iloc[1:]     # drop the first row: no day before it
`;
const FUNCS = `${RETS}
def ann_return(r):
    growth = (1 + r).prod()
    return growth ** (252 / len(r)) - 1

def ann_vol(r):
    return r.std() * np.sqrt(252)

def sharpe(r):
    return r.mean() / r.std() * np.sqrt(252)

def max_drawdown(r):
    growth = (1 + r).cumprod()
    return (growth / growth.cummax() - 1).min()
`;

const STEPS: FocusStep[] = [
  {
    title: "Return isn't the whole story",
    body: (
      <>
        <p>
          Two funds both made 10% last year. One rose smoothly; the other fell 40% in March and clawed back. Same
          return, very different experience, and many people sell the second one at the bottom. Quants score a
          strategy on <B>reward and risk together</B>. This lesson builds the four numbers every backtest report
          shows.
        </p>
        <p>
          New file: <Code>prices.csv</Code> holds daily closes since 2016 for <B>SPY</B> (an S&amp;P 500 index fund,
          the usual benchmark) and 52 large US stocks, one column each. One line turns it all into returns:
        </p>
        <PythonCell
          id="l4-hello"
          files={F}
          starter={`import pandas as pd\n\nprices = pd.read_csv("prices.csv", parse_dates=["date"], index_col="date")\nrets = prices.pct_change().iloc[1:]\n\nprint(prices.shape)       # (rows, columns)\nprint(rets[["SPY", "AAPL", "KO", "NVDA", "INTC"]].tail())`}
        />
        <p>
          <Code>.pct_change()</Code> works on every column at once. <Code>.iloc[1:]</Code> drops row 0, the day with
          no day before it. Double brackets, <Code>rets[[...]]</Code>, pick several columns.
        </p>
      </>
    ),
  },
  {
    title: "1. Annual return",
    gate: "l4-ex1",
    body: (
      <>
        <p>
          &ldquo;$1 became $3.40 over ten years&rdquo; is hard to compare with a 3-year result. So returns are quoted{" "}
          <B>per year</B>: the steady yearly rate that would compound to the same final value. With about 252 trading
          days in a year:
        </p>
        <Formula>annual return = growth<sup>252 / days</sup> − 1</Formula>
        <p>
          where <Code>growth</Code> is what $1 became: <Code>(1 + r).prod()</Code>, the product of every{" "}
          <Code>(1 + r)</Code>. (<Code>.prod()</Code> is <Code>.cumprod()</Code>&apos;s last value.) <Code>**</Code> is
          &ldquo;to the power of.&rdquo;
        </p>
        <YourTurn>Finish <Code>ann_return(r)</Code>.</YourTurn>
        <PythonCell
          id="l4-ex1"
          files={F}
          prelude={RETS}
          starter={`def ann_return(r):\n    growth = (1 + r).prod()\n    return ___\n\nprint("SPY:", round(ann_return(rets["SPY"]) * 100, 2), "% a year")`}
          solution={`def ann_return(r):\n    growth = (1 + r).prod()\n    return growth ** (252 / len(r)) - 1\n\nprint("SPY:", round(ann_return(rets["SPY"]) * 100, 2), "% a year")`}
          check={`_g = (1 + rets["SPY"]).prod()\nassert abs(ann_return(rets["SPY"]) - (_g ** (252 / len(rets)) - 1)) < 1e-9, "growth ** (252 / len(r)) - 1. Brackets around 252 / len(r) matter."`}
          hint="return growth ** (252 / len(r)) - 1"
        />
        <p>
          SPY: about <B>14.73% a year</B> from 2016 to Nov 2026.
        </p>
      </>
    ),
  },
  {
    title: "2. Volatility: how bumpy the ride is",
    gate: "l4-ex2",
    body: (
      <>
        <p>
          The usual measure of risk is <B>volatility</B>: the standard deviation of returns, which you know from
          stats. Daily standard deviation is turned into a yearly number by multiplying by √252:
        </p>
        <Formula>annual volatility = std(daily returns) × √252</Formula>
        <Note title="Why √252 and not 252?">
          From stats: for independent random variables, <em>variances</em> add. A year is about 252 daily returns, so
          the yearly variance is about 252 × the daily variance, and the standard deviation is the square root of
          that: √252 × daily std. (It assumes days are independent, which is roughly but not exactly true. See the
          next step.)
        </Note>
        <YourTurn>
          Finish <Code>ann_vol(r)</Code>. <Code>r.std()</Code> is the standard deviation and <Code>np.sqrt</Code> the
          square root.
        </YourTurn>
        <PythonCell
          id="l4-ex2"
          files={F}
          prelude={RETS}
          starter={`def ann_vol(r):\n    return ___\n\nfor t in ["SPY", "KO", "NVDA"]:\n    print(t, round(ann_vol(rets[t]) * 100, 1), "% volatility")`}
          solution={`def ann_vol(r):\n    return r.std() * np.sqrt(252)\n\nfor t in ["SPY", "KO", "NVDA"]:\n    print(t, round(ann_vol(rets[t]) * 100, 1), "% volatility")`}
          check={`assert abs(ann_vol(rets["SPY"]) - rets["SPY"].std() * np.sqrt(252)) < 1e-12, "r.std() * np.sqrt(252)"`}
          hint="return r.std() * np.sqrt(252)"
        />
        <p>
          SPY about <B>17%</B>, Coca-Cola about <B>18%</B>, Nvidia about <B>49%</B>. A rough reading from the bell
          curve: in about two years out of three, SPY&apos;s return lands within ±17 points of its average.
        </p>
      </>
    ),
  },
  {
    title: "Risk comes in bursts",
    body: (
      <>
        <p>
          Volatility isn&apos;t constant. Measure it over a sliding 21-day window (about one month) with{" "}
          <Code>.rolling(21).std()</Code>, which recomputes the standard deviation each day using only the last 21
          days. Press <B>Run</B>:
        </p>
        <PythonCell
          id="l4-roll"
          files={F}
          prelude={RETS}
          starter={`import matplotlib.pyplot as plt\n\nrolling_vol = rets["SPY"].rolling(21).std() * np.sqrt(252)\nrolling_vol.plot(figsize=(8, 3.5))\nplt.title("SPY volatility, measured over the last 21 trading days")\nplt.ylabel("annualized")\n\nprint("calmest:", rolling_vol.idxmin().date(), round(rolling_vol.min() * 100, 1), "%")\nprint("wildest:", rolling_vol.idxmax().date(), round(rolling_vol.max() * 100, 1), "%")`}
        />
        <p>
          From about <B>3%</B> in calm October 2017 to about <B>87%</B> in April 2020. Big moves follow big moves:
          this is <B>volatility clustering</B>, one of the best-documented facts about markets (Mandelbrot, 1963; Cont,
          2001). It&apos;s why a strategy that looked safe in a calm year can blow up in a wild one, and why your
          √252 rule is only approximate.
        </p>
      </>
    ),
  },
  {
    title: "3. The Sharpe ratio: reward per unit of risk",
    gate: "l4-ex3",
    body: (
      <>
        <p>
          William Sharpe (Nobel Prize, 1990) proposed dividing the extra return you earn by the risk you took to earn
          it (Sharpe, 1966, 1994). With daily returns:
        </p>
        <Formula>Sharpe = mean(daily returns) / std(daily returns) × √252</Formula>
        <p>
          Rough guide: above 0.5 is decent for a stock, about 1 is very good over many years, and a backtest showing
          2+ deserves suspicion (lesson 2.3 explains why).
        </p>
        <Note title="A simplification, said out loud:">
          Sharpe&apos;s real formula subtracts the <B>risk-free rate</B> (what cash in Treasury bills paid) from the
          return first. We use 0 to keep the code short. Cash paid near 0% from 2016 to 2021, but 4–5% in 2023–24, so
          our Sharpe ratios are a bit flattering.
        </Note>
        <YourTurn>
          Finish <Code>sharpe(r)</Code>.
        </YourTurn>
        <PythonCell
          id="l4-ex3"
          files={F}
          prelude={RETS}
          starter={`def sharpe(r):\n    return ___\n\nfor t in ["SPY", "AAPL", "KO", "NVDA", "INTC"]:\n    print(t, round(sharpe(rets[t]), 2))`}
          solution={`def sharpe(r):\n    return r.mean() / r.std() * np.sqrt(252)\n\nfor t in ["SPY", "AAPL", "KO", "NVDA", "INTC"]:\n    print(t, round(sharpe(rets[t]), 2))`}
          check={`assert abs(sharpe(rets["SPY"]) - rets["SPY"].mean() / rets["SPY"].std() * np.sqrt(252)) < 1e-9, "r.mean() / r.std() * np.sqrt(252)"`}
          hint="return r.mean() / r.std() * np.sqrt(252)"
        />
        <p>
          SPY <B>0.88</B>, Apple <B>0.99</B>, Coca-Cola <B>0.67</B>, Nvidia <B>1.30</B>, Intel <B>0.40</B>. Nvidia
          was wildly volatile and <em>still</em> had the best reward per unit of risk. Picking it in 2016 was luck or
          genius; the Sharpe ratio alone can&apos;t tell you which.
        </p>
      </>
    ),
  },
  {
    title: "4. Maximum drawdown: the worst fall",
    gate: "l4-ex4",
    body: (
      <>
        <p>
          Volatility counts ups and downs alike. Investors feel the downs. <B>Drawdown</B> is how far you are below
          your highest value so far, and <B>maximum drawdown</B> is the worst it ever got. Watch it on a made-up
          account:
        </p>
        <CodeTracer
          code={`values = [1.0, 1.2, 0.9, 1.1, 1.3]\npeak = 0\nworst = 0\nfor v in values:\n    peak = max(peak, v)\n    drawdown = v / peak - 1\n    worst = min(worst, drawdown)`}
          watch={["v", "peak", "drawdown", "worst"]}
          captions={{
            4: "Next value of the account.",
            5: "peak remembers the highest value so far.",
            6: "How far below the peak we are now: 0 at a new high, negative otherwise.",
            7: "Keep the worst drawdown seen so far.",
          }}
        />
        <p>
          The worst point was 0.9 after a peak of 1.2: <B>−25%</B>. pandas does the running peak with{" "}
          <Code>.cummax()</Code>, the running maximum, just like <Code>.cumprod()</Code> is the running product.
        </p>
        <YourTurn>
          Finish <Code>max_drawdown(r)</Code>: divide <Code>growth</Code> by its running peak, subtract 1, and take
          the minimum.
        </YourTurn>
        <PythonCell
          id="l4-ex4"
          files={F}
          prelude={RETS}
          starter={`def max_drawdown(r):\n    growth = (1 + r).cumprod()\n    return ___\n\nfor t in ["SPY", "NVDA", "INTC"]:\n    print(t, round(max_drawdown(rets[t]) * 100, 1), "%")`}
          solution={`def max_drawdown(r):\n    growth = (1 + r).cumprod()\n    return (growth / growth.cummax() - 1).min()\n\nfor t in ["SPY", "NVDA", "INTC"]:\n    print(t, round(max_drawdown(rets[t]) * 100, 1), "%")`}
          check={`_g = (1 + rets["SPY"]).cumprod()\nassert abs(max_drawdown(rets["SPY"]) - (_g / _g.cummax() - 1).min()) < 1e-12, "(growth / growth.cummax() - 1).min()"\nassert max_drawdown(rets["SPY"]) < 0, "A drawdown is negative: below the peak."`}
          hint="return (growth / growth.cummax() - 1).min()"
        />
        <p>
          SPY <B>−33.8%</B> (bottom: March 23, 2020), Nvidia <B>−66.3%</B>, Intel <B>−70.8%</B>. To recover from −70%
          a stock has to more than <em>triple</em>.
        </p>
      </>
    ),
  },
  {
    title: "Challenge: a scorecard for any stock",
    gate: "l4-challenge",
    body: (
      <>
        <p>
          Your four functions are loaded. Put them together: a <Code>scorecard(r)</Code> that returns a dictionary,
          Python&apos;s way to store named values: <Code>{"{"}&quot;name&quot;: value, ...{"}"}</Code>.
        </p>
        <YourTurn>
          Fill in the four values. The code below turns your dictionaries into one table, one row per stock.
        </YourTurn>
        <PythonCell
          id="l4-challenge"
          files={F}
          prelude={FUNCS}
          starter={`def scorecard(r):\n    return {\n        "return": ___,\n        "volatility": ___,\n        "sharpe": ___,\n        "max_drawdown": ___,\n    }\n\ntable = pd.DataFrame({t: scorecard(rets[t]) for t in ["SPY", "AAPL", "KO", "NVDA", "INTC"]}).T\nprint(table.round(2))\nprint("best Sharpe:", table["sharpe"].idxmax())`}
          solution={`def scorecard(r):\n    return {\n        "return": ann_return(r),\n        "volatility": ann_vol(r),\n        "sharpe": sharpe(r),\n        "max_drawdown": max_drawdown(r),\n    }\n\ntable = pd.DataFrame({t: scorecard(rets[t]) for t in ["SPY", "AAPL", "KO", "NVDA", "INTC"]}).T\nprint(table.round(2))\nprint("best Sharpe:", table["sharpe"].idxmax())`}
          check={`_s = scorecard(rets["KO"])\nfor _k, _f in [("return", ann_return), ("volatility", ann_vol), ("sharpe", sharpe), ("max_drawdown", max_drawdown)]:\n    assert _k in _s, f"The dictionary needs the key \\"{_k}\\"."\n    assert abs(_s[_k] - _f(rets["KO"])) < 1e-12, f"\\"{_k}\\" should be {_f.__name__}(r)."`}
          hint={`Call the functions on r: "return": ann_return(r), "volatility": ann_vol(r), and so on.`}
        />
        <p>
          This table is the template for every strategy from here on. Next lesson, a strategy of your own gets a row
          in it.
        </p>
      </>
    ),
  },
  {
    title: "Wrap-up",
    body: (
      <>
        <p>
          You built the four numbers on every backtest report: <B>annual return</B>, <B>volatility</B>, the{" "}
          <B>Sharpe ratio</B> and <B>maximum drawdown</B>, and saw that risk clusters in bursts.
        </p>
        <Note title="Next:">your first strategy, a moving-average trend rule on SPY, scored with this scorecard.</Note>
        <Glossary
          items={[
            ["annual return", "The steady yearly rate that compounds to the same final value."],
            ["volatility", "Standard deviation of returns, scaled to a year with √252."],
            ["Sharpe ratio", "Average return ÷ volatility (minus the risk-free rate, which we set to 0)."],
            ["drawdown", "How far below its highest value so far an investment is."],
            ["vol clustering", "Calm and wild periods each tend to last: big moves follow big moves."],
            [".rolling(n)", "Recompute a statistic each day over the last n days."],
            [".cummax()", "Running maximum: the highest value so far."],
            ["dictionary", "Named values: {\"sharpe\": 0.88}."],
          ]}
        />
        <Sources>
          <li>
            Sharpe, W. F. (1966). Mutual Fund Performance. <em>Journal of Business</em>, 39(1, Part 2), 119–138.{" "}
            <A href="https://doi.org/10.1086/294846">doi:10.1086/294846</A>
          </li>
          <li>
            Sharpe, W. F. (1994). The Sharpe Ratio. <em>Journal of Portfolio Management</em>, 21(1), 49–58.{" "}
            <A href="https://doi.org/10.3905/jpm.1994.409501">doi:10.3905/jpm.1994.409501</A>
          </li>
          <li>
            Mandelbrot, B. (1963). The Variation of Certain Speculative Prices. <em>Journal of Business</em>, 36(4),
            394–419. <A href="https://doi.org/10.1086/294632">doi:10.1086/294632</A>
          </li>
          <li>
            Cont, R. (2001). Empirical properties of asset returns: stylized facts and statistical issues.{" "}
            <em>Quantitative Finance</em>, 1(2), 223–236.{" "}
            <A href="https://doi.org/10.1080/713665670">doi:10.1080/713665670</A>
          </li>
          {MCKINNEY}
          <li>{PRICE_DATA_NOTE}</li>
        </Sources>
      </>
    ),
  },
];

export default function RiskAndReward() {
  return <FocusLesson slug="risk-and-reward" steps={STEPS} />;
}

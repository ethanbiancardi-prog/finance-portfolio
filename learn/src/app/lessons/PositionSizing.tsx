import { FocusLesson, type FocusStep } from "@/components/learn/FocusLesson";
import { PythonCell } from "@/components/learn/PythonCell";
import { A, B, Code, Formula, Glossary, LOAD_PRICES, Note, PRICE_DATA_NOTE, Sources, YourTurn } from "./kit";

// Lesson 3.3. Data: public/data/learn/prices.csv, daily, 2016 – Nov 3 2026.
// Every number in the text was computed from that file with pandas 2.3.1 /
// numpy 2.2.5 in Pyodide 0.28.3 (Dec 17 2026). The 12% volatility target and
// 63-day / 21-day windows are round illustrative choices, not tuned, and the
// text says so.

const F = ["prices.csv"];
const FIVE = `${LOAD_PRICES}import numpy as np
rets = prices.pct_change().iloc[1:]
five = ["AAPL", "KO", "XOM", "JPM", "NVDA"]
cov = (rets[five].cov() * 252).values
vols = np.sqrt(np.diag(cov))
`;
const RC = `${FIVE}
def risk_contributions(w):
    return w * (cov @ w) / (w @ cov @ w)
`;
const SCORE = `
def scorecard(r):
    growth = (1 + r).cumprod()
    return {
        "return": growth.iloc[-1] ** (252 / len(r)) - 1,
        "volatility": r.std() * np.sqrt(252),
        "sharpe": r.mean() / r.std() * np.sqrt(252),
        "max_drawdown": (growth / growth.cummax() - 1).min(),
    }
`;

const STEPS: FocusStep[] = [
  {
    title: "Equal dollars isn't equal risk",
    gate: "l9-ex1",
    body: (
      <>
        <p>
          Put 20% of your money in each of Apple, Coca-Cola, Exxon, JPMorgan and Nvidia. Each holds a fifth of the{" "}
          <em>money</em>. But Nvidia swings almost three times as much as Coca-Cola, so on a typical day most of your
          portfolio&apos;s ups and downs come from Nvidia.
        </p>
        <p>
          The covariance matrix from lesson 3.2 measures this exactly. Each position&apos;s{" "}
          <B>risk contribution</B> is its share of the portfolio&apos;s variance:
        </p>
        <Formula>risk share of i = w<sub>i</sub> × (cov @ w)<sub>i</sub> / (w @ cov @ w)</Formula>
        <p>
          <Code>cov @ w</Code> gives one number per stock: how much that stock moves with the portfolio as a whole.
          The shares always add up to 100%.
        </p>
        <YourTurn>
          Finish <Code>risk_contributions(w)</Code> with numpy. <Code>*</Code> multiplies element by element;{" "}
          <Code>@</Code> is matrix multiplication.
        </YourTurn>
        <PythonCell
          id="l9-ex1"
          files={F}
          prelude={FIVE}
          starter={`def risk_contributions(w):\n    return ___\n\nequal = np.ones(5) / 5\nrc = risk_contributions(equal)\nfor name, money, risk in zip(five, equal, rc):\n    print(f"{name:5} money {money:.0%}   risk {risk:.1%}")\nprint("total risk share:", round(rc.sum(), 4))`}
          solution={`def risk_contributions(w):\n    return w * (cov @ w) / (w @ cov @ w)\n\nequal = np.ones(5) / 5\nrc = risk_contributions(equal)\nfor name, money, risk in zip(five, equal, rc):\n    print(f"{name:5} money {money:.0%}   risk {risk:.1%}")\nprint("total risk share:", round(rc.sum(), 4))`}
          check={`_w = np.array([0.1, 0.2, 0.3, 0.25, 0.15])\nassert np.allclose(risk_contributions(_w), _w * (cov @ _w) / (_w @ cov @ _w)), "w * (cov @ w) / (w @ cov @ w)"\nassert abs(risk_contributions(_w).sum() - 1) < 1e-9, "The risk shares should add up to 1."`}
          hint="return w * (cov @ w) / (w @ cov @ w)"
        />
        <p>
          Nvidia gets 20% of the money but carries <B>35.8%</B> of the risk. Coca-Cola carries only <B>8.8%</B>.
          &ldquo;Equal weight&rdquo; is really a big Nvidia bet with some other stocks attached.
        </p>
        <p className="text-[14px] text-zinc-400">
          (<Code>f&quot;...&quot;</Code> is an f-string: Python fills in the <Code>{"{...}"}</Code> parts.{" "}
          <Code>:.0%</Code> shows a number as a percentage.)
        </p>
      </>
    ),
  },
  {
    title: "Inverse-volatility weights",
    gate: "l9-ex2",
    body: (
      <>
        <p>
          The simplest fix: give each stock money in proportion to <B>1 / its volatility</B>. A stock twice as wild gets
          half the money. Then divide by the total so the weights add up to 1:
        </p>
        <Formula>w<sub>i</sub> = (1/σ<sub>i</sub>) / Σ(1/σ<sub>j</sub>)</Formula>
        <YourTurn>
          Set <Code>inv_vol</Code>. <Code>vols</Code> (each stock&apos;s annual volatility, as a numpy array) is
          loaded, and so is your <Code>risk_contributions</Code>.
        </YourTurn>
        <PythonCell
          id="l9-ex2"
          files={F}
          prelude={RC}
          starter={`inv_vol = ___\n\nrc = risk_contributions(inv_vol)\nfor name, vol, money, risk in zip(five, vols, inv_vol, rc):\n    print(f"{name:5} vol {vol:.0%}   money {money:.1%}   risk {risk:.1%}")\nprint("portfolio volatility:", round(np.sqrt(inv_vol @ cov @ inv_vol) * 100, 1), "%")`}
          solution={`inv_vol = (1 / vols) / (1 / vols).sum()\n\nrc = risk_contributions(inv_vol)\nfor name, vol, money, risk in zip(five, vols, inv_vol, rc):\n    print(f"{name:5} vol {vol:.0%}   money {money:.1%}   risk {risk:.1%}")\nprint("portfolio volatility:", round(np.sqrt(inv_vol @ cov @ inv_vol) * 100, 1), "%")`}
          check={`_w = (1 / vols) / (1 / vols).sum()\nassert np.allclose(inv_vol, _w), "inv_vol = (1 / vols) / (1 / vols).sum()"`}
          hint="inv_vol = (1 / vols) / (1 / vols).sum()"
        />
        <p>
          Now Coca-Cola gets the most money (<B>30%</B>) and Nvidia the least (<B>11%</B>), and every risk share lands
          between <B>18% and 22%</B>. Not perfectly equal, because inverse-volatility ignores correlations. Making the
          shares exactly equal (&ldquo;equal risk contribution&rdquo;, sometimes called risk parity) needs an
          optimizer (Maillard, Roncalli &amp; Teïletche, 2010), but inverse-volatility gets most of the way with one
          line.
        </p>
      </>
    ),
  },
  {
    title: "Does it help? A fair test",
    body: (
      <>
        <p>
          To backtest it honestly (lesson 2.3!), the weights can only use volatility measured <B>before</B> each
          trade: here, the last 63 trading days (about 3 months), rebalanced at each month-end and applied from the
          next day. Press <B>Run</B>:
        </p>
        <PythonCell
          id="l9-backtest"
          files={F}
          prelude={`${FIVE}${SCORE}`}
          starter={`R = rets[five]\nrecent_vol = R.rolling(63).std()                             # trailing 63-day volatility, each day\nw = (1 / recent_vol).div((1 / recent_vol).sum(axis=1), axis=0)\nw = w.resample("ME").last().reindex(R.index, method="ffill").shift(1)   # month-end weights, used from the next day\n\ninv_vol_ret = (R * w).sum(axis=1).loc["2016-05-01":]\nequal_ret = R.mean(axis=1).loc["2016-05-01":]\nprint(pd.DataFrame({"equal dollars": scorecard(equal_ret), "inverse volatility": scorecard(inv_vol_ret)}).T.round(3))`}
        />
        <p>
          The honest answer: inverse-volatility had <B>lower</B> volatility (18.5% vs 20.8%) but also a lower return
          (23.8% vs 30.4%) and a lower Sharpe ratio (1.25 vs 1.38), and its worst fall was no better (about −38% for both). Why? The riskiest stock, Nvidia, was also the
          decade&apos;s biggest winner, and inverse-volatility held less of it.
        </p>
        <Note title="The lesson:">
          sizing by risk is about <B>controlling</B> risk, so no single position can sink you. It isn&apos;t a way to
          earn more. In a decade when the wildest stock happened to win, it cost return. In one where the wildest stock
          collapsed (Intel fell 71% from its peak), it would have saved a lot.
        </Note>
      </>
    ),
  },
  {
    title: "Challenge: size the whole market by risk",
    gate: "l9-challenge",
    body: (
      <>
        <p>
          The same idea works over <B>time</B> for a single fund. Lesson 2.1 showed risk comes in bursts. So hold
          less SPY when it&apos;s been wild and more when it&apos;s been calm, aiming for a steady 12% volatility.
          This is <B>volatility targeting</B>. Moreira and Muir (2017) found that scaling exposure this way improved
          Sharpe ratios for many strategies.
        </p>
        <Formula>weight = 12% / recent volatility, capped at 100% (no borrowing), set the day before</Formula>
        <YourTurn>
          <Code>recent</Code> (SPY&apos;s trailing 21-day volatility, annualized) is loaded. Set <Code>weight</Code>:
          12% divided by <Code>recent</Code>, capped with <Code>.clip(upper=1.0)</Code>, then shifted a day.
        </YourTurn>
        <PythonCell
          id="l9-challenge"
          files={F}
          prelude={`${LOAD_PRICES}import numpy as np\nspy = prices["SPY"].pct_change().iloc[1:]\nrecent = spy.rolling(21).std() * np.sqrt(252)\n${SCORE}`}
          starter={`weight = ___\n\ntargeted = (weight * spy).loc["2016-03-01":]\nhold = spy.loc["2016-03-01":]\nprint("average weight in SPY:", round(weight.loc["2016-03-01":].mean() * 100), "%")\nprint(pd.DataFrame({"hold SPY": scorecard(hold), "12% vol target": scorecard(targeted)}).T.round(3))`}
          solution={`weight = (0.12 / recent).clip(upper=1.0).shift(1)\n\ntargeted = (weight * spy).loc["2016-03-01":]\nhold = spy.loc["2016-03-01":]\nprint("average weight in SPY:", round(weight.loc["2016-03-01":].mean() * 100), "%")\nprint(pd.DataFrame({"hold SPY": scorecard(hold), "12% vol target": scorecard(targeted)}).T.round(3))`}
          check={`_w = (0.12 / recent).clip(upper=1.0).shift(1)\nassert ((weight - _w).abs().max()) < 1e-12, "weight = (0.12 / recent).clip(upper=1.0).shift(1). Don't forget the shift!"`}
          hint="weight = (0.12 / recent).clip(upper=1.0).shift(1)"
        />
        <p>
          Return <B>12.1%</B> vs <B>15.4%</B> a year, but volatility <B>11.3%</B> vs <B>17.4%</B>, Sharpe{" "}
          <B>1.06</B> vs <B>0.91</B>, and a worst fall of <B>−15%</B> instead of <B>−34%</B>. Unlike the 200-day rule
          (lesson 2.2), it helped in <em>both</em> slumps: about −9% vs −13% in the COVID crash and −12% vs −18% in
          2022, because it reacts to volatility within weeks, not months.
        </p>
        <Note title="Lesson 2.3 check:">
          12%, 21 days and 63 days are round numbers picked once, not tuned. Try a 15% target or a 63-day window and
          see whether the conclusion holds. If it only works for one exact setting, be suspicious.
        </Note>
      </>
    ),
  },
  {
    title: "Wrap-up",
    body: (
      <>
        <p>
          You measured how much risk each position really carries, sized positions by inverse volatility, tested it
          without look-ahead, and scaled a whole fund to a volatility target. Most professional portfolios use some
          version of these ideas.
        </p>
        <Note title="Week 3 done.">
          Week 4 puts your stats class to work on two classic trading questions: do prices keep drifting after
          earnings news, and can you trade two stocks that move together?
        </Note>
        <Glossary
          items={[
            ["risk contribution", "A position's share of the portfolio's variance; all shares add to 100%."],
            ["inverse volatility", "Weights proportional to 1/volatility: calmer assets get more money."],
            ["risk parity", "Weights chosen so every position contributes equal risk."],
            ["vol targeting", "Scaling exposure up or down to keep volatility near a target."],
            [".clip(upper=x)", "Cap every value at x."],
            ["f-string", "f\"{x:.1%}\" puts x into text, formatted as a percentage."],
          ]}
        />
        <Sources>
          <li>
            Maillard, S., Roncalli, T. &amp; Teïletche, J. (2010). The Properties of Equally Weighted Risk Contribution
            Portfolios. <em>Journal of Portfolio Management</em>, 36(4), 60–70.{" "}
            <A href="https://doi.org/10.3905/jpm.2010.36.4.060">doi:10.3905/jpm.2010.36.4.060</A>
          </li>
          <li>
            Moreira, A. &amp; Muir, T. (2017). Volatility-Managed Portfolios. <em>Journal of Finance</em>, 72(4),
            1611–1644. <A href="https://doi.org/10.1111/jofi.12513">doi:10.1111/jofi.12513</A>
          </li>
          <li>
            Markowitz, H. (1952). Portfolio Selection. <em>Journal of Finance</em>, 7(1), 77–91.{" "}
            <A href="https://doi.org/10.1111/j.1540-6261.1952.tb01525.x">doi:10.1111/j.1540-6261.1952.tb01525.x</A>
          </li>
          <li>{PRICE_DATA_NOTE}</li>
        </Sources>
      </>
    ),
  },
];

export default function PositionSizing() {
  return <FocusLesson slug="position-sizing" steps={STEPS} />;
}

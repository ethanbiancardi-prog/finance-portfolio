import { FocusLesson, type FocusStep } from "@/components/learn/FocusLesson";
import { PythonCell } from "@/components/learn/PythonCell";
import { A, B, Code, Formula, Glossary, LOAD_PRICES, Note, PRICE_DATA_NOTE, Sources, YourTurn } from "./kit";

// Lesson 4.2. Data: public/data/learn/prices.csv. Every number in the text was
// computed from that file with pandas 2.3.1 / numpy 2.2.5 / statsmodels 0.14.4
// in Pyodide 0.28.3 (Dec 17 2026). Rolling design follows Gatev, Goetzmann &
// Rouwenhorst (2006) in spirit: 12-month formation, 6-month trading, enter at
// 2 standard deviations, exit when the gap closes. Simplified, and said so.

const F = ["prices.csv"];
const LOG = `${LOAD_PRICES}import numpy as np
logp = np.log(prices)
`;
const FIT = `${LOG}form = logp.loc[:"2020"]                      # formation period: 2016-2020
beta, alpha = np.polyfit(form["PEP"], form["KO"], 1)
`;
const TRADER = `${LOG}
def pair_trade(a, b, entry=2.0):
    """Every 6 months: fit the hedge ratio and the spread's mean and std on
    the past 252 trading days, then trade the next 126 days with
    next_position(). Positions are closed at the end of each 6 months.
    Returns the daily returns of $1 split between the two legs."""
    idx = logp.index
    pieces = []
    for s in range(252, len(idx) - 1, 126):
        past = logp.iloc[s - 252 : s]
        beta, alpha = np.polyfit(past[b], past[a], 1)
        sp = past[a] - beta * past[b] - alpha
        now = logp.iloc[s : s + 126]
        z = ((now[a] - beta * now[b] - alpha) - sp.mean()) / sp.std()
        pos, cur = [], 0
        for v in z.values:
            cur = next_position(cur, v, entry)
            pos.append(cur)
        pos = pd.Series(pos, index=z.index)
        pos.iloc[-1] = 0                                        # close at the end of the period
        r = prices[[a, b]].pct_change().loc[z.index]
        pieces.append(pos.shift(1).fillna(0) * (r[a] - beta * r[b]) / (1 + abs(beta)))
    return pd.concat(pieces)

def scorecard(r):
    growth = (1 + r).cumprod()
    return {
        "return": growth.iloc[-1] ** (252 / len(r)) - 1,
        "volatility": r.std() * np.sqrt(252),
        "sharpe": r.mean() / r.std() * np.sqrt(252),
        "max_drawdown": (growth / growth.cummax() - 1).min(),
    }
`;
const RULE = `
def next_position(current, z, entry=2.0):
    if current == 0:
        if z > entry:
            return -1
        if z < -entry:
            return 1
        return 0
    if current == 1 and z >= 0:
        return 0
    if current == -1 and z <= 0:
        return 0
    return current
`;

const STEPS: FocusStep[] = [
  {
    title: "Bet on the gap, not the direction",
    body: (
      <>
        <p>
          Every strategy so far needed the market, or a stock, to go the right way. <B>Pairs trading</B> doesn&apos;t.
          Take two stocks that usually move together, like Coca-Cola and Pepsi. When the gap between them gets
          unusually wide, <B>buy the one that fell behind and sell the one that ran ahead</B>, betting that the gap
          closes. If the whole market crashes, both legs fall and the losses roughly cancel.
        </p>
        <Note title="Selling something you don't own?">
          That&apos;s <B>short selling</B>: borrow shares, sell them now, buy them back later to return them. You
          profit if the price falls. It&apos;s how the &ldquo;sell&rdquo; leg of a pair works.
        </Note>
        <p>
          Gatev, Goetzmann and Rouwenhorst (2006) tested this on US stocks back to 1962 and found it profitable. Do and
          Faff (2010) then showed the profits had shrunk over time. You&apos;ll see why on 2016–2026 data. First, look
          at the pair. Press <B>Run</B>:
        </p>
        <PythonCell
          id="l11-hello"
          files={F}
          prelude={LOG}
          starter={`import matplotlib.pyplot as plt\n\n(prices[["KO", "PEP"]] / prices[["KO", "PEP"]].iloc[0]).plot(figsize=(8, 3.5))\nplt.title("Coca-Cola and Pepsi, growth of $1 since Jan 2016")`}
        />
        <p>
          They tracked each other closely for years, then pulled apart from about 2024. Keep an eye on that.
        </p>
      </>
    ),
  },
  {
    title: "Step 1: the hedge ratio, by regression",
    gate: "l11-ex1",
    body: (
      <>
        <p>
          How much Pepsi balances one unit of Coca-Cola? Your stats class has the tool: a <B>linear regression</B> of
          one on the other. We use <B>log prices</B> (<Code>np.log</Code>), so the relationship is about percentage
          moves, not price levels:
        </p>
        <Formula>log(KO) = α + β · log(PEP) + error</Formula>
        <p>
          The slope β is the <B>hedge ratio</B>. Fit it on 2016–2020 only (the formation period), so 2021–2026 stays
          untouched for testing (lesson 2.3).{" "}
          <Code>np.polyfit(x, y, 1)</Code> fits a straight line and returns <Code>[slope, intercept]</Code>.
        </p>
        <YourTurn>
          Set <Code>beta, alpha</Code> by regressing <Code>form[&quot;KO&quot;]</Code> (y) on{" "}
          <Code>form[&quot;PEP&quot;]</Code> (x).
        </YourTurn>
        <PythonCell
          id="l11-ex1"
          files={F}
          prelude={`${LOG}form = logp.loc[:"2020"]\n`}
          starter={`beta, alpha = ___\n\nprint("hedge ratio:", round(beta, 3))\nprint("so: long $1 of Coca-Cola is balanced by short about $", round(beta, 2), "of Pepsi")`}
          solution={`beta, alpha = np.polyfit(form["PEP"], form["KO"], 1)\n\nprint("hedge ratio:", round(beta, 3))\nprint("so: long $1 of Coca-Cola is balanced by short about $", round(beta, 2), "of Pepsi")`}
          check={`_b, _a = np.polyfit(form["PEP"], form["KO"], 1)\nassert abs(beta - _b) < 1e-9 and abs(alpha - _a) < 1e-9, "np.polyfit(form[\\"PEP\\"], form[\\"KO\\"], 1): x first, then y, then 1 for a straight line"`}
          hint={`beta, alpha = np.polyfit(form["PEP"], form["KO"], 1)`}
        />
        <p>
          About <B>0.75</B>: when Pepsi moved 1%, Coca-Cola tended to move about 0.75%.
        </p>
      </>
    ),
  },
  {
    title: "Step 2: the spread and its z-score",
    gate: "l11-ex2",
    body: (
      <>
        <p>
          The <B>spread</B> is the regression&apos;s error: what&apos;s left of Coca-Cola after taking out the Pepsi
          part. If the pair is stable, it wobbles around zero.
        </p>
        <Formula>spread = log(KO) − β·log(PEP) − α &nbsp;&nbsp;&nbsp; z = (spread − mean) / std</Formula>
        <p>
          The <B>z-score</B> from stats says how many standard deviations the gap is from normal. The mean and std come
          from 2016–2020 only.
        </p>
        <YourTurn>Set <Code>spread</Code> and <Code>z</Code>. <Code>beta</Code> and <Code>alpha</Code> are loaded.</YourTurn>
        <PythonCell
          id="l11-ex2"
          files={F}
          prelude={FIT}
          starter={`spread = ___\nmu = spread.loc[:"2020"].mean()\nsd = spread.loc[:"2020"].std()\nz = ___\n\nimport matplotlib.pyplot as plt\nz.plot(figsize=(8, 3.5))\nfor level in (-2, 0, 2):\n    plt.axhline(level, color="gray", linewidth=0.8)\nplt.axvline(pd.Timestamp("2021-01-01"), color="red", linestyle="--")\nplt.title("Coca-Cola / Pepsi spread, z-score (red line: end of the fitting period)")\nprint("z-score on the last day:", round(z.iloc[-1], 1))`}
          solution={`spread = logp["KO"] - beta * logp["PEP"] - alpha\nmu = spread.loc[:"2020"].mean()\nsd = spread.loc[:"2020"].std()\nz = (spread - mu) / sd\n\nimport matplotlib.pyplot as plt\nz.plot(figsize=(8, 3.5))\nfor level in (-2, 0, 2):\n    plt.axhline(level, color="gray", linewidth=0.8)\nplt.axvline(pd.Timestamp("2021-01-01"), color="red", linestyle="--")\nplt.title("Coca-Cola / Pepsi spread, z-score (red line: end of the fitting period)")\nprint("z-score on the last day:", round(z.iloc[-1], 1))`}
          check={`_s = logp["KO"] - beta * logp["PEP"] - alpha\nassert ((spread - _s).abs().max()) < 1e-12, "spread = logp[\\"KO\\"] - beta * logp[\\"PEP\\"] - alpha"\n_z = (_s - _s.loc[:"2020"].mean()) / _s.loc[:"2020"].std()\nassert ((z - _z).abs().max()) < 1e-9, "z = (spread - mu) / sd"`}
          hint={`spread = logp["KO"] - beta * logp["PEP"] - alpha, then z = (spread - mu) / sd`}
        />
        <p>
          Through 2023 the z-score stays within about ±3, as a stable pair should. Then, from 2024, it leaves and
          never comes back: by November 2026 it&apos;s about <B>+13</B>, thirteen standard deviations, because
          Coca-Cola did far better than Pepsi. A trader who sold Coca-Cola and bought Pepsi at +2 in 2024,
          &ldquo;waiting for the gap to close,&rdquo; would still be losing money two years later.
        </p>
        <Note title="The main risk of pairs trading:">
          the relationship itself can break. Companies change. A gap that &ldquo;always closed&rdquo; may not close
          this time.
        </Note>
      </>
    ),
  },
  {
    title: "Was it ever a real pair? Cointegration",
    body: (
      <>
        <p>
          Two prices that both trend upward will look related even if they aren&apos;t (that&apos;s a{" "}
          <B>spurious regression</B>). The proper test of &ldquo;the spread always returns to normal&rdquo; is{" "}
          <B>cointegration</B>, from Engle and Granger (1987); Granger shared the 2003 Nobel Prize in economics
          for it. Their test
          checks whether the regression&apos;s error looks like it keeps returning to its mean. Like any test, a small
          p-value is evidence for the pair. Press <B>Run</B> (it loads one more package, so give it a moment):
        </p>
        <PythonCell
          id="l11-coint"
          files={F}
          prelude={LOG}
          starter={`from statsmodels.tsa.stattools import coint\n\nform = logp.loc[:"2020"]\nfor a, b in [("KO", "PEP"), ("V", "MA"), ("XOM", "CVX"), ("HD", "LOW")]:\n    t, p, _ = coint(form[a], form[b])\n    print(f"{a}/{b}: p = {p:.3f}")`}
        />
        <p>
          Surprise: Coca-Cola/Pepsi had <B>p ≈ 0.17</B> even in 2016–2020. The evidence that they were a stable pair
          was weak from the start. Visa/Mastercard had <B>p ≈ 0.00</B>, strong evidence. Exxon/Chevron, two oil giants,
          weren&apos;t cointegrated at all (p ≈ 0.96). Looking similar isn&apos;t the same as being a pair.
        </p>
      </>
    ),
  },
  {
    title: "Challenge: the trading rule",
    gate: "l11-challenge",
    body: (
      <>
        <p>
          Professionals don&apos;t fit once and hope. Following Gatev et al., re-fit the pair every 6 months on the
          past year and trade the next 6 months only. The engine, <Code>pair_trade(a, b)</Code>, is loaded and does
          that. It needs one piece from you: the rule that turns each day&apos;s z-score into a position.
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <B>Not in a trade</B> (<Code>current == 0</Code>): if z &gt; entry, go <B>−1</B> (short the spread: sell
            A, buy B). If z &lt; −entry, go <B>+1</B> (buy A, sell B). Otherwise stay 0.
          </li>
          <li>
            <B>In +1</B>: get out (0) once z ≥ 0, the gap has closed.
          </li>
          <li>
            <B>In −1</B>: get out (0) once z ≤ 0.
          </li>
          <li>Otherwise keep the current position.</li>
        </ul>
        <YourTurn>Finish <Code>next_position</Code>. Three of the return lines are blanks.</YourTurn>
        <PythonCell
          id="l11-challenge"
          files={F}
          prelude={TRADER}
          starter={`def next_position(current, z, entry=2.0):\n    if current == 0:\n        if z > entry:\n            return ___\n        if z < -entry:\n            return ___\n        return 0\n    if current == 1 and z >= 0:\n        return ___\n    if current == -1 and z <= 0:\n        return 0\n    return current\n\nprint(pd.DataFrame({"Coca-Cola / Pepsi": scorecard(pair_trade("KO", "PEP")), "Visa / Mastercard": scorecard(pair_trade("V", "MA"))}).T.round(3))`}
          solution={`def next_position(current, z, entry=2.0):\n    if current == 0:\n        if z > entry:\n            return -1\n        if z < -entry:\n            return 1\n        return 0\n    if current == 1 and z >= 0:\n        return 0\n    if current == -1 and z <= 0:\n        return 0\n    return current\n\nprint(pd.DataFrame({"Coca-Cola / Pepsi": scorecard(pair_trade("KO", "PEP")), "Visa / Mastercard": scorecard(pair_trade("V", "MA"))}).T.round(3))`}
          check={`_cases = [((0, 2.5), -1), ((0, -2.5), 1), ((0, 1.0), 0), ((1, -0.5), 1), ((1, 0.1), 0), ((-1, 0.5), -1), ((-1, -0.1), 0)]\nfor (_c, _z), _want in _cases:\n    _got = next_position(_c, _z)\n    assert _got == _want, f"next_position({_c}, {_z}) should be {_want}, not {_got}."`}
          hint="z above +2: return -1. z below -2: return 1. In +1 once z >= 0: return 0."
        />
        <p>
          Coca-Cola/Pepsi <B>lost</B> about 2.7% a year. Visa/Mastercard <B>made</B> about 3.9% a year with a Sharpe
          ratio of 0.93 and a worst fall of only 5%: small but steady.
        </p>
      </>
    ),
  },
  {
    title: "Ten pairs, and the trap",
    body: (
      <>
        <p>
          Before you fall for Visa/Mastercard, run ten plausible pairs. Your <Code>next_position</Code> is loaded.
          Press <B>Run</B>:
        </p>
        <PythonCell
          id="l11-ten"
          files={F}
          prelude={`${TRADER}${RULE}`}
          starter={`pairs = [("KO", "PEP"), ("XOM", "CVX"), ("V", "MA"), ("HD", "LOW"), ("JPM", "BAC"),\n         ("GS", "MS"), ("MRK", "PFE"), ("UNP", "UPS"), ("COP", "XOM"), ("KO", "NVDA")]\ntable = pd.DataFrame({f"{a}/{b}": scorecard(pair_trade(a, b)) for a, b in pairs}).T\nprint(table.sort_values("sharpe", ascending=False).round(3))`}
        />
        <p>
          Three pairs lost money and most made a little. Only Visa/Mastercard looks impressive, and picking it{" "}
          <em>now</em>, after seeing this table, is exactly the overfitting from lesson 2.3. (KO/NVDA, a deliberately
          silly pair, is there as a control: it lost.) An honest conclusion: simple pairs trading on big US stocks
          earned little after 2016, in line with Do and Faff&apos;s finding that the profits have faded. And this is
          before trading costs and the fee for borrowing shares to sell short.
        </p>
      </>
    ),
  },
  {
    title: "Wrap-up: the month in one page",
    body: (
      <>
        <p>
          You built a pairs trade from a regression, a z-score and a rule you wrote, tested whether the pair was real
          with cointegration, and saw the main risk: relationships break.
        </p>
        <p>And that&apos;s the course. In four weeks you went from your first line of Python to:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>loading ten years of prices with pandas and charting them,</li>
          <li>scoring any strategy on return, volatility, Sharpe ratio and drawdown,</li>
          <li>backtesting without look-ahead, and catching overfitting and survivorship bias,</li>
          <li>ranking stocks by momentum and testing whether the edge is significant,</li>
          <li>using a covariance matrix to diversify and size positions by risk,</li>
          <li>running an event study on 1,106 earnings releases, and a pairs trade.</li>
        </ul>
        <Note title="The habit that matters most:">
          in almost every lesson, the honest answer was smaller than the exciting one. A 1.72 Sharpe was a missing
          shift. The best window came last out of sample. Momentum wasn&apos;t significant. Earnings drift was gone.
          Being the person who finds that out <em>before</em> the money is on the line is what a quant is for.
        </Note>
        <Glossary
          items={[
            ["pairs trading", "Buy the laggard and short the leader of two related stocks, betting the gap closes."],
            ["short selling", "Borrowing shares to sell now and buy back later; profits if the price falls."],
            ["hedge ratio", "How much of B balances one unit of A: the regression slope."],
            ["spread", "The part of A's price not explained by B: the regression error."],
            ["z-score", "How many standard deviations a value is from its mean."],
            ["cointegration", "Two prices whose spread keeps returning to its mean."],
            ["spurious regression", "Two trending series that look related but aren't."],
            ["np.polyfit(x, y, 1)", "Fit a straight line; returns [slope, intercept]."],
          ]}
        />
        <Sources>
          <li>
            Gatev, E., Goetzmann, W. N. &amp; Rouwenhorst, K. G. (2006). Pairs Trading: Performance of a Relative-Value
            Arbitrage Rule. <em>Review of Financial Studies</em>, 19(3), 797–827.{" "}
            <A href="https://doi.org/10.1093/rfs/hhj020">doi:10.1093/rfs/hhj020</A>
          </li>
          <li>
            Do, B. &amp; Faff, R. (2010). Does Simple Pairs Trading Still Work? <em>Financial Analysts Journal</em>,
            66(4), 83–95. <A href="https://doi.org/10.2469/faj.v66.n4.1">doi:10.2469/faj.v66.n4.1</A>
          </li>
          <li>
            Engle, R. F. &amp; Granger, C. W. J. (1987). Co-Integration and Error Correction: Representation,
            Estimation, and Testing. <em>Econometrica</em>, 55(2), 251–276.{" "}
            <A href="https://doi.org/10.2307/1913236">doi:10.2307/1913236</A>
          </li>
          <li>
            statsmodels documentation:{" "}
            <A href="https://www.statsmodels.org/stable/generated/statsmodels.tsa.stattools.coint.html">
              statsmodels.tsa.stattools.coint
            </A>
            .
          </li>
          <li>{PRICE_DATA_NOTE}</li>
        </Sources>
      </>
    ),
  },
];

export default function PairsTrading() {
  return <FocusLesson slug="pairs-trading" steps={STEPS} />;
}

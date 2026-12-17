import { FocusLesson, type FocusStep } from "@/components/learn/FocusLesson";
import { PythonCell } from "@/components/learn/PythonCell";
import { A, B, Code, Glossary, LOAD_PRICES, Note, PRICE_DATA_NOTE, Sources, YourTurn } from "./kit";

// Lesson 2.2. Data: public/data/learn/prices.csv (SPY column). Every number in
// the text was computed from that file with pandas 2.3.1 in Pyodide 0.28.3
// (Dec 17 2026). Trading cost of 0.05% per switch is an illustrative
// assumption, labelled as such in the text.

const F = ["prices.csv"];
const SPY = `${LOAD_PRICES}import numpy as np
spy = prices["SPY"]
ret = spy.pct_change()
`;
const SCORE = `
def ann_return(r):
    return (1 + r).prod() ** (252 / len(r)) - 1

def ann_vol(r):
    return r.std() * np.sqrt(252)

def sharpe(r):
    return r.mean() / r.std() * np.sqrt(252)

def max_drawdown(r):
    growth = (1 + r).cumprod()
    return (growth / growth.cummax() - 1).min()

def scorecard(r):
    return {"return": ann_return(r), "volatility": ann_vol(r), "sharpe": sharpe(r), "max_drawdown": max_drawdown(r)}
`;
const MA = `${SPY}ma = spy.rolling(200).mean()
`;
const POS = `${MA}position = (spy > ma).astype(float).shift(1)
start = ma.first_valid_index()
`;
const STRAT = `${POS}${SCORE}strat = (position * ret).loc[start:]
hold = ret.loc[start:]
`;

const STEPS: FocusStep[] = [
  {
    title: "The rule: ride the trend, sit out the slump",
    body: (
      <>
        <p>
          Your first strategy is one of the oldest in finance, and it&apos;s simple enough to say in one sentence:
        </p>
        <p className="rounded-[var(--radius-sm)] border border-border bg-panel px-4 py-3 text-foreground">
          At each day&apos;s close: if SPY is <B>above its 200-day average price</B>, own it tomorrow. If it&apos;s
          below, hold cash tomorrow.
        </p>
        <p>
          The 200-day average smooths out the noise, so being above it means &ldquo;the trend is up.&rdquo; The idea
          is to stay in during long rises and step aside during long falls. Brock, Lakonishok and LeBaron (1992) tested
          rules like this on 90 years of the Dow, and Faber (2007) made a monthly version popular with investors.
        </p>
        <PythonCell
          id="l5-hello"
          files={F}
          prelude={SPY}
          starter={`import matplotlib.pyplot as plt\n\nma = spy.rolling(200).mean()     # average of the last 200 closes, each day\n\nspy.loc["2021":"2023"].plot(figsize=(8, 3.5), label="SPY")\nma.loc["2021":"2023"].plot(label="200-day average")\nplt.legend()\nplt.title("SPY and its 200-day moving average")`}
        />
        <p>
          See early 2022: SPY drops through the average and stays under it most of the year. That&apos;s the kind of
          stretch the rule hopes to dodge.
        </p>
      </>
    ),
  },
  {
    title: "Step 1: the signal",
    gate: "l5-ex1",
    body: (
      <>
        <p>
          Comparing two Series with <Code>&gt;</Code> compares them day by day and gives <Code>True</Code> or{" "}
          <Code>False</Code> for each date. <Code>.astype(float)</Code> turns those into 1.0 and 0.0, which you can
          multiply with: 1 = invested, 0 = cash.
        </p>
        <YourTurn>
          Set <Code>signal</Code> to 1.0 on days SPY closed above its 200-day average and 0.0 otherwise.{" "}
          <Code>spy</Code> and <Code>ma</Code> are loaded.
        </YourTurn>
        <PythonCell
          id="l5-ex1"
          files={F}
          prelude={MA}
          starter={`signal = ___\n\nprint(signal.loc["2022-01-14":"2022-01-28"])\nprint("share of days above the average:", round(signal.mean(), 2))`}
          solution={`signal = (spy > ma).astype(float)\n\nprint(signal.loc["2022-01-14":"2022-01-28"])\nprint("share of days above the average:", round(signal.mean(), 2))`}
          check={`assert (signal == (spy > ma).astype(float)).all(), "signal = (spy > ma).astype(float)"`}
          hint="signal = (spy > ma).astype(float)"
        />
        <p>
          January 2022 flips back and forth as SPY hovers near the line. Each flip is a trade. Remember that for later.
        </p>
      </>
    ),
  },
  {
    title: "Step 2: don't trade on tomorrow's news",
    gate: "l5-ex2",
    body: (
      <>
        <p>
          This step is the one most beginners get wrong, and it&apos;s the difference between a real backtest and a
          fantasy. The signal uses <B>today&apos;s close</B>. You only know it once the market has closed, so the
          earliest you can act on it is <B>tomorrow</B>. Today&apos;s return already happened.
        </p>
        <p>
          <Code>.shift(1)</Code> moves every value one row later, so each day&apos;s <Code>position</Code> is{" "}
          <em>yesterday&apos;s</em> signal. Run this to see it line up:
        </p>
        <PythonCell
          id="l5-shift"
          files={F}
          prelude={MA}
          starter={`signal = (spy > ma).astype(float)\nposition = signal.shift(1)\n\nshow = pd.DataFrame({"close": spy, "ma200": ma, "signal": signal, "position": position, "ret": ret})\nprint(show.loc["2022-01-18":"2022-01-27"].round(4))`}
        />
        <p>
          Read a row as: &ldquo;on this day I held <Code>position</Code> (decided last night) and earned{" "}
          <Code>ret</Code>.&rdquo; So the strategy&apos;s return each day is just <Code>position × ret</Code>: the
          market&apos;s return when invested, 0 in cash.
        </p>
        <YourTurn>
          Set <Code>strat</Code> to the strategy&apos;s daily returns. <Code>position</Code> and <Code>ret</Code> are
          loaded; <Code>.loc[start:]</Code> starts on the first day the 200-day average exists.
        </YourTurn>
        <PythonCell
          id="l5-ex2"
          files={F}
          prelude={POS}
          starter={`strat = (___).loc[start:]\n\nprint("days:", len(strat), " invested:", round(position.loc[start:].mean() * 100), "% of them")`}
          solution={`strat = (position * ret).loc[start:]\n\nprint("days:", len(strat), " invested:", round(position.loc[start:].mean() * 100), "% of them")`}
          check={`_w = (position * ret).loc[start:]\nassert len(strat) == len(_w) and ((strat - _w).abs().fillna(0) < 1e-15).all(), "strat = (position * ret).loc[start:]. Use position (the shifted one), not signal."`}
          hint="strat = (position * ret).loc[start:]"
          errorHelp={{ "name 'signal' is not defined": "Use position, which is the signal shifted by a day." }}
        />
        <p>
          Invested about <B>84%</B> of the days since October 2016, in cash the rest.
        </p>
      </>
    ),
  },
  {
    title: "Step 3: score it against buy-and-hold",
    gate: "l5-ex3",
    body: (
      <>
        <p>
          Every strategy needs a <B>benchmark</B>: what you&apos;d have earned doing nothing clever. Here that&apos;s
          simply holding SPY the whole time. Your <Code>scorecard</Code> function from lesson 2.1 is loaded, along with{" "}
          <Code>strat</Code> and <Code>hold</Code> (SPY&apos;s returns over the same days).
        </p>
        <YourTurn>
          Build <Code>table</Code> with one row per strategy, then draw both growth lines.
        </YourTurn>
        <PythonCell
          id="l5-ex3"
          files={F}
          prelude={STRAT}
          starter={`table = pd.DataFrame({\n    "buy and hold": ___,\n    "200-day rule": ___,\n}).T\nprint(table.round(3))\n\nimport matplotlib.pyplot as plt\n(1 + hold).cumprod().plot(figsize=(8, 3.5), label="buy and hold SPY", logy=True)\n(1 + strat).cumprod().plot(label="200-day rule", logy=True)\nplt.legend()\nplt.title("Value of $1, Oct 2016 – Nov 2026")`}
          solution={`table = pd.DataFrame({\n    "buy and hold": scorecard(hold),\n    "200-day rule": scorecard(strat),\n}).T\nprint(table.round(3))\n\nimport matplotlib.pyplot as plt\n(1 + hold).cumprod().plot(figsize=(8, 3.5), label="buy and hold SPY", logy=True)\n(1 + strat).cumprod().plot(label="200-day rule", logy=True)\nplt.legend()\nplt.title("Value of $1, Oct 2016 – Nov 2026")`}
          check={`assert abs(table.loc["200-day rule", "sharpe"] - sharpe(strat)) < 1e-9, "The \\"200-day rule\\" row should be scorecard(strat)."\nassert abs(table.loc["buy and hold", "sharpe"] - sharpe(hold)) < 1e-9, "The \\"buy and hold\\" row should be scorecard(hold)."`}
          hint={`"buy and hold": scorecard(hold), "200-day rule": scorecard(strat)`}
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
              <tr className="border-t border-border/60">
                <td className="px-3 py-1.5 text-left">buy and hold</td>
                <td className="px-3 py-1.5">15.2%</td>
                <td className="px-3 py-1.5">17.7%</td>
                <td className="px-3 py-1.5">0.89</td>
                <td className="px-3 py-1.5">−33.8%</td>
              </tr>
              <tr className="border-t border-border/60 text-foreground">
                <td className="px-3 py-1.5 text-left">200-day rule</td>
                <td className="px-3 py-1.5">11.8%</td>
                <td className="px-3 py-1.5">11.9%</td>
                <td className="px-3 py-1.5">0.99</td>
                <td className="px-3 py-1.5">−19.8%</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          The honest result: the rule made <B>less money</B> (11.8% vs 15.2% a year) but with a much smoother ride:
          a third less volatility and a worst fall of −20% instead of −34%. Sharpe ratios are close. That trade-off,
          giving up some return to cut the deep losses, is what trend rules usually offer.
        </p>
      </>
    ),
  },
  {
    title: "When it helped, and when it hurt",
    body: (
      <>
        <p>Averages hide the story. Check two famous slumps:</p>
        <PythonCell
          id="l5-episodes"
          files={F}
          prelude={STRAT}
          starter={`def total(r):\n    return round(((1 + r).prod() - 1) * 100, 1)\n\nfor name, a, b in [("COVID crash", "2020-02-19", "2020-04-30"), ("2022 bear market", "2022-01-01", "2022-12-31")]:\n    print(f"{name}: hold {total(hold.loc[a:b])}%   rule {total(strat.loc[a:b])}%")`}
        />
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <B>2022</B>, a slow grind down: the rule lost about <B>−14.9%</B> vs <B>−18.2%</B>. This is where trend
            rules shine.
          </li>
          <li>
            <B>COVID, 2020</B>, a crash and a fast rebound: the rule did <B>worse</B>, about <B>−16.9%</B> vs{" "}
            <B>−13.2%</B>. It sold after much of the fall had already happened, then waited for the average to catch
            up and missed the start of the recovery.
          </li>
        </ul>
        <p>
          A 200-day average reacts slowly by design. It protects you from slow disasters, not sudden ones.
        </p>
      </>
    ),
  },
  {
    title: "Challenge: trading isn't free",
    gate: "l5-challenge",
    body: (
      <>
        <p>
          Every time the position flips, you sell or buy all of it, and that costs money: the gap between the buying
          and selling price (the <B>bid-ask spread</B>) and sometimes a commission. Assume <B>0.05%</B> of the trade per
          switch. That&apos;s an illustrative guess for a very liquid fund like SPY; costs for small stocks are far
          higher.
        </p>
        <p>
          A switch is a day when <Code>position</Code> changed: <Code>position.diff()</Code> is +1 on a buy, −1 on a
          sell and 0 otherwise. <Code>.abs()</Code> makes both 1.
        </p>
        <YourTurn>
          Set <Code>cost</Code> to 0.0005 on switch days and 0 otherwise, and <Code>net</Code> to the returns after
          costs.
        </YourTurn>
        <PythonCell
          id="l5-challenge"
          files={F}
          prelude={STRAT}
          starter={`cost = (___).loc[start:]\nnet = ___\n\nprint("switches:", int(position.loc[start:].diff().abs().sum()))\nprint(pd.DataFrame({"before costs": scorecard(strat), "after costs": scorecard(net)}).T.round(3))`}
          solution={`cost = (position.diff().abs() * 0.0005).loc[start:]\nnet = strat - cost\n\nprint("switches:", int(position.loc[start:].diff().abs().sum()))\nprint(pd.DataFrame({"before costs": scorecard(strat), "after costs": scorecard(net)}).T.round(3))`}
          check={`_c = (position.diff().abs() * 0.0005).loc[start:]\nassert ((cost - _c).abs().fillna(0) < 1e-15).all(), "cost = (position.diff().abs() * 0.0005).loc[start:]"\nassert ((net - (strat - _c)).abs().fillna(0) < 1e-15).all(), "net = strat - cost"`}
          hint="cost = (position.diff().abs() * 0.0005).loc[start:] and net = strat - cost"
        />
        <p>
          51 switches in ten years shave the return from about <B>11.75%</B> to <B>11.47%</B> a year. Small here,
          because the rule rarely trades and SPY is cheap to trade. A rule that trades daily on small stocks can lose
          its whole edge to costs. Always include them.
        </p>
      </>
    ),
  },
  {
    title: "Wrap-up",
    body: (
      <>
        <p>
          You built a complete backtest: a signal, a one-day delay so you never trade on information you didn&apos;t
          have, the strategy&apos;s returns, a benchmark, a scorecard and trading costs. Every backtest you&apos;ll
          ever read has these parts.
        </p>
        <Note title="An uncomfortable question:">
          why 200 days? Because it&apos;s traditional, or because it happened to work on this data? If you tried 30
          different windows and kept the best, how much would that result be worth? That&apos;s lesson 2.3.
        </Note>
        <Glossary
          items={[
            ["moving average", "The average of the last n closing prices, recomputed each day."],
            ["signal", "What the rule says to do, based on information up to today's close."],
            ["position", "What you actually hold: yesterday's signal, via .shift(1)."],
            ["benchmark", "The do-nothing alternative a strategy must beat (here, holding SPY)."],
            ["whipsaw", "Flipping in and out as the price hovers near the line, paying costs each time."],
            ["bid-ask spread", "The gap between the price buyers pay and sellers get."],
            [".shift(1)", "Moves every value one row later."],
            [".diff()", "Each value minus the one before it."],
          ]}
        />
        <Sources>
          <li>
            Brock, W., Lakonishok, J. &amp; LeBaron, B. (1992). Simple Technical Trading Rules and the Stochastic
            Properties of Stock Returns. <em>Journal of Finance</em>, 47(5), 1731–1764.{" "}
            <A href="https://doi.org/10.1111/j.1540-6261.1992.tb04681.x">doi:10.1111/j.1540-6261.1992.tb04681.x</A>
          </li>
          <li>
            Faber, M. T. (2007). A Quantitative Approach to Tactical Asset Allocation. <em>Journal of Wealth
            Management</em>, 9(4), 69–79. <A href="https://doi.org/10.3905/jwm.2007.674809">doi:10.3905/jwm.2007.674809</A>
          </li>
          <li>
            pandas documentation:{" "}
            <A href="https://pandas.pydata.org/docs/reference/api/pandas.Series.rolling.html">Series.rolling</A>,{" "}
            <A href="https://pandas.pydata.org/docs/reference/api/pandas.Series.shift.html">Series.shift</A>.
          </li>
          <li>{PRICE_DATA_NOTE}</li>
        </Sources>
      </>
    ),
  },
];

export default function MovingAverageBacktest() {
  return <FocusLesson slug="moving-average-backtest" steps={STEPS} />;
}

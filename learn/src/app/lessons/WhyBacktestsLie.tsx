import { FocusLesson, type FocusStep } from "@/components/learn/FocusLesson";
import { PythonCell } from "@/components/learn/PythonCell";
import { A, B, Code, Formula, Glossary, LOAD_PRICES, Note, PRICE_DATA_NOTE, Sources, YourTurn } from "./kit";

// Lesson 2.3. Data: public/data/learn/prices.csv. Every number in the text was
// computed from that file (and, for the random strategies, numpy's generator
// with seed 0) with pandas 2.3.1 / scipy 1.14.1 in Pyodide 0.28.3 (Dec 17 2026).
// Deflated Sharpe ratio: Bailey & López de Prado (2014), eqs. for SR0 and DSR,
// with non-annualized Sharpe ratios and non-excess kurtosis, as in the paper.

const F = ["prices.csv"];
const BASE = `${LOAD_PRICES}import numpy as np
spy = prices["SPY"]
ret = spy.pct_change()
ma = spy.rolling(200).mean()
signal = (spy > ma).astype(float)
start = ma.first_valid_index()

def sharpe(r):
    return r.mean() / r.std() * np.sqrt(252)

def ann_return(r):
    return (1 + r).prod() ** (252 / len(r)) - 1
`;
const WINDOWS = `${BASE}
def ma_rule(window):
    m = spy.rolling(window).mean()
    return ((spy > m).astype(float).shift(1) * ret).loc[start:]
`;
const RANDOM = `import numpy as np
import pandas as pd
rng = np.random.default_rng(0)
fake = pd.DataFrame(rng.normal(0, 0.01, size=(1260, 100)))   # 100 strategies x 5 years of days, true edge = 0
fake_sharpes = fake.mean() / fake.std() * np.sqrt(252)
`;
const DSR = `${RANDOM}from scipy.stats import norm, skew, kurtosis

def deflated_sharpe(trials, best):
    """Bailey & Lopez de Prado (2014). trials: one column of daily returns per
    strategy you tried. best: the column you picked. Returns a probability."""
    sr = trials.mean() / trials.std()                  # daily Sharpe of every trial
    x = trials[best]
    T, N, g = len(x), len(sr), 0.5772156649            # g: Euler-Mascheroni constant
    # Expected best Sharpe out of N tries if NONE has any edge:
    sr0 = np.sqrt(sr.var()) * ((1 - g) * norm.ppf(1 - 1 / N) + g * norm.ppf(1 - 1 / (N * np.e)))
    # How far your best beats that, allowing for skew and fat tails:
    z = (sr[best] - sr0) * np.sqrt(T - 1) / np.sqrt(1 - skew(x) * sr[best] + (kurtosis(x, fisher=False) - 1) / 4 * sr[best] ** 2)
    return norm.cdf(z)
`;

const STEPS: FocusStep[] = [
  {
    title: "Backtests are easy to fool, especially your own",
    body: (
      <>
        <p>
          A backtest is a story about the past told by someone who already knows how it ended. That someone is you,
          and it&apos;s very easy to cheat without meaning to. This lesson covers the three most common ways, each
          measured on your own 200-day rule:
        </p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            <B>Look-ahead bias</B>: using information you wouldn&apos;t have had yet.
          </li>
          <li>
            <B>Overfitting</B>: trying many versions and keeping the luckiest.
          </li>
          <li>
            <B>Survivorship bias</B>: testing only on the companies that are still around today.
          </li>
        </ol>
        <p>
          Researchers take this seriously. Harvey, Liu and Zhu (2016) counted more than 300 published &ldquo;factors&rdquo;
          that supposedly predict returns and argued that many are likely false discoveries.
        </p>
      </>
    ),
  },
  {
    title: "1. Look-ahead bias: forget one .shift(1)",
    gate: "l6-ex1",
    body: (
      <>
        <p>
          In lesson 2.2 you used <Code>position = signal.shift(1)</Code>, because today&apos;s close isn&apos;t known
          until the day is over. What if you forget?
        </p>
        <YourTurn>
          Set <Code>cheat</Code> to the strategy&apos;s returns using <Code>signal</Code> (no shift) and{" "}
          <Code>honest</Code> using <Code>signal.shift(1)</Code>. Both start at <Code>start</Code>.
        </YourTurn>
        <PythonCell
          id="l6-ex1"
          files={F}
          prelude={BASE}
          starter={`cheat = (___ * ret).loc[start:]\nhonest = (___ * ret).loc[start:]\n\nfor name, r in [("cheat", cheat), ("honest", honest)]:\n    print(name, " return:", round(ann_return(r) * 100, 1), "%   Sharpe:", round(sharpe(r), 2))`}
          solution={`cheat = (signal * ret).loc[start:]\nhonest = (signal.shift(1) * ret).loc[start:]\n\nfor name, r in [("cheat", cheat), ("honest", honest)]:\n    print(name, " return:", round(ann_return(r) * 100, 1), "%   Sharpe:", round(sharpe(r), 2))`}
          check={`assert abs(sharpe(cheat) - sharpe((signal * ret).loc[start:])) < 1e-9, "cheat uses signal with no shift: (signal * ret).loc[start:]"\nassert abs(sharpe(honest) - sharpe((signal.shift(1) * ret).loc[start:])) < 1e-9, "honest uses signal.shift(1)"`}
          hint="cheat = (signal * ret).loc[start:] and honest = (signal.shift(1) * ret).loc[start:]"
        />
        <p>
          One missing <Code>.shift(1)</Code> turns <B>11.8%</B> a year into <B>21.8%</B> and a Sharpe of 0.99 into{" "}
          <B>1.72</B>. Why? On a big down day, SPY often closes below its average, so the cheat version is
          &ldquo;already in cash&rdquo; for the very drop that caused the sell signal. It&apos;s using the answer to
          take the test.
        </p>
        <Note title="Red flag:">
          a simple strategy with a Sharpe ratio far above 1 deserves a hunt for a missing shift before anything else.
        </Note>
      </>
    ),
  },
  {
    title: "2. Overfitting: try 30 windows, keep the best",
    gate: "l6-ex2",
    body: (
      <>
        <p>
          Why 200 days? Let&apos;s do what many people do: try every window from 10 to 300 days and keep the winner. To
          check honestly, split the data in two. Choose using <B>2016–2021</B> only (the <B>in-sample</B> period), then
          see how the winner does on <B>2022–2026</B>, data it never saw (<B>out-of-sample</B>).
        </p>
        <p>
          <Code>ma_rule(window)</Code> is loaded: it returns the daily returns of the rule for any window, with the
          shift done right.
        </p>
        <YourTurn>
          Fill in the loop: for each window, store the in-sample Sharpe (<Code>r.loc[:&quot;2021&quot;]</Code>) and the
          out-of-sample Sharpe (<Code>r.loc[&quot;2022&quot;:]</Code>).
        </YourTurn>
        <PythonCell
          id="l6-ex2"
          files={F}
          prelude={WINDOWS}
          starter={`rows = []\nfor window in range(10, 301, 10):\n    r = ma_rule(window)\n    rows.append({"window": window, "in_sample": ___, "out_of_sample": ___})\n\nresults = pd.DataFrame(rows).set_index("window")\nprint(results.sort_values("in_sample", ascending=False).head(5).round(2))\nbest = results["in_sample"].idxmax()\nprint("\\nbest window in-sample:", best)\nprint("its out-of-sample rank:", int(results["out_of_sample"].rank(ascending=False)[best]), "of", len(results))\nprint("holding SPY out-of-sample:", round(sharpe(ret.loc["2022":]), 2))`}
          solution={`rows = []\nfor window in range(10, 301, 10):\n    r = ma_rule(window)\n    rows.append({"window": window, "in_sample": sharpe(r.loc[:"2021"]), "out_of_sample": sharpe(r.loc["2022":])})\n\nresults = pd.DataFrame(rows).set_index("window")\nprint(results.sort_values("in_sample", ascending=False).head(5).round(2))\nbest = results["in_sample"].idxmax()\nprint("\\nbest window in-sample:", best)\nprint("its out-of-sample rank:", int(results["out_of_sample"].rank(ascending=False)[best]), "of", len(results))\nprint("holding SPY out-of-sample:", round(sharpe(ret.loc["2022":]), 2))`}
          check={`assert len(results) == 30, "There should be 30 windows: 10, 20, ..., 300."\nassert abs(results.loc[20, "in_sample"] - sharpe(ma_rule(20).loc[:"2021"])) < 1e-9, "in_sample: sharpe(r.loc[:\\"2021\\"])"\nassert abs(results.loc[20, "out_of_sample"] - sharpe(ma_rule(20).loc["2022":])) < 1e-9, "out_of_sample: sharpe(r.loc[\\"2022\\":])"`}
          hint={`"in_sample": sharpe(r.loc[:"2021"]), "out_of_sample": sharpe(r.loc["2022":])`}
        />
        <p>
          The in-sample champion, a <B>20-day</B> window with a Sharpe of <B>1.52</B>, came <B>last of 30</B> out of
          sample: <B>0.40</B>, well below just holding SPY (0.72). The winner wasn&apos;t the best rule. It was the
          rule best fitted to 2016–2021&apos;s particular wiggles. That&apos;s <B>overfitting</B>.
        </p>
      </>
    ),
  },
  {
    title: "3. Pure luck looks like skill",
    body: (
      <>
        <p>
          Here&apos;s the problem in its purest form. Below, the computer makes up <B>100 strategies</B> whose daily
          returns are random noise with an average of exactly zero: <em>no</em> skill at all. Five years each. Then
          it picks the best one.
        </p>
        <PythonCell
          id="l6-random"
          prelude={RANDOM}
          starter={`from scipy.stats import ttest_1samp\n\nbest = fake_sharpes.idxmax()\nprint("best of 100 no-skill strategies: Sharpe", round(fake_sharpes[best], 2))\nprint("how many 'look good' (Sharpe > 0.5):", (fake_sharpes > 0.5).sum())\ntest = ttest_1samp(fake[best], 0)     # H0: the true average return is 0\nprint("t-test: t =", round(test.statistic, 2), "  p =", round(test.pvalue, 3))`}
        />
        <p>
          The best fake strategy has a Sharpe of about <B>1.0</B>, better than SPY, Apple or Coca-Cola in lesson 2.1. A t-test,
          straight from your stats class, says <B>p ≈ 0.025</B>: &ldquo;significant.&rdquo; But we <em>know</em> it
          has no edge.
        </p>
        <Note title="Your stats class saw this coming:">
          at a 5% significance level, about 5 in 100 tests of a true null hypothesis come out &ldquo;significant&rdquo;
          by chance. Run 100 and keep the best, and you&apos;ll always find one. This is the{" "}
          <B>multiple comparisons</B> problem. The p-value of the winner means nothing unless you account for how
          many you tried.
        </Note>
      </>
    ),
  },
  {
    title: "The deflated Sharpe ratio",
    gate: "l6-ex3",
    body: (
      <>
        <p>
          Bailey and López de Prado (2014) built a fix. Instead of asking &ldquo;is my Sharpe ratio above 0?&rdquo;, it
          asks: <B>is it above the best Sharpe I&apos;d expect from N tries with no skill at all?</B>
        </p>
        <Formula>DSR = probability that the true Sharpe beats the &ldquo;best of N lucky tries&rdquo; benchmark</Formula>
        <p>
          It also adjusts for <B>skewness</B> and <B>fat tails</B>, two shapes you met in stats. Daily returns have
          both, and both make a Sharpe ratio less reliable. The function <Code>deflated_sharpe(trials, best)</Code> is
          loaded; the formula is in its code, with comments, if you&apos;re curious. Above about 0.95 is the usual bar.
        </p>
        <YourTurn>
          Set <Code>dsr</Code> to the deflated Sharpe ratio of the best fake strategy. Pass all 100 trials (
          <Code>fake</Code>) and the column you picked (<Code>best</Code>).
        </YourTurn>
        <PythonCell
          id="l6-ex3"
          prelude={DSR}
          starter={`best = fake_sharpes.idxmax()\ndsr = ___\n\nprint("Sharpe of the best:", round(fake_sharpes[best], 2))\nprint("deflated Sharpe ratio:", round(dsr, 2))`}
          solution={`best = fake_sharpes.idxmax()\ndsr = deflated_sharpe(fake, best)\n\nprint("Sharpe of the best:", round(fake_sharpes[best], 2))\nprint("deflated Sharpe ratio:", round(dsr, 2))`}
          check={`assert abs(dsr - deflated_sharpe(fake, fake_sharpes.idxmax())) < 1e-12, "dsr = deflated_sharpe(fake, best)"`}
          hint="dsr = deflated_sharpe(fake, best)"
        />
        <p>
          About <B>0.49</B>: a coin flip. The test correctly says this &ldquo;great&rdquo; strategy is indistinguishable
          from luck, where the plain t-test was fooled.
        </p>
        <Note title="An honest limit:">
          run the same test on your 30 moving-average windows and it passes, because those 30 rules are so alike that
          trying them is closer to one try than thirty. Yet the winner still failed out of sample: 2022–2026 was a
          different market. No formula replaces testing on data you didn&apos;t touch while choosing.
        </Note>
      </>
    ),
  },
  {
    title: "Challenge: survivorship bias",
    gate: "l6-challenge",
    body: (
      <>
        <p>
          The 52 stocks in <Code>prices.csv</Code> were chosen in <B>2026</B>, from today&apos;s biggest companies. A
          company that shrank or went bankrupt since 2016 can&apos;t be in the list. So any strategy that picks from
          these stocks is quietly picking from the winners. Elton, Gruber and Blake (1996) showed the same effect in
          mutual fund data, where funds that closed disappear from the records.
        </p>
        <YourTurn>
          Set <Code>survivors</Code> to the daily return of an equal-weighted portfolio of all 52 stocks: the average
          across the columns of <Code>rets</Code>, row by row (<Code>.mean(axis=1)</Code>), without SPY.
        </YourTurn>
        <PythonCell
          id="l6-challenge"
          files={F}
          prelude={`${BASE}rets = prices.pct_change().iloc[1:]\n`}
          starter={`stocks = rets.drop(columns="SPY")\nsurvivors = ___\n\nprint("today's 52 big stocks, equal weight:", round(ann_return(survivors) * 100, 1), "% a year")\nprint("SPY (the real index, losers included):", round(ann_return(rets["SPY"]) * 100, 1), "% a year")`}
          solution={`stocks = rets.drop(columns="SPY")\nsurvivors = stocks.mean(axis=1)\n\nprint("today's 52 big stocks, equal weight:", round(ann_return(survivors) * 100, 1), "% a year")\nprint("SPY (the real index, losers included):", round(ann_return(rets["SPY"]) * 100, 1), "% a year")`}
          check={`assert len(survivors) == len(rets) and abs(survivors.iloc[100] - rets.drop(columns="SPY").iloc[100].mean()) < 1e-12, "survivors = stocks.mean(axis=1): the average across stocks for each day"`}
          hint="survivors = stocks.mean(axis=1)"
        />
        <p>
          <B>19.4%</B> vs <B>14.7%</B> a year, with no strategy at all, just from knowing in advance which companies
          would still be big in 2026. Keep this in mind next week: the momentum test uses these same 52 stocks, so its
          results will flatter the strategy. A professional backtest uses the index members <em>as they were</em> on
          each date.
        </p>
      </>
    ),
  },
  {
    title: "Wrap-up",
    body: (
      <>
        <p>Three questions to ask of every backtest, yours first:</p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Could it have known this on that day? (look-ahead)</li>
          <li>How many versions were tried before this one? Was it tested on data it never saw? (overfitting)</li>
          <li>Where did the list of stocks come from? (survivorship)</li>
        </ol>
        <Note title="Week 2 done.">
          Next week: ranking many stocks at once with momentum, and just enough matrix math to size positions by risk.
        </Note>
        <Glossary
          items={[
            ["look-ahead bias", "A backtest using information that wasn't available yet."],
            ["overfitting", "Tuning a rule to past noise, so it fails on new data."],
            ["in-sample", "The data used to build or choose the rule."],
            ["out-of-sample", "Data kept aside and only used once, to test."],
            ["multiple comparisons", "Run enough tests and some pass by luck."],
            ["deflated Sharpe", "The chance a Sharpe ratio beats the best expected from N no-skill tries."],
            ["survivorship bias", "Testing only on what survived, which flatters every result."],
            ["equal weight", "The same amount of money in every stock."],
          ]}
        />
        <Sources>
          <li>
            Bailey, D. H. &amp; López de Prado, M. (2014). The Deflated Sharpe Ratio: Correcting for Selection Bias,
            Backtest Overfitting, and Non-Normality. <em>Journal of Portfolio Management</em>, 40(5), 94–107.{" "}
            <A href="https://doi.org/10.3905/jpm.2014.40.5.094">doi:10.3905/jpm.2014.40.5.094</A>
          </li>
          <li>
            Bailey, D. H., Borwein, J. M., López de Prado, M. &amp; Zhu, Q. J. (2014). Pseudo-Mathematics and
            Financial Charlatanism: The Effects of Backtest Overfitting on Out-of-Sample Performance.{" "}
            <em>Notices of the American Mathematical Society</em>, 61(5), 458–471.{" "}
            <A href="https://doi.org/10.1090/noti1105">doi:10.1090/noti1105</A>
          </li>
          <li>
            Harvey, C. R., Liu, Y. &amp; Zhu, H. (2016). …and the Cross-Section of Expected Returns.{" "}
            <em>Review of Financial Studies</em>, 29(1), 5–68.{" "}
            <A href="https://doi.org/10.1093/rfs/hhv059">doi:10.1093/rfs/hhv059</A>
          </li>
          <li>
            Elton, E. J., Gruber, M. J. &amp; Blake, C. R. (1996). Survivor Bias and Mutual Fund Performance.{" "}
            <em>Review of Financial Studies</em>, 9(4), 1097–1120.{" "}
            <A href="https://doi.org/10.1093/rfs/9.4.1097">doi:10.1093/rfs/9.4.1097</A>
          </li>
          <li>{PRICE_DATA_NOTE}</li>
        </Sources>
      </>
    ),
  },
];

export default function WhyBacktestsLie() {
  return <FocusLesson slug="why-backtests-lie" steps={STEPS} />;
}

import { FocusLesson, type FocusStep } from "@/components/learn/FocusLesson";
import { PythonCell } from "@/components/learn/PythonCell";
import { A, B, Code, Formula, Glossary, LOAD_PRICES, Note, PRICE_DATA_NOTE, Sources, YourTurn } from "./kit";

// Lesson 4.1. Data: public/data/learn/prices.csv and earnings.csv (built by
// scripts/learn/build-earnings.ts from SEC EDGAR 8-K item 2.02 acceptance
// times, Jul 2021 – Nov 2026). Every number in the text was computed from
// those files with pandas 2.3.1 / scipy 1.14.1 in Pyodide 0.28.3 (Dec 17 2026).

const F = ["prices.csv", "earnings.csv"];
const BASE = `${LOAD_PRICES}import numpy as np
rets = prices.pct_change().iloc[1:]
events = pd.read_csv("earnings.csv", parse_dates=["reaction_day"])
`;
const AR = `${BASE}ar = rets.drop(columns="SPY").sub(rets["SPY"], axis=0)
days = ar.index
`;
const TABLE = `${AR}rows = []
for _, e in events.iterrows():
    i = days.get_loc(e["reaction_day"])
    if i + 60 >= len(days):
        continue
    a = ar[e["ticker"]]
    rows.append({"ticker": e["ticker"], "day": e["reaction_day"], "day0": a.iloc[i], "drift": a.iloc[i + 1 : i + 61].sum()})
table = pd.DataFrame(rows)
good = table[table["day0"] > 0.01]
bad = table[table["day0"] < -0.01]
`;

const STEPS: FocusStep[] = [
  {
    title: "Does the market finish reacting on day one?",
    body: (
      <>
        <p>
          Every quarter, companies report their earnings. Big surprises move the stock a lot on the first trading day.
          The question this lesson tests: <B>is that first move the whole story</B>, or does the price keep drifting
          the same way for weeks afterwards?
        </p>
        <p>
          It matters because a drift would be predictable, and predictable means tradable. Ball and Brown (1968) first
          noticed prices kept moving after earnings news, and Bernard and Thomas (1989) documented this{" "}
          <B>post-earnings-announcement drift</B> (PEAD) in detail. It became one of the most famous puzzles in
          finance.
        </p>
        <p>
          The tool is the <B>event study</B>, introduced by Fama, Fisher, Jensen and Roll (1969): line up many events
          on &ldquo;day 0,&rdquo; measure each stock&apos;s return <em>beyond</em> what the market did, and average.
        </p>
      </>
    ),
  },
  {
    title: "The data: 1,153 earnings releases",
    body: (
      <>
        <p>
          <Code>earnings.csv</Code> lists every earnings release filed with the SEC (form 8-K, item 2.02) by the 52
          stocks since July 2021, with the minute the SEC accepted it. The same data runs this site&apos;s News Speed
          page.
        </p>
        <p>
          <Code>reaction_day</Code> is the first trading day the news could move the price: the same day if it was
          filed before the market opened, the next trading day if it came after the 4pm close. (The 4 releases filed
          during trading hours were left out, so day 0 is entirely after the news.)
        </p>
        <PythonCell
          id="l10-hello"
          files={F}
          prelude={BASE}
          starter={`print(len(events), "earnings releases")\nprint(events.head())\nprint()\nprint(events[events["ticker"] == "META"].tail(4))`}
        />
        <p>
          Most big companies report after the close (around 4:05pm) or before the open (around 7am), so their stock
          reacts at the next open.
        </p>
      </>
    ),
  },
  {
    title: "Abnormal returns: beyond what the market did",
    gate: "l10-ex1",
    body: (
      <>
        <p>
          If Apple rose 2% on a day the whole market rose 2%, that wasn&apos;t Apple news. An event study looks at the{" "}
          <B>abnormal return</B>, the stock&apos;s return minus the market&apos;s:
        </p>
        <Formula>abnormal return = stock return − SPY return</Formula>
        <p>
          (Research papers often use a regression-based &ldquo;expected return&rdquo; instead of plain SPY. Subtracting
          the market is the simplest version and fine for big stocks.)
        </p>
        <YourTurn>
          Set <Code>ar</Code> to every stock&apos;s abnormal return. <Code>.sub(spy, axis=0)</Code> subtracts SPY&apos;s
          return from every column, day by day.
        </YourTurn>
        <PythonCell
          id="l10-ex1"
          files={F}
          prelude={BASE}
          starter={`stocks = rets.drop(columns="SPY")\nar = ___\n\nprint(ar[["AAPL", "META"]].loc["2022-02-01":"2022-02-07"].round(4))`}
          solution={`stocks = rets.drop(columns="SPY")\nar = stocks.sub(rets["SPY"], axis=0)\n\nprint(ar[["AAPL", "META"]].loc["2022-02-01":"2022-02-07"].round(4))`}
          check={`assert abs(ar["META"].loc["2022-02-03"] - (rets["META"].loc["2022-02-03"] - rets["SPY"].loc["2022-02-03"])) < 1e-12, "ar = stocks.sub(rets[\\"SPY\\"], axis=0)"\nassert "SPY" not in ar.columns, "Use stocks (SPY already removed)."`}
          hint={`ar = stocks.sub(rets["SPY"], axis=0)`}
        />
        <p>
          See <B>Feb 3, 2022</B>, the day after Meta&apos;s quarterly report: its stock fell 26.4% while SPY fell
          2.4%, an abnormal return of <B>−24.0%</B>.
        </p>
      </>
    ),
  },
  {
    title: "One event, by hand",
    gate: "l10-ex2",
    body: (
      <>
        <p>
          Did Meta keep falling after that? Measure the <B>drift</B>: the sum of its abnormal returns over the next 60
          trading days (about three months), days +1 to +60.
        </p>
        <p>
          <Code>days.get_loc(date)</Code> gives the row position of a date. Then <Code>.iloc[i]</Code> is day 0, and{" "}
          <Code>.iloc[i + 1 : i + 61]</Code> is days +1 to +60 (the end of a slice is left out, like{" "}
          <Code>range</Code>).
        </p>
        <YourTurn>
          Set <Code>day0</Code> and <Code>drift</Code> for Meta&apos;s Feb 3, 2022 event.
        </YourTurn>
        <PythonCell
          id="l10-ex2"
          files={F}
          prelude={AR}
          starter={`meta = ar["META"]\ni = days.get_loc(pd.Timestamp("2022-02-03"))\n\nday0 = ___\ndrift = ___\n\nprint("day 0:", round(day0 * 100, 1), "%")\nprint("next 60 days:", round(drift * 100, 1), "%")`}
          solution={`meta = ar["META"]\ni = days.get_loc(pd.Timestamp("2022-02-03"))\n\nday0 = meta.iloc[i]\ndrift = meta.iloc[i + 1 : i + 61].sum()\n\nprint("day 0:", round(day0 * 100, 1), "%")\nprint("next 60 days:", round(drift * 100, 1), "%")`}
          check={`assert abs(day0 - meta.iloc[i]) < 1e-12, "day0 = meta.iloc[i]"\nassert abs(drift - meta.iloc[i + 1 : i + 61].sum()) < 1e-12, "drift = meta.iloc[i + 1 : i + 61].sum(), days +1 to +60"`}
          hint="day0 = meta.iloc[i] and drift = meta.iloc[i + 1 : i + 61].sum()"
        />
        <p>
          <B>−24.0%</B> on day 0, then only <B>−1.2%</B> more over the next three months. Nearly all of the reaction
          happened on day one. One event proves nothing, though. Next: all of them.
        </p>
      </>
    ),
  },
  {
    title: "Every event at once",
    gate: "l10-ex3",
    body: (
      <>
        <p>
          The same two numbers for each of the 1,153 releases, in a loop. <Code>events.iterrows()</Code> hands you one
          row at a time. Events too recent to have 60 days afterwards are skipped.
        </p>
        <YourTurn>Fill in the <Code>drift</Code> line, the same way you did for Meta.</YourTurn>
        <PythonCell
          id="l10-ex3"
          files={F}
          prelude={AR}
          starter={`rows = []\nfor _, e in events.iterrows():\n    i = days.get_loc(e["reaction_day"])\n    if i + 60 >= len(days):\n        continue                       # not enough days after it yet\n    a = ar[e["ticker"]]\n    day0 = a.iloc[i]\n    drift = ___\n    rows.append({"ticker": e["ticker"], "day": e["reaction_day"], "day0": day0, "drift": drift})\n\ntable = pd.DataFrame(rows)\nprint(len(table), "events with 60 days of data")\nprint(table.sort_values("day0").head(3).round(3))     # the three biggest drops\nprint(table.sort_values("day0").tail(3).round(3))     # the three biggest jumps`}
          solution={`rows = []\nfor _, e in events.iterrows():\n    i = days.get_loc(e["reaction_day"])\n    if i + 60 >= len(days):\n        continue                       # not enough days after it yet\n    a = ar[e["ticker"]]\n    day0 = a.iloc[i]\n    drift = a.iloc[i + 1 : i + 61].sum()\n    rows.append({"ticker": e["ticker"], "day": e["reaction_day"], "day0": day0, "drift": drift})\n\ntable = pd.DataFrame(rows)\nprint(len(table), "events with 60 days of data")\nprint(table.sort_values("day0").head(3).round(3))     # the three biggest drops\nprint(table.sort_values("day0").tail(3).round(3))     # the three biggest jumps`}
          check={`assert len(table) == 1106, f"Expected 1106 events, got {len(table)}. Leave the 'continue' lines as they are."\n_r = table[(table.ticker == "META") & (table.day == "2022-02-03")].iloc[0]\nassert abs(_r["drift"] - ar["META"].iloc[days.get_loc(pd.Timestamp("2022-02-03")) + 1 : days.get_loc(pd.Timestamp("2022-02-03")) + 61].sum()) < 1e-12, "drift = a.iloc[i + 1 : i + 61].sum()"`}
          hint="drift = a.iloc[i + 1 : i + 61].sum()"
        />
        <p>
          Look at Oracle in September 2025: <B>+35.7%</B> on day 0, then <B>−44.6%</B> over the next 60 days. Big
          reactions can also <em>reverse</em>.
        </p>
      </>
    ),
  },
  {
    title: "Good news vs bad news, on average",
    body: (
      <>
        <p>
          Without analysts&apos; forecasts we can&apos;t measure the &ldquo;surprise&rdquo; directly, so let the market
          judge: day-0 abnormal return above +1% = <B>good news</B>, below −1% = <B>bad news</B>. This chart averages
          the cumulative abnormal return from 5 days before to 60 days after, for each group. Press <B>Run</B>:
        </p>
        <PythonCell
          id="l10-paths"
          files={F}
          prelude={TABLE}
          starter={`import matplotlib.pyplot as plt\n\ndef average_path(group):\n    paths = []\n    for _, e in group.iterrows():\n        i = days.get_loc(e["day"])\n        window = ar[e["ticker"]].iloc[i - 5 : i + 61].values     # days -5 ... +60\n        paths.append(np.cumsum(window))\n    return np.mean(paths, axis=0) * 100\n\nx = range(-5, 61)\nplt.figure(figsize=(8, 3.8))\nplt.plot(x, average_path(good), label=f"good news ({len(good)} events)")\nplt.plot(x, average_path(bad), label=f"bad news ({len(bad)} events)")\nplt.axvline(0, color="gray", linewidth=0.8); plt.axhline(0, color="gray", linewidth=0.8)\nplt.xlabel("trading days from the earnings reaction"); plt.ylabel("cumulative abnormal return, %")\nplt.legend(); plt.title("Average path around earnings, 52 large US stocks, 2021–2026")`}
        />
        <p>
          The jump on day 0 is huge, about <B>+5.1%</B> for good news and <B>−5.3%</B> for bad. After that, both lines
          go roughly <B>flat</B>. The good-news group drifts up a little more; the bad-news group doesn&apos;t keep
          falling at all.
        </p>
      </>
    ),
  },
  {
    title: "Challenge: is there any drift?",
    gate: "l10-challenge",
    body: (
      <>
        <p>
          The flat lines could hide a small real effect. Test it, as in lesson 3.1: if there&apos;s no drift, the
          average 60-day drift is 0. One t-test per group.
        </p>
        <YourTurn>
          Set <Code>test_good</Code> and <Code>test_bad</Code> with <Code>ttest_1samp</Code> on each group&apos;s{" "}
          <Code>drift</Code> column. <Code>good</Code> and <Code>bad</Code> are loaded.
        </YourTurn>
        <PythonCell
          id="l10-challenge"
          files={F}
          prelude={TABLE}
          starter={`from scipy.stats import ttest_1samp\n\ntest_good = ___\ntest_bad = ___\n\nfor name, g, t in [("good news", good, test_good), ("bad news", bad, test_bad)]:\n    print(f"{name}: {len(g)} events, day 0 {g['day0'].mean():+.2%}, drift {g['drift'].mean():+.2%},  t = {t.statistic:.2f}, p = {t.pvalue:.3f}")`}
          solution={`from scipy.stats import ttest_1samp\n\ntest_good = ttest_1samp(good["drift"], 0)\ntest_bad = ttest_1samp(bad["drift"], 0)\n\nfor name, g, t in [("good news", good, test_good), ("bad news", bad, test_bad)]:\n    print(f"{name}: {len(g)} events, day 0 {g['day0'].mean():+.2%}, drift {g['drift'].mean():+.2%},  t = {t.statistic:.2f}, p = {t.pvalue:.3f}")`}
          check={`assert abs(test_good.statistic - ttest_1samp(good["drift"], 0).statistic) < 1e-9, "test_good = ttest_1samp(good[\\"drift\\"], 0)"\nassert abs(test_bad.statistic - ttest_1samp(bad["drift"], 0).statistic) < 1e-9, "test_bad = ttest_1samp(bad[\\"drift\\"], 0)"`}
          hint={`test_good = ttest_1samp(good["drift"], 0) and test_bad = ttest_1samp(bad["drift"], 0)`}
        />
        <p>
          Good news: drift <B>+0.58%</B>, p ≈ 0.28. Bad news: drift <B>+0.69%</B> (the &ldquo;wrong&rdquo; direction),
          p ≈ 0.26. <B>No significant drift either way.</B> In these 52 giant, heavily-watched stocks from 2021 to 2026,
          the market finished reacting to earnings almost immediately.
        </p>
        <Note title="That's a real finding, not a failed lesson.">
          Martineau (2022) reports that in recent years PEAD has largely disappeared in US stocks, apart from the
          smallest ones. Your result agrees. When a famous anomaly gets published, traders act on it, and it shrinks. Getting
          &ldquo;no effect&rdquo; and reporting it honestly is most of what research is.
        </Note>
      </>
    ),
  },
  {
    title: "Wrap-up",
    body: (
      <>
        <p>
          You ran a full event study: event dates with exact timing, abnormal returns, a single event by hand, a loop
          over 1,106 events, average paths and t-tests. The same method measures the effect of mergers, dividend
          changes, Fed announcements or anything else with a date.
        </p>
        <Note title="Next, the last lesson:">
          pairs trading. Instead of predicting one stock, bet on the <em>gap</em> between two that usually move
          together, using the regression from your stats class.
        </Note>
        <Glossary
          items={[
            ["event study", "Line up many events at day 0 and average what happens around them."],
            ["abnormal return", "A stock's return minus the market's (here SPY's) on the same day."],
            ["reaction day", "The first trading day the news could move the price."],
            ["PEAD", "Post-earnings-announcement drift: prices continuing to move after earnings news."],
            ["8-K item 2.02", "The SEC form section where companies announce results."],
            [".iterrows()", "Loop over a DataFrame one row at a time."],
            ["slice i+1 : i+61", "Positions i+1 up to i+60; the end of a slice is left out."],
          ]}
        />
        <Sources>
          <li>
            Fama, E. F., Fisher, L., Jensen, M. C. &amp; Roll, R. (1969). The Adjustment of Stock Prices to New
            Information. <em>International Economic Review</em>, 10(1), 1–21.{" "}
            <A href="https://doi.org/10.2307/2525569">doi:10.2307/2525569</A>
          </li>
          <li>
            Ball, R. &amp; Brown, P. (1968). An Empirical Evaluation of Accounting Income Numbers.{" "}
            <em>Journal of Accounting Research</em>, 6(2), 159–178.{" "}
            <A href="https://doi.org/10.2307/2490232">doi:10.2307/2490232</A>
          </li>
          <li>
            Bernard, V. L. &amp; Thomas, J. K. (1989). Post-Earnings-Announcement Drift: Delayed Price Response or Risk
            Premium? <em>Journal of Accounting Research</em>, 27, 1–36.{" "}
            <A href="https://doi.org/10.2307/2491062">doi:10.2307/2491062</A>
          </li>
          <li>
            Martineau, C. (2022). Rest in Peace Post-Earnings Announcement Drift. <em>Critical Finance Review</em>,
            11(3–4), 613–646. <A href="https://doi.org/10.1561/104.00000122">doi:10.1561/104.00000122</A>
          </li>
          <li>
            Earnings dates: SEC EDGAR filing index, 8-K item 2.02 acceptance times, Jul 2021 – Nov 2026 (the same data
            as this site&apos;s News Speed page).
          </li>
          <li>{PRICE_DATA_NOTE}</li>
        </Sources>
      </>
    ),
  },
];

export default function EventStudies() {
  return <FocusLesson slug="event-studies" steps={STEPS} />;
}

import { CodeTracer } from "@/components/learn/CodeTracer";
import { FocusLesson, type FocusStep } from "@/components/learn/FocusLesson";
import { PythonCell } from "@/components/learn/PythonCell";
import { A, B, Code, Glossary, HUNTER, LOAD_AAPL, MCKINNEY, Note, PRICE_DATA_NOTE, Sources, YourTurn } from "./kit";

// Lesson 1.3. Data: public/data/learn/aapl.csv, Apple daily bars since 2016
// (see kit.tsx PRICE_DATA_NOTE). Numbers quoted in the text were computed
// from that file with pandas 2.3.1 in Pyodide 0.28.3 (Dec 17 2026).

const F = ["aapl.csv"];
const WITH_RET = `${LOAD_AAPL}df["ret"] = df["close"].pct_change()
`;

const STEPS: FocusStep[] = [
  {
    title: "Ten years of prices in one line",
    body: (
      <>
        <p>
          Typing prices into a list works for ten days. For ten <em>years</em> you need <B>pandas</B>, the Python
          library every quant uses. It holds data as a table, like a spreadsheet, called a <B>DataFrame</B>.
        </p>
        <p>
          The file <Code>aapl.csv</Code> has every trading day of Apple since January 2016: open, high, low, close and
          volume. Press <B>Run</B>. The first run downloads pandas too, so give it up to 20 seconds.
        </p>
        <PythonCell
          id="l3-hello"
          files={F}
          starter={`import pandas as pd\n\ndf = pd.read_csv("aapl.csv", parse_dates=["date"], index_col="date")\n\nprint(df.head())      # the first 5 rows\nprint(len(df), "trading days")`}
        />
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <Code>import pandas as pd</Code> loads the library and nicknames it <Code>pd</Code>.
          </li>
          <li>
            <Code>pd.read_csv(...)</Code> reads the file into a table. <Code>parse_dates</Code> tells pandas the date
            column holds dates, and <Code>index_col=&quot;date&quot;</Code> uses the dates as the row labels (the{" "}
            <B>index</B>).
          </li>
          <li>
            <Code>df.head()</Code> shows the top 5 rows. <Code>df</Code> is short for DataFrame, and it&apos;s the name
            everyone uses.
          </li>
        </ul>
      </>
    ),
  },
  {
    title: "One column at a time",
    gate: "l3-ex1",
    body: (
      <>
        <p>
          <Code>df[&quot;close&quot;]</Code> pulls out one column, called a <B>Series</B>: a list of numbers with a date
          attached to each. A Series has the math built in, so there are no loops to write:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <Code>.max()</Code>, <Code>.min()</Code>, <Code>.mean()</Code>: the biggest, smallest and average value
          </li>
          <li>
            <Code>.idxmax()</Code>, <Code>.idxmin()</Code>: the <em>label</em> (here, the date) where it happened
          </li>
        </ul>
        <YourTurn>
          Set <Code>highest</Code> to Apple&apos;s highest closing price ever in this data, and{" "}
          <Code>highest_date</Code> to the date it happened. The table is already loaded as <Code>df</Code>.
        </YourTurn>
        <PythonCell
          id="l3-ex1"
          files={F}
          prelude={LOAD_AAPL}
          starter={`highest = ___\nhighest_date = ___\n\nprint("highest close:", highest, "on", highest_date.date())`}
          solution={`highest = df["close"].max()\nhighest_date = df["close"].idxmax()\n\nprint("highest close:", highest, "on", highest_date.date())`}
          check={`assert highest == df["close"].max(), "highest: the biggest value in the close column, df[\\"close\\"].max()"\nassert highest_date == df["close"].idxmax(), "highest_date: the date of that maximum, df[\\"close\\"].idxmax()"`}
          hint={`highest = df["close"].max() and highest_date = df["close"].idxmax()`}
          errorHelp={{
            KeyError: "pandas couldn't find that column. Column names are case-sensitive strings in quotes: df[\"close\"].",
            "has no attribute 'date'": "highest_date should be a date, from .idxmax(), not a price.",
          }}
        />
        <p>
          You should get <B>$348.91 on Oct 29, 2026</B>, just days before the two weeks you studied in lesson 1.
        </p>
      </>
    ),
  },
  {
    title: "Pick rows by date",
    gate: "l3-ex2",
    body: (
      <>
        <p>
          Because the rows are labelled by date, you can ask for a time period by name with <Code>.loc[...]</Code>{" "}
          (&ldquo;locate&rdquo;):
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <Code>df.loc[&quot;2020&quot;]</Code>: every day in 2020
          </li>
          <li>
            <Code>df.loc[&quot;2020-03&quot;]</Code>: every day in March 2020
          </li>
          <li>
            <Code>df.loc[&quot;2020-01-01&quot;:&quot;2020-06-30&quot;]</Code>: a range, both ends included
          </li>
        </ul>
        <p>
          The result is a smaller table, so you can then take a column from it:{" "}
          <Code>df.loc[&quot;2020&quot;][&quot;close&quot;]</Code>.
        </p>
        <YourTurn>
          Set <Code>avg_2020</Code> to Apple&apos;s average closing price during 2020.
        </YourTurn>
        <PythonCell
          id="l3-ex2"
          files={F}
          prelude={LOAD_AAPL}
          starter={`avg_2020 = ___\n\nprint("average close in 2020:", round(avg_2020, 2))`}
          solution={`avg_2020 = df.loc["2020"]["close"].mean()\n\nprint("average close in 2020:", round(avg_2020, 2))`}
          check={`assert abs(avg_2020 - df.loc["2020"]["close"].mean()) < 1e-9, "Take 2020's rows with df.loc[\\"2020\\"], then the close column, then .mean()"`}
          hint={`avg_2020 = df.loc["2020"]["close"].mean()`}
        />
        <p>
          About <B>$92.27</B>. (These prices are adjusted for Apple&apos;s 4-for-1 stock split in August 2020, so
          they&apos;re lower than the prices quoted in the news back then. That keeps every return correct across the
          split.)
        </p>
      </>
    ),
  },
  {
    title: "Every daily return, no loop",
    gate: "l3-ex3",
    body: (
      <>
        <p>
          Remember your <Code>daily_returns</Code> function from lesson 1.2? pandas has it built in:{" "}
          <Code>.pct_change()</Code> (&ldquo;percent change&rdquo;) computes{" "}
          <Code>(today − yesterday) / yesterday</Code> for every row at once.
        </p>
        <p>
          You can store the result as a new column by assigning to a new name:{" "}
          <Code>df[&quot;ret&quot;] = ...</Code>. Watch the table grow a column:
        </p>
        <CodeTracer
          files={F}
          prelude={LOAD_AAPL}
          code={`first_day = df["close"].iloc[0]\nsecond_day = df["close"].iloc[1]\ndf["ret"] = df["close"].pct_change()\nfirst_ret = df["ret"].iloc[0]\nsecond_ret = df["ret"].iloc[1]`}
          watch={["first_day", "second_day", "list(df.columns)", "first_ret", "second_ret"]}
          captions={{
            1: ".iloc[0] means position 0, like closes[0] in lesson 1: Apple's first close, on Jan 4 2016.",
            2: "Position 1: the second day.",
            3: "One line computes 2,724 daily returns and stores them as a new column called ret.",
            4: "The first return is nan, \"not a number\": the first day has no day before it.",
            5: "The second: (23.10 − 23.69) / 23.69, about −2.5%. Same formula as lesson 1.",
          }}
        />
        <YourTurn>Add the <Code>ret</Code> column to <Code>df</Code>, then print the average daily return.</YourTurn>
        <PythonCell
          id="l3-ex3"
          files={F}
          prelude={LOAD_AAPL}
          starter={`df["ret"] = ___\n\nprint(df.tail(3))\nprint("average day:", round(df["ret"].mean() * 100, 3), "%")`}
          solution={`df["ret"] = df["close"].pct_change()\n\nprint(df.tail(3))\nprint("average day:", round(df["ret"].mean() * 100, 3), "%")`}
          check={`import numpy as _np\n_want = df["close"].pct_change()\nassert "ret" in df.columns, "Make a new column: df[\\"ret\\"] = ..."\nassert _np.allclose(df["ret"].values[1:], _want.values[1:]), "ret should be the daily percent change of the close column: df[\\"close\\"].pct_change()"`}
          hint={`df["ret"] = df["close"].pct_change()`}
        />
        <p>
          pandas skips the <Code>nan</Code> when it averages. Apple&apos;s average day was about <B>+0.113%</B>. That
          sounds tiny, but there are about 252 trading days a year.
        </p>
      </>
    ),
  },
  {
    title: "What $1 grew into, since 2016",
    gate: "l3-ex4",
    body: (
      <>
        <p>
          Your <Code>growth</Code> function from lesson 1.2 multiplied <Code>(1 + r)</Code> day after day. pandas does
          that with <Code>.cumprod()</Code>, the &ldquo;cumulative product.&rdquo; It keeps a running total, so you get
          the value of $1 on <em>every</em> day, not just the last one.
        </p>
        <YourTurn>
          Make a <Code>growth</Code> column: add 1 to the returns, then take the cumulative product.
        </YourTurn>
        <PythonCell
          id="l3-ex4"
          files={F}
          prelude={WITH_RET}
          starter={`df["growth"] = ___\n\nprint("$1 on Jan 4 2016 grew into $", round(df["growth"].iloc[-1], 2))`}
          solution={`df["growth"] = (1 + df["ret"]).cumprod()\n\nprint("$1 on Jan 4 2016 grew into $", round(df["growth"].iloc[-1], 2))`}
          check={`assert "growth" in df.columns, "Make a new column: df[\\"growth\\"] = ..."\nassert abs(df["growth"].iloc[-1] - df["close"].iloc[-1] / df["close"].iloc[0]) < 1e-9, "growth should be (1 + df[\\"ret\\"]).cumprod(). Brackets: add 1 first, then .cumprod()"`}
          hint={`df["growth"] = (1 + df["ret"]).cumprod()`}
        />
        <p>
          <B>$13.99</B>: Apple multiplied about 14 times. As in lesson 1.2, compounding the daily returns gives exactly
          the last price divided by the first.
        </p>
      </>
    ),
  },
  {
    title: "Draw it",
    body: (
      <>
        <p>
          A Series can draw itself: <Code>.plot()</Code> makes a line chart with the dates along the bottom. pandas
          hands the drawing to <B>matplotlib</B>, Python&apos;s standard charting library, imported here as{" "}
          <Code>plt</Code> for the title and labels. Press <B>Run</B>.
        </p>
        <PythonCell
          id="l3-chart"
          files={F}
          prelude={`${WITH_RET}df["growth"] = (1 + df["ret"]).cumprod()\n`}
          starter={`import matplotlib.pyplot as plt\n\ndf["growth"].plot(figsize=(8, 4))\nplt.title("Apple: value of $1 invested on Jan 4 2016")\nplt.ylabel("dollars")\nplt.yscale("log")     # try deleting this line`}
        />
        <Note title="Why a log scale?">
          On a normal scale, going from $1 to $2 looks tiny next to $10 to $11, though the first doubled your money and
          the second made 10%. On a <B>log scale</B>, equal <em>percentage</em> moves are equal heights, so early years
          and recent years are fair to compare. (The axis labels are powers of ten: 10<sup>0</sup> = $1, 10<sup>1</sup> = $10.) Delete the last line, run it again, and see the difference.
        </Note>
      </>
    ),
  },
  {
    title: "Challenge: Apple's worst day",
    gate: "l3-challenge",
    body: (
      <>
        <YourTurn>
          Find Apple&apos;s worst single day in the data: <Code>worst</Code> (the return) and{" "}
          <Code>worst_day</Code> (its date). Your <Code>ret</Code> column is loaded.
        </YourTurn>
        <PythonCell
          id="l3-challenge"
          files={F}
          prelude={WITH_RET}
          starter={`worst = ___\nworst_day = ___\n\nprint(round(worst * 100, 2), "% on", worst_day.date())\nprint(df["ret"].nsmallest(5))     # the 5 worst days, for comparison`}
          solution={`worst = df["ret"].min()\nworst_day = df["ret"].idxmin()\n\nprint(round(worst * 100, 2), "% on", worst_day.date())\nprint(df["ret"].nsmallest(5))     # the 5 worst days, for comparison`}
          check={`assert worst == df["ret"].min(), "worst: the smallest return, df[\\"ret\\"].min()"\nassert worst_day == df["ret"].idxmin(), "worst_day: the date of it, df[\\"ret\\"].idxmin()"`}
          hint={`Same idea as the highest price: .min() and .idxmin() on df["ret"]`}
        />
        <p>
          <B>−12.87% on March 16, 2020</B>, at the start of the COVID-19 crash. Two of the five worst days are from
          that month. Bad days cluster together, a pattern called <B>volatility clustering</B> that you&apos;ll measure
          in week 2.
        </p>
      </>
    ),
  },
  {
    title: "Wrap-up",
    body: (
      <>
        <p>
          With one file and a few lines you loaded ten years of prices, picked rows by date, computed 2,724 daily
          returns, compounded them, and drew the chart. The loops and functions from lessons 1.1 and 1.2 are still
          running underneath. pandas just writes them for you.
        </p>
        <Note title="Week 1 done.">
          Next week you build your first strategy: score it with volatility and the Sharpe ratio, backtest a
          moving-average rule, and learn the ways a backtest can lie to you.
        </Note>
        <Glossary
          items={[
            ["DataFrame", "A table: rows (here, days) and named columns."],
            ["Series", "One column: values with a label (here, a date) on each."],
            ["index", "The row labels. Dates here, so df.loc[\"2020\"] works."],
            [".loc / .iloc", ".loc picks by label (a date); .iloc picks by position (0, 1, -1)."],
            [".pct_change()", "Every day's (today − yesterday) / yesterday."],
            [".cumprod()", "Running product: multiply each value onto all the ones before it."],
            ["nan", "\"Not a number\": a missing value."],
            ["log scale", "A chart axis where equal percentage changes are equal heights."],
          ]}
        />
        <Sources>
          {MCKINNEY}
          {HUNTER}
          <li>
            pandas documentation: <A href="https://pandas.pydata.org/docs/user_guide/10min.html">10 minutes to pandas</A>
            , <A href="https://pandas.pydata.org/docs/reference/api/pandas.Series.pct_change.html">Series.pct_change</A>,{" "}
            <A href="https://pandas.pydata.org/docs/reference/api/pandas.Series.cumprod.html">Series.cumprod</A>.
          </li>
          <li>{PRICE_DATA_NOTE}</li>
        </Sources>
      </>
    ),
  },
];

export default function PandasIntro() {
  return <FocusLesson slug="pandas-intro" steps={STEPS} />;
}

import type { ReactNode } from "react";
import { CodeTracer } from "@/components/learn/CodeTracer";
import { FocusLesson, type FocusStep } from "@/components/learn/FocusLesson";
import { LectureVideo } from "@/components/learn/LectureVideo";
import { PythonCell } from "@/components/learn/PythonCell";

// Lesson 1.1. Data: Apple (AAPL) daily closing prices, Oct 21 - Nov 3 2026,
// from Alpaca daily bars adjusted for splits and dividends, copied from the
// site's own cache (site/.ml-cache/core/bars.json, built by
// scripts/ml/fetch-data.ts). Hard-coded so the lesson never needs a server.
//
// Videos: MIT OpenCourseWare 6.100L (Fall 2022, Dr. Ana Bell). Each YouTube id
// was read off the official OCW resource page and confirmed via YouTube's
// oEmbed as an MIT OpenCourseWare upload (Dec 16 2026).

const DATA = `dates = ["2026-10-21", "2026-10-22", "2026-10-23", "2026-10-26", "2026-10-27",
         "2026-10-28", "2026-10-29", "2026-10-30", "2026-11-02", "2026-11-03"]
closes = [343.99, 348.22, 347.725, 343.91, 347.1, 343.83, 348.91, 344.63, 338.32, 331.35]
`;

const RETURNS = `${DATA}returns = [(closes[i] - closes[i - 1]) / closes[i - 1] for i in range(1, len(closes))]
`;

const OCW_6100L = "https://ocw.mit.edu/courses/6-100l-introduction-to-cs-and-programming-using-python-fall-2022";

function Code({ children }: { children: ReactNode }) {
  return <code className="rounded-sm bg-border/60 px-1 py-px font-mono text-[14px] text-foreground">{children}</code>;
}

function B({ children }: { children: ReactNode }) {
  return <strong className="font-semibold text-foreground">{children}</strong>;
}

function YourTurn({ children }: { children: ReactNode }) {
  return (
    <p className="border-l-2 border-accent pl-3">
      <B>Your turn.</B> {children}
    </p>
  );
}

const linkClass = "text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent";

const STEPS: FocusStep[] = [
  {
    title: "Run your first line of Python",
    body: (
      <>
        <p>
          By the end of this lesson you&apos;ll have calculated every daily return of Apple stock over two weeks, in
          Python, from zero. You don&apos;t need any coding experience.
        </p>
        <p>
          The box below is a real Python program running in your browser. <Code>print(...)</Code> shows whatever is
          inside the brackets. Press <B>Run</B>. The first run takes a few seconds while Python downloads.
        </p>
        <PythonCell id="l1-hello" starter={`print("Hello, markets")`} />
        <p>Change the words inside the quotes and run it again. Text in quotes is called a string.</p>
      </>
    ),
  },
  {
    title: "Variables: give a number a name",
    gate: "l1-ex1",
    body: (
      <>
        <p>
          A <B>variable</B> is a name that holds a value. The <Code>=</Code> sign means &ldquo;store this,&rdquo; not
          &ldquo;equals&rdquo; like in math class.
        </p>
        <CodeTracer
          code={`price = 331.35\nprice = 338.32\nprint(price)`}
          watch={["price"]}
          captions={{
            1: "Python stores 331.35 under the name price.",
            2: "Storing again replaces the old value. price is now 338.32.",
            3: "print shows the current value of price.",
          }}
        />
        <YourTurn>
          Apple closed at <B>331.35</B> on Nov 3 and at <B>338.32</B> on Nov 2. Store them in variables named{" "}
          <Code>today</Code> and <Code>yesterday</Code>. The <Code>___</Code> are blanks to replace.
        </YourTurn>
        <PythonCell
          id="l1-ex1"
          starter={`today = ___\nyesterday = ___\nprint(today)\nprint(yesterday)`}
          solution={`today = 331.35\nyesterday = 338.32\nprint(today)\nprint(yesterday)`}
          check={`assert today == 331.35, "today should hold Apple's Nov 3 close, 331.35"\nassert yesterday == 338.32, "yesterday should hold the Nov 2 close, 338.32"`}
          hint="Replace each ___ with a number, no quotes: today = 331.35"
        />
        <LectureVideo
          youtubeId="xAcTmDO6NTI"
          title="Lecture 1: Introduction to CS and Programming Using Python"
          source="MIT 6.100L, Fall 2022 · Dr. Ana Bell"
          sourceUrl={`${OCW_6100L}/resources/6100l-lecture-1-version-2_mp4/`}
          why="A full MIT lecture on what programs, objects, expressions and variables are. Watch it if you want the bigger picture."
        />
      </>
    ),
  },
  {
    title: "Math: the daily return",
    gate: "l1-ex2",
    body: (
      <>
        <p>
          Investors compare stocks by <B>return</B>, the percentage change in price, not the dollar change. A $5 move
          means a lot more on a $20 stock than on a $500 one. The one-day (&ldquo;simple&rdquo;) return is:
        </p>
        <p className="rounded-[var(--radius-sm)] border border-border bg-panel px-4 py-3 text-center font-mono text-[15px] text-foreground">
          R = (P<sub>today</sub> − P<sub>yesterday</sub>) / P<sub>yesterday</sub>
        </p>
        <p>
          Python does math with <Code>+ - * /</Code> and brackets, in the same order as a calculator. Multiply by 100
          to read it as a percent.
        </p>
        <YourTurn>
          <Code>today</Code> and <Code>yesterday</Code> are already set. Replace <Code>___</Code> with the formula.
        </YourTurn>
        <PythonCell
          id="l1-ex2"
          prelude={`today = 331.35\nyesterday = 338.32\n`}
          starter={`daily_return = ___\nprint(daily_return * 100, "%")`}
          solution={`daily_return = (today - yesterday) / yesterday\nprint(daily_return * 100, "%")`}
          check={`assert abs(daily_return - (331.35 - 338.32) / 338.32) < 1e-9, "Not quite. Subtract yesterday from today, then divide by yesterday. Brackets matter."`}
          hint="Type the formula with the variable names: (today - yesterday) / yesterday. Without the brackets Python divides first."
        />
        <p>
          You should get about <B>−2.06%</B>: Apple fell about 2% on Nov 3.
        </p>
      </>
    ),
  },
  {
    title: "Lists: many prices in one variable",
    gate: "l1-ex3",
    body: (
      <>
        <p>
          A <B>list</B> holds many values in order, inside square brackets. Apple&apos;s ten closing prices from Oct 21
          to Nov 3, 2026 are already loaded as <Code>closes</Code>.
        </p>
        <p>
          You pull one value out by its position, its <B>index</B>. Python counts from <B>0</B>, so{" "}
          <Code>closes[0]</Code> is the first price and <Code>closes[-1]</Code> is the last. <Code>len(closes)</Code>{" "}
          is how many there are.
        </p>
        <CodeTracer
          prelude={DATA}
          code={`first = closes[0]\nsecond = closes[1]\nlast = closes[-1]\ncount = len(closes)`}
          watch={["first", "second", "last", "count"]}
          captions={{
            1: "Position 0 is the first price in the list: 343.99 on Oct 21.",
            2: "Position 1 is the second price.",
            3: "-1 counts from the end, so it's the last price: 331.35 on Nov 3.",
            4: "len counts the items: 10 prices.",
          }}
        />
        <YourTurn>
          Set <Code>first</Code> and <Code>last</Code> using indexes, then the <Code>total_return</Code> over the two
          weeks, with the same formula as before.
        </YourTurn>
        <PythonCell
          id="l1-ex3"
          prelude={DATA}
          starter={`first = ___\nlast = ___\ntotal_return = ___\nprint(total_return * 100, "%")`}
          solution={`first = closes[0]\nlast = closes[-1]\ntotal_return = (last - first) / first\nprint(total_return * 100, "%")`}
          check={`assert first == closes[0], "first should be closes[0], the first item"\nassert last == closes[-1], "last should be closes[-1], the last item"\nassert abs(total_return - (closes[-1] - closes[0]) / closes[0]) < 1e-9, "total_return: (last - first) / first"`}
          hint="first = closes[0] and last = closes[-1]. Then (last - first) / first."
        />
      </>
    ),
  },
  {
    title: "Loops, part 1: repeat a line for every price",
    body: (
      <>
        <p>
          You have 10 prices and want 9 daily returns. Instead of typing the formula 9 times, a <Code>for</Code> loop
          repeats it for you. Press <B>Play</B> and watch the arrow:
        </p>
        <CodeTracer
          prelude={DATA}
          code={`for price in closes[:4]:\n    print(price)`}
          watch={["price"]}
          captions={{
            1: "Python takes the next price from the list and calls it price.",
            2: "The indented line runs once, using that price. Then back up to line 1.",
          }}
        />
        <p>
          Read it as: &ldquo;for each price in the list, print it.&rdquo; (<Code>closes[:4]</Code> just means the
          first 4 prices, to keep the animation short.)
        </p>
        <p>
          The <B>4 spaces</B> before <Code>print</Code> mark which lines are <em>inside</em> the loop, the lines that
          repeat. The Tab key types them for you.
        </p>
      </>
    ),
  },
  {
    title: "Loops, part 2: today and the day before",
    body: (
      <>
        <p>
          A return needs <em>two</em> prices. So instead of looping over the prices, we loop over their{" "}
          <B>positions</B> and call the position <Code>i</Code>. Then <Code>closes[i]</Code> is today and{" "}
          <Code>closes[i - 1]</Code> is the day before. Watch <Code>i</Code> change:
        </p>
        <CodeTracer
          prelude={DATA}
          code={`for i in range(1, 4):\n    today = closes[i]\n    yesterday = closes[i - 1]`}
          watch={["i", "today", "yesterday"]}
          captions={{
            1: "range(1, 4) hands out 1, then 2, then 3 (it stops before 4). This time i gets the next one.",
            2: "today = the price at position i.",
            3: "yesterday = the price one position earlier, i - 1.",
          }}
        />
        <p>
          It starts at 1, not 0, because the first price has no day before it. The pattern to remember:
        </p>
        <div className="overflow-hidden rounded-[var(--radius-sm)] border border-border">
          <table className="w-full text-left text-[15px]">
            <thead className="bg-panel text-[11px] caps text-zinc-500">
              <tr>
                <th className="px-3 py-1.5 font-normal">in the formula</th>
                <th className="px-3 py-1.5 font-normal">inside the loop</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              <tr className="border-t border-border/60">
                <td className="px-3 py-1.5">today</td>
                <td className="px-3 py-1.5 text-foreground">closes[i]</td>
              </tr>
              <tr className="border-t border-border/60">
                <td className="px-3 py-1.5">yesterday</td>
                <td className="px-3 py-1.5 text-foreground">closes[i - 1]</td>
              </tr>
            </tbody>
          </table>
        </div>
      </>
    ),
  },
  {
    title: "Loops, part 3: collect the answers in a list",
    gate: "l1-ex4",
    body: (
      <>
        <p>
          Last new piece: <Code>.append(x)</Code> adds <Code>x</Code> to the end of a list. Start with an empty list,{" "}
          <Code>[]</Code>, and add one result each time around. Here it is with <em>dollar</em> changes, so you can
          see the pattern without giving away your answer:
        </p>
        <CodeTracer
          prelude={DATA}
          code={`changes = []\nfor i in range(1, 4):\n    change = closes[i] - closes[i - 1]\n    changes.append(change)`}
          watch={["i", "change", "changes"]}
          captions={{
            1: "Start with an empty list.",
            2: "Next position i.",
            3: "Dollar change for day i: today minus yesterday.",
            4: "Add it to the end of the list. Watch changes grow by one.",
          }}
        />
        <YourTurn>
          Same shape, but with the <B>return</B> formula. You only write one thing: replace <Code>___</Code> on the
          line with the arrow. Use the table: <Code>closes[i]</Code> for today, <Code>closes[i - 1]</Code> for
          yesterday.
        </YourTurn>
        <PythonCell
          id="l1-ex4"
          prelude={DATA}
          starter={`returns = []\nfor i in range(1, len(closes)):\n    r = ___          # <-- only this line\n    returns.append(r)\n\n# prints your results; leave as is\nfor r in returns:\n    print(round(r * 100, 2), "%")`}
          solution={`returns = []\nfor i in range(1, len(closes)):\n    r = (closes[i] - closes[i - 1]) / closes[i - 1]          # <-- only this line\n    returns.append(r)\n\n# prints your results; leave as is\nfor r in returns:\n    print(round(r * 100, 2), "%")`}
          check={`_want = [(closes[i] - closes[i - 1]) / closes[i - 1] for i in range(1, len(closes))]\nassert len(returns) == 9, f"You should have 9 returns (10 prices give 9 day-to-day changes), you have {len(returns)}. Did you change the range or the append line?"\nassert all(abs(a - b) < 1e-9 for a, b in zip(returns, _want)), "Close! The loop works but the numbers are off. It's (today - yesterday) / yesterday with closes[i] for today and closes[i - 1] for yesterday, brackets included."`}
          hint="(closes[i] - closes[i - 1]) / closes[i - 1]"
          errorHelp={{
            "name 'today' is not defined": "Inside this loop there's no variable called today. Use closes[i] instead (see the table in the last step).",
            "name 'yesterday' is not defined": "Inside this loop there's no variable called yesterday. Use closes[i - 1] instead.",
            IndentationError: "The lines inside the loop need 4 spaces in front of them. Press Reset if the spacing got messed up.",
          }}
        />
        <p>
          You should see 9 percentages, starting with 1.23%. <Code>round(x, 2)</Code> just rounds to 2 decimals.
        </p>
        <LectureVideo
          youtubeId="lzYrMcI92kw"
          title="Lecture 3: Iteration"
          source="MIT 6.100L, Fall 2022 · Dr. Ana Bell"
          sourceUrl={`${OCW_6100L}/resources/6100l-lecture-3-multi_mp4/`}
          why="MIT's lecture on loops, including for loops over a range of numbers. Watch it if loops still feel fuzzy."
        />
      </>
    ),
  },
  {
    title: "Challenge: the average day and the worst day",
    gate: "l1-challenge",
    body: (
      <>
        <p>
          Time for your stats class. The <B>mean</B> daily return is the sum divided by the count. Python has{" "}
          <Code>sum()</Code>, <Code>len()</Code> and <Code>min()</Code> built in, and your list <Code>returns</Code>{" "}
          is already loaded.
        </p>
        <YourTurn>
          Set <Code>average</Code> to the mean daily return and <Code>worst</Code> to the worst day.
        </YourTurn>
        <PythonCell
          id="l1-challenge"
          prelude={RETURNS}
          starter={`average = ___\nworst = ___\n\nprint("average day:", round(average * 100, 3), "%")\nprint("worst day:", round(worst * 100, 2), "%")`}
          solution={`average = sum(returns) / len(returns)\nworst = min(returns)\n\nprint("average day:", round(average * 100, 3), "%")\nprint("worst day:", round(worst * 100, 2), "%")\nprint("worst date:", dates[returns.index(worst) + 1])`}
          check={`assert abs(average - sum(returns) / len(returns)) < 1e-12, "average: add up returns with sum(), then divide by len()"\nassert worst == min(returns), "worst: the smallest number in returns, min(returns)"`}
          hint="average = sum(returns) / len(returns), worst = min(returns)"
        />
        <p>
          <B>Bonus:</B> which date was the worst day? <Code>returns.index(worst)</Code> gives its position. Returns
          start one day after prices, so the date is <Code>dates[position + 1]</Code>.
        </p>
      </>
    ),
  },
  {
    title: "Wrap-up",
    body: (
      <>
        <p>
          You stored prices in variables, computed a return, kept many prices in a list, and used a loop to compute
          all nine daily returns. That&apos;s the core of every backtest you&apos;ll build this month.
        </p>
        <p className="border-l-2 border-accent pl-3">
          <B>Notice something?</B> Add up the nine daily returns and you get −3.66%, but the total return over the two
          weeks is −3.67%. They don&apos;t match because returns compound: each day&apos;s percentage applies to a
          different starting price. That&apos;s why quants often use <em>log returns</em>, which do add up. They&apos;re
          coming in a later lesson.
        </p>

        <h3 className="pt-2 text-[13px] caps text-zinc-500">glossary</h3>
        <dl className="divide-y divide-border/60 text-[15px]">
          {[
            ["variable", "A name that holds a value: price = 331.35."],
            ["list", "Many values in order, in square brackets: [1, 2, 3]."],
            ["index", "A position in a list, counted from 0. closes[-1] is the last item."],
            ["for loop", "Repeats the indented lines once for each item."],
            ["range(a, b)", "The whole numbers from a up to, but not including, b."],
            ["simple return", "(P_today − P_yesterday) / P_yesterday: the percentage change in price."],
          ].map(([t, d]) => (
            <div key={t} className="grid grid-cols-1 gap-1 py-2 sm:grid-cols-[9rem_1fr] sm:gap-3">
              <dt className="font-mono text-[14px] text-foreground">{t}</dt>
              <dd>{d}</dd>
            </div>
          ))}
        </dl>

        <h3 className="pt-2 text-[13px] caps text-zinc-500">sources</h3>
        <ul className="space-y-2 text-[14px] leading-6">
          <li>
            Campbell, J. Y., Lo, A. W. &amp; MacKinlay, A. C. (1997). <em>The Econometrics of Financial Markets</em>.
            Princeton University Press. Ch. 1 (Introduction), which defines simple and compounded returns.{" "}
            <a className={linkClass} href="https://web.mit.edu/~alo/www/Books/efm_desc.html" target="_blank" rel="noreferrer">
              book page
            </a>
          </li>
          <li>
            Bell, A. (2022). <em>6.100L Introduction to CS and Programming Using Python</em>, Lectures 1 and 3. MIT
            OpenCourseWare.{" "}
            <a className={linkClass} href={`${OCW_6100L}/video_galleries/lecture-videos/`} target="_blank" rel="noreferrer">
              course videos
            </a>
          </li>
          <li>
            Python Software Foundation. <em>The Python Tutorial</em>:{" "}
            <a className={linkClass} href="https://docs.python.org/3/tutorial/introduction.html" target="_blank" rel="noreferrer">
              Informal Introduction
            </a>
            ,{" "}
            <a className={linkClass} href="https://docs.python.org/3/tutorial/controlflow.html" target="_blank" rel="noreferrer">
              Control Flow
            </a>
            ,{" "}
            <a className={linkClass} href="https://docs.python.org/3/tutorial/datastructures.html" target="_blank" rel="noreferrer">
              Data Structures
            </a>
            .
          </li>
          <li>
            Python in the browser:{" "}
            <a className={linkClass} href="https://pyodide.org/en/stable/usage/quickstart.html" target="_blank" rel="noreferrer">
              Pyodide
            </a>
            .
          </li>
          <li>
            Price data: Apple (AAPL) daily closes, Oct 21 – Nov 3, 2026, Alpaca daily bars adjusted for splits and
            dividends.
          </li>
        </ul>
      </>
    ),
  },
];

export default function PythonOnPrices() {
  return <FocusLesson slug="python-on-prices" steps={STEPS} />;
}

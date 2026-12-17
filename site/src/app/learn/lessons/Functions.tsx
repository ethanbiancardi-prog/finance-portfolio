import type { ReactNode } from "react";
import { CodeTracer } from "@/components/learn/CodeTracer";
import { FocusLesson, type FocusStep } from "@/components/learn/FocusLesson";
import { LectureVideo } from "@/components/learn/LectureVideo";
import { PythonCell } from "@/components/learn/PythonCell";

// Lesson 1.2. Data: daily closes, Oct 21 - Nov 3 2026, for Apple (AAPL),
// Microsoft (MSFT) and Coca-Cola (KO), from Alpaca daily bars adjusted for
// splits and dividends, copied from site/.ml-cache/core/bars.json (same
// source and dates as lesson 1.1). Hard-coded so the lesson needs no server.
//
// Video: MIT OpenCourseWare 6.100L Lecture 7. YouTube id read off the official
// OCW lecture-video gallery and confirmed via YouTube oEmbed as an MIT
// OpenCourseWare upload titled "Lecture 7: Decomposition, Abstraction, and
// Functions" (Dec 17 2026).

const AAPL = `closes = [343.99, 348.22, 347.725, 343.91, 347.1, 343.83, 348.91, 344.63, 338.32, 331.35]
`;

const SIMPLE = `def simple_return(today, yesterday):
    return (today - yesterday) / yesterday
`;

const DAILY = `${SIMPLE}
def daily_returns(prices):
    out = []
    for i in range(1, len(prices)):
        out.append(simple_return(prices[i], prices[i - 1]))
    return out
`;

const THREE = `aapl = [343.99, 348.22, 347.725, 343.91, 347.1, 343.83, 348.91, 344.63, 338.32, 331.35]
msft = [532.95, 521.08, 524.51, 532.6, 531.33, 531.01, 530.14, 521.91, 507.12, 511.7]
ko = [92.68, 95.34, 92.71, 92.7, 91.18, 91.73, 92.82, 94.08, 95.83, 94.4]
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
    title: "Write a recipe once, use it forever",
    body: (
      <>
        <p>
          In lesson 1 you typed the return formula over and over. Real quant code runs the same calculation on hundreds
          of stocks, so it&apos;s written <B>once</B>, as a <B>function</B>, and then used by name.
        </p>
        <p>
          A function is like a recipe card. <Code>def</Code> writes the card. The names in brackets are the
          ingredients it needs, called <B>parameters</B>. <Code>return</Code> is the dish it hands back. Press{" "}
          <B>Play</B> and watch the order Python runs the lines in:
        </p>
        <CodeTracer
          code={`def simple_return(today, yesterday):\n    return (today - yesterday) / yesterday\n\nr = simple_return(331.35, 338.32)\nprint(r)`}
          watch={["today", "yesterday", "r"]}
          captions={{
            1: "def only writes the recipe down. Nothing is calculated yet, so Python skips to line 4.",
            4: "Here the recipe is used (\"called\"). Python jumps up into it with today = 331.35 and yesterday = 338.32.",
            2: "return works out the answer and hands it back to line 4, where it's stored in r.",
            5: "Back outside the function. today and yesterday are gone: they only existed inside the recipe.",
          }}
        />
        <p>
          Notice the jump: line 1, then 4, then <em>up</em> to 2, then back down. And the 4 spaces in front of{" "}
          <Code>return</Code> mean it belongs to the function, just like the lines inside a loop.
        </p>
      </>
    ),
  },
  {
    title: "Write your first function",
    gate: "l2-ex1",
    body: (
      <>
        <YourTurn>
          Finish <Code>simple_return</Code> so it hands back the daily return. Use its two parameters,{" "}
          <Code>today</Code> and <Code>yesterday</Code>, in the formula from lesson 1.
        </YourTurn>
        <PythonCell
          id="l2-ex1"
          starter={`def simple_return(today, yesterday):\n    return ___\n\nprint(simple_return(331.35, 338.32))\nprint(simple_return(110, 100))`}
          solution={`def simple_return(today, yesterday):\n    return (today - yesterday) / yesterday\n\nprint(simple_return(331.35, 338.32))\nprint(simple_return(110, 100))`}
          check={`assert abs(simple_return(110, 100) - 0.10) < 1e-12, "simple_return(110, 100) should be 0.10 (a 10% rise). Use the parameters: (today - yesterday) / yesterday"\nassert abs(simple_return(331.35, 338.32) - (331.35 - 338.32) / 338.32) < 1e-12, "Check the formula: (today - yesterday) / yesterday, brackets included."`}
          hint="return (today - yesterday) / yesterday"
          errorHelp={{
            IndentationError: "return needs 4 spaces in front of it so Python knows it's inside the function. Press Reset if the spacing got messed up.",
          }}
        />
        <p>
          You should see about <B>−0.0206</B> (Apple&apos;s −2.06% on Nov 3) and <B>0.1</B>. Same recipe, two
          different sets of ingredients. That&apos;s the whole point.
        </p>
        <LectureVideo
          youtubeId="Qf6OVR8MLnU"
          title="Lecture 7: Decomposition, Abstraction, and Functions"
          source="MIT 6.100L, Fall 2022 · Dr. Ana Bell"
          sourceUrl={`${OCW_6100L}/resources/6100l-lecture-7-multi_mp4/`}
          why="MIT's first lecture on functions: def, parameters, return, and why programmers split big problems into small functions."
        />
      </>
    ),
  },
  {
    title: "return is not print",
    body: (
      <>
        <p>
          The most common beginner bug with functions: using <Code>print</Code> where you meant <Code>return</Code>.
          They look alike on screen, but only <Code>return</Code> hands a value back that you can store and use. Watch
          what ends up in <Code>r</Code>:
        </p>
        <CodeTracer
          code={`def show_return(today, yesterday):\n    print((today - yesterday) / yesterday)\n\nr = show_return(331.35, 338.32)\nprint(r)`}
          watch={["r"]}
          captions={{
            1: "Writes the recipe down. Skip ahead.",
            4: "Call it with Apple's two prices.",
            2: "print shows the number on screen... but doesn't hand anything back.",
            5: "So r is None, Python's word for \"nothing\". You can't do math with it.",
          }}
        />
        <p>
          Rule of thumb: a function that <em>calculates</em> something should <Code>return</Code> it. Print outside,
          when you want to look.
        </p>
      </>
    ),
  },
  {
    title: "A function with a loop inside",
    gate: "l2-ex2",
    body: (
      <>
        <p>
          Functions can hold anything, including a loop, and they can use other functions. Here&apos;s the loop from
          lesson 1 packed into a function called <Code>daily_returns</Code>. It takes a whole list of{" "}
          <Code>prices</Code> and returns the list of returns. Your <Code>simple_return</Code> is already loaded.
        </p>
        <YourTurn>
          Replace <Code>___</Code> with a call to <Code>simple_return</Code>. Today is <Code>prices[i]</Code>,
          yesterday is <Code>prices[i - 1]</Code>.
        </YourTurn>
        <PythonCell
          id="l2-ex2"
          prelude={`${SIMPLE}${AAPL}`}
          starter={`def daily_returns(prices):\n    out = []\n    for i in range(1, len(prices)):\n        r = ___          # <-- only this line\n        out.append(r)\n    return out\n\napple = daily_returns(closes)\nprint(len(apple), "returns, first one:", round(apple[0] * 100, 2), "%")`}
          solution={`def daily_returns(prices):\n    out = []\n    for i in range(1, len(prices)):\n        r = simple_return(prices[i], prices[i - 1])          # <-- only this line\n        out.append(r)\n    return out\n\napple = daily_returns(closes)\nprint(len(apple), "returns, first one:", round(apple[0] * 100, 2), "%")`}
          check={`_t = daily_returns([100, 110, 99])\nassert isinstance(_t, list), "daily_returns should return the list out. Is the return line still there?"\nassert len(_t) == 2 and abs(_t[0] - 0.10) < 1e-12 and abs(_t[1] + 0.10) < 1e-12, "On the prices [100, 110, 99] it should give [0.10, -0.10]. Inside the function use prices, not closes: closes is only Apple's list."\nassert len(daily_returns(closes)) == 9, "Apple's 10 prices should give 9 returns."`}
          hint="r = simple_return(prices[i], prices[i - 1])"
          errorHelp={{
            "name 'today' is not defined": "There's no variable called today out here. Pass the prices straight in: simple_return(prices[i], prices[i - 1]).",
            IndentationError: "Lines inside the loop need 8 spaces (4 for the function, 4 more for the loop). Press Reset if the spacing got messed up.",
          }}
        />
        <p>
          You should see <B>9 returns, first one: 1.23 %</B>, the same as lesson 1. The check also tries your function
          on a made-up price list, to be sure it works on <em>any</em> stock, not just Apple.
        </p>
      </>
    ),
  },
  {
    title: "The payoff: three stocks, no new loops",
    gate: "l2-ex3",
    body: (
      <>
        <p>
          Now the work you did pays off. Microsoft and Coca-Cola closes for the same two weeks are loaded as{" "}
          <Code>msft</Code> and <Code>ko</Code>, next to <Code>aapl</Code>, and <Code>daily_returns</Code> is ready to
          use.
        </p>
        <YourTurn>
          Write one more small function, <Code>average(numbers)</Code>, that returns the mean of a list. (Lesson 1:{" "}
          <Code>sum()</Code> divided by <Code>len()</Code>.) The bottom lines then use it on all three stocks.
        </YourTurn>
        <PythonCell
          id="l2-ex3"
          prelude={`${DAILY}${THREE}`}
          starter={`def average(numbers):\n    return ___\n\n# leave these as they are\nfor name, prices in [("AAPL", aapl), ("MSFT", msft), ("KO", ko)]:\n    print(name, "average day:", round(average(daily_returns(prices)) * 100, 3), "%")`}
          solution={`def average(numbers):\n    return sum(numbers) / len(numbers)\n\n# leave these as they are\nfor name, prices in [("AAPL", aapl), ("MSFT", msft), ("KO", ko)]:\n    print(name, "average day:", round(average(daily_returns(prices)) * 100, 3), "%")`}
          check={`assert average([1, 2, 3]) == 2, "average([1, 2, 3]) should be 2. Use the parameter: sum(numbers) / len(numbers)"\nassert abs(average([0.5, 0.25]) - 0.375) < 1e-12, "average([0.5, 0.25]) should be 0.375."`}
          hint="return sum(numbers) / len(numbers)"
        />
        <p>
          Read the last line from the inside out: get the stock&apos;s <Code>daily_returns</Code>, then take their{" "}
          <Code>average</Code>, then turn it into a percent. Apple and Microsoft fell on an average day over these two
          weeks; Coca-Cola rose. Adding a fourth stock would now take one line, not a new loop.
        </p>
      </>
    ),
  },
  {
    title: "Challenge: what $1 grew into",
    gate: "l2-challenge",
    body: (
      <>
        <p>
          Remember the puzzle at the end of lesson 1? The nine daily returns added up to −3.66%, but Apple really lost
          −3.67%. That&apos;s because returns <B>compound</B>: each day&apos;s percentage applies to whatever you have{" "}
          <em>after</em> the day before.
        </p>
        <p>
          Example: put in $1. Up 10% → 1 × 1.10 = $1.10. Then down 10% → 1.10 × 0.90 = <B>$0.99</B>. Adding +10% and
          −10% says you&apos;re back to even, but you actually lost 1 cent. To follow your money, <B>multiply</B> by{" "}
          <Code>(1 + r)</Code> for each day, in order.
        </p>
        <YourTurn>
          Finish <Code>growth(returns)</Code>: start <Code>value</Code> at 1, and for each <Code>r</Code> multiply{" "}
          <Code>value</Code> by <Code>(1 + r)</Code>. Return what $1 grew into.
        </YourTurn>
        <PythonCell
          id="l2-challenge"
          prelude={`${DAILY}${THREE}`}
          starter={`def growth(returns):\n    value = 1\n    for r in returns:\n        value = ___\n    return value\n\nprint(round(growth([0.10, -0.10]), 4))   # should be 0.99\nfor name, prices in [("AAPL", aapl), ("MSFT", msft), ("KO", ko)]:\n    total = growth(daily_returns(prices)) - 1\n    print(name, "two-week return:", round(total * 100, 2), "%")`}
          solution={`def growth(returns):\n    value = 1\n    for r in returns:\n        value = value * (1 + r)\n    return value\n\nprint(round(growth([0.10, -0.10]), 4))   # should be 0.99\nfor name, prices in [("AAPL", aapl), ("MSFT", msft), ("KO", ko)]:\n    total = growth(daily_returns(prices)) - 1\n    print(name, "two-week return:", round(total * 100, 2), "%")`}
          check={`assert abs(growth([0.10, -0.10]) - 0.99) < 1e-12, "growth([0.10, -0.10]) should be 0.99. Each time around: value = value * (1 + r)"\nassert abs(growth(daily_returns(aapl)) - aapl[-1] / aapl[0]) < 1e-9, "For Apple, $1 should grow into last price / first price. Check the line inside the loop."\nassert growth([]) == 1, "With no returns, $1 should stay $1. Did you change value = 1?"`}
          hint="value = value * (1 + r)"
        />
        <p>
          Apple should come out at <B>−3.67%</B>, matching the real price change exactly. Compounding daily returns
          always gives back the true total return: <Code>last / first − 1</Code>. You&apos;ll use{" "}
          <Code>growth</Code> to draw every strategy&apos;s &ldquo;value of $1&rdquo; chart from week 2 on.
        </p>
      </>
    ),
  },
  {
    title: "Wrap-up",
    body: (
      <>
        <p>
          You wrote four functions: <Code>simple_return</Code>, <Code>daily_returns</Code>, <Code>average</Code> and{" "}
          <Code>growth</Code>, and they work on any stock. Together they&apos;re a tiny version of what every backtest
          does: prices in, returns out, compound them, compare.
        </p>
        <p className="border-l-2 border-accent pl-3">
          <B>Next up:</B> typing prices into lists only works for ten days. Lesson 1.3 loads years of prices with{" "}
          <B>pandas</B>, the table library every quant uses, where most of these functions are already built in.
        </p>

        <h3 className="pt-2 text-[13px] caps text-zinc-500">glossary</h3>
        <dl className="divide-y divide-border/60 text-[15px]">
          {[
            ["function", "A named recipe: write it once with def, use it by name."],
            ["parameter", "An input name in the def line, like today. It only exists inside the function."],
            ["call", "Using a function: simple_return(110, 100)."],
            ["return", "Hands a value back to where the function was called. Ends the function."],
            ["None", "Python's \"nothing\". What a function without return gives back."],
            ["compounding", "Each return applies to the value after the last one: multiply by (1 + r), don't add."],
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
            Princeton University Press. Ch. 1 (Introduction): a multi-period gross return is the product of the
            one-period gross returns (1 + R).{" "}
            <a className={linkClass} href="https://web.mit.edu/~alo/www/Books/efm_desc.html" target="_blank" rel="noreferrer">
              book page
            </a>
          </li>
          <li>
            Bell, A. (2022). <em>6.100L Introduction to CS and Programming Using Python</em>, Lecture 7: Decomposition,
            Abstraction, and Functions. MIT OpenCourseWare.{" "}
            <a className={linkClass} href={`${OCW_6100L}/resources/6100l-lecture-7-multi_mp4/`} target="_blank" rel="noreferrer">
              lecture page
            </a>
          </li>
          <li>
            Python Software Foundation. <em>The Python Tutorial</em>:{" "}
            <a className={linkClass} href="https://docs.python.org/3/tutorial/controlflow.html#defining-functions" target="_blank" rel="noreferrer">
              Defining Functions
            </a>
            .
          </li>
          <li>
            Price data: Apple (AAPL), Microsoft (MSFT) and Coca-Cola (KO) daily closes, Oct 21 – Nov 3, 2026, Alpaca
            daily bars adjusted for splits and dividends.
          </li>
        </ul>
      </>
    ),
  },
];

export default function Functions() {
  return <FocusLesson slug="functions" steps={STEPS} />;
}

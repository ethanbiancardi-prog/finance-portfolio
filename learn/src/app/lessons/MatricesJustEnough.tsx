import { CodeTracer } from "@/components/learn/CodeTracer";
import { FocusLesson, type FocusStep } from "@/components/learn/FocusLesson";
import { PythonCell } from "@/components/learn/PythonCell";
import { A, B, Code, Formula, Glossary, LOAD_PRICES, MCKINNEY, Note, PRICE_DATA_NOTE, Sources, YourTurn } from "./kit";

// Lesson 3.2. Data: public/data/learn/prices.csv, daily, 2016 – Nov 3 2026.
// Every number in the text was computed from that file with pandas 2.3.1 /
// numpy 2.2.5 in Pyodide 0.28.3 (Dec 17 2026). The diversification curve
// averages 200 random draws per size (numpy generator, seed 1).

const F = ["prices.csv"];
const RETS = `${LOAD_PRICES}import numpy as np
rets = prices.pct_change().iloc[1:]
`;
const TWO = `${RETS}two = rets[["KO", "NVDA"]]
vol_ko = two["KO"].std() * np.sqrt(252)
vol_nvda = two["NVDA"].std() * np.sqrt(252)
rho = two["KO"].corr(two["NVDA"])
`;
const FIVE = `${RETS}five = ["AAPL", "KO", "XOM", "JPM", "NVDA"]
cov = rets[five].cov() * 252          # annualized covariance matrix
`;

const STEPS: FocusStep[] = [
  {
    title: "Risk doesn't add up",
    body: (
      <>
        <p>
          Coca-Cola&apos;s volatility since 2016 is about <B>18%</B> and Nvidia&apos;s about <B>49%</B>. Put half your
          money in each. Is the portfolio&apos;s volatility the average, about 34%?
        </p>
        <p>
          No: it&apos;s about <B>27%</B>. On many days one stock zigs while the other zags, and those moves partly cancel.
          How much they cancel depends on how the two move <em>together</em>, which is the{" "}
          <B>correlation</B> you met in stats: +1 = always the same direction, 0 = unrelated, −1 = always opposite.
        </p>
        <p>From your stats class, for any two random variables:</p>
        <Formula>Var(aX + bY) = a²·Var(X) + b²·Var(Y) + 2ab·Cov(X, Y)</Formula>
        <p>
          With weights <Code>a</Code>, <Code>b</Code> and returns <Code>X</Code>, <Code>Y</Code>, that{" "}
          <em>is</em> portfolio variance. The covariance can be written as correlation × the two standard deviations:{" "}
          <Code>Cov = ρ·σ<sub>X</sub>·σ<sub>Y</sub></Code>. When ρ is small, the last term is small and the portfolio
          is calmer than its parts. That&apos;s <B>diversification</B>, and Harry Markowitz built modern portfolio
          theory on it (Markowitz, 1952).
        </p>
      </>
    ),
  },
  {
    title: "Two stocks, by formula",
    gate: "l8-ex1",
    body: (
      <>
        <p>
          <Code>vol_ko</Code>, <Code>vol_nvda</Code> (annual volatilities) and <Code>rho</Code> (their correlation,
          from <Code>.corr()</Code>) are loaded.
        </p>
        <YourTurn>
          Fill in the portfolio <B>variance</B> for weights <Code>a</Code> and <Code>b</Code>, using the formula. The
          code then takes the square root and compares it with the volatility measured directly from the
          portfolio&apos;s daily returns.
        </YourTurn>
        <PythonCell
          id="l8-ex1"
          files={F}
          prelude={TWO}
          starter={`a, b = 0.5, 0.5\nvariance = ___\nvol = np.sqrt(variance)\n\nprint("correlation:", round(rho, 3))\nprint("by formula:   ", round(vol * 100, 2), "%")\nprint("measured:     ", round((a * two["KO"] + b * two["NVDA"]).std() * np.sqrt(252) * 100, 2), "%")`}
          solution={`a, b = 0.5, 0.5\nvariance = a**2 * vol_ko**2 + b**2 * vol_nvda**2 + 2 * a * b * rho * vol_ko * vol_nvda\nvol = np.sqrt(variance)\n\nprint("correlation:", round(rho, 3))\nprint("by formula:   ", round(vol * 100, 2), "%")\nprint("measured:     ", round((a * two["KO"] + b * two["NVDA"]).std() * np.sqrt(252) * 100, 2), "%")`}
          check={`_v = (a * two["KO"] + b * two["NVDA"]).std() * np.sqrt(252)\nassert abs(np.sqrt(variance) - _v) < 1e-9, "a**2 * vol_ko**2 + b**2 * vol_nvda**2 + 2 * a * b * rho * vol_ko * vol_nvda"`}
          hint="variance = a**2 * vol_ko**2 + b**2 * vol_nvda**2 + 2 * a * b * rho * vol_ko * vol_nvda"
        />
        <p>
          Both say <B>27.1%</B>, and the correlation is just <B>0.11</B>: a soft-drink maker and a chip designer have
          little in common day to day.
        </p>
      </>
    ),
  },
  {
    title: "Many stocks: the covariance matrix",
    body: (
      <>
        <p>
          With 5 stocks the formula has 5 squared terms plus a cross term for every <em>pair</em>: 10 pairs. With 50
          stocks, 1,225 pairs. Nobody writes that out. Instead, all the variances and covariances go in one table, the{" "}
          <B>covariance matrix</B>: row <Code>i</Code>, column <Code>j</Code> holds Cov(stock i, stock j), and the
          diagonal holds each stock&apos;s own variance.
        </p>
        <PythonCell
          id="l8-cov"
          files={F}
          prelude={FIVE}
          starter={`print("covariance matrix (annualized):")\nprint(cov.round(3))\nprint()\nprint("correlations, easier to read:")\nprint(rets[five].corr().round(2))`}
        />
        <p>
          A <B>matrix</B> is just a table of numbers, like a DataFrame without labels. Things to notice: it&apos;s
          symmetric (Cov(A, B) = Cov(B, A)), Nvidia&apos;s diagonal entry is by far the biggest, and the highest
          correlation, <B>0.51</B>, is between Apple and Nvidia, two tech companies.
        </p>
      </>
    ),
  },
  {
    title: "The one piece of matrix math you need",
    gate: "l8-ex2",
    body: (
      <>
        <p>
          Here is the whole idea. Portfolio variance is: for <B>every pair</B> of stocks (i, j), including each stock
          with itself, multiply weight<sub>i</sub> × weight<sub>j</sub> × Cov(i, j), and add it all up. Watch it on two
          stocks with made-up numbers:
        </p>
        <CodeTracer
          code={`w = [0.5, 0.5]\ncov = [[0.04, 0.01],\n       [0.01, 0.25]]\ntotal = 0\nfor i in range(2):\n    for j in range(2):\n        total = total + w[i] * w[j] * cov[i][j]`}
          watch={["i", "j", "cov[i][j]", "total"]}
          captions={{
            1: "Weights: half in each stock.",
            2: "Covariance matrix: variances 0.04 and 0.25 on the diagonal, covariance 0.01 off it.",
            4: "Running total of the variance.",
            5: "Pick a row: stock i.",
            6: "Pick a column: stock j. Every (i, j) pair gets a turn: 4 in all.",
            7: "Add w[i] × w[j] × cov[i][j]. The two off-diagonal turns are the 2ab·Cov term from the formula.",
          }}
        />
        <p>
          That double loop <em>is</em> the formula from step 1. numpy does it in one symbol, <Code>@</Code>, matrix
          multiplication:
        </p>
        <Formula>portfolio variance = w @ cov @ w</Formula>
        <YourTurn>
          Equal weights in 5 stocks. Set <Code>port_vol</Code> using <Code>@</Code> and a square root.{" "}
          <Code>cov.values</Code> is the matrix without its labels.
        </YourTurn>
        <PythonCell
          id="l8-ex2"
          files={F}
          prelude={FIVE}
          starter={`w = np.array([0.2, 0.2, 0.2, 0.2, 0.2])\nport_vol = ___\n\nsingle = np.sqrt(np.diag(cov.values))     # each stock's own volatility (diagonal)\nprint("each stock:", {name: round(float(v), 3) for name, v in zip(five, single)})\nprint("average of the five:", round(single.mean() * 100, 1), "%")\nprint("the portfolio:      ", round(port_vol * 100, 1), "%")`}
          solution={`w = np.array([0.2, 0.2, 0.2, 0.2, 0.2])\nport_vol = np.sqrt(w @ cov.values @ w)\n\nsingle = np.sqrt(np.diag(cov.values))     # each stock's own volatility (diagonal)\nprint("each stock:", {name: round(float(v), 3) for name, v in zip(five, single)})\nprint("average of the five:", round(single.mean() * 100, 1), "%")\nprint("the portfolio:      ", round(port_vol * 100, 1), "%")`}
          check={`assert abs(port_vol - np.sqrt(w @ cov.values @ w)) < 1e-12, "port_vol = np.sqrt(w @ cov.values @ w)"`}
          hint="port_vol = np.sqrt(w @ cov.values @ w)"
        />
        <p>
          Average stock: <B>30.2%</B>. The portfolio of all five: <B>20.8%</B>. A third of the risk disappeared just
          from not putting everything in one stock.
        </p>
      </>
    ),
  },
  {
    title: "How far can diversification go?",
    body: (
      <>
        <p>
          If adding stocks cuts risk, why not keep adding? This cell picks random groups of 1, 2, 5, 10, 20 and all 52
          stocks, 200 times each, and averages their equal-weight volatility. Press <B>Run</B>:
        </p>
        <PythonCell
          id="l8-curve"
          files={F}
          prelude={RETS}
          starter={`import matplotlib.pyplot as plt\n\nstocks = rets.drop(columns="SPY")\nC = stocks.cov().values * 252\nrng = np.random.default_rng(1)\nsizes = [1, 2, 5, 10, 20, 52]\navg_vol = []\nfor n in sizes:\n    vols = []\n    for _ in range(200):\n        pick = rng.choice(52, n, replace=False)\n        w = np.ones(n) / n\n        sub = C[np.ix_(pick, pick)]          # the covariance matrix of just those stocks\n        vols.append(np.sqrt(w @ sub @ w))\n    avg_vol.append(np.mean(vols))\n\nplt.figure(figsize=(7, 3.5))\nplt.plot(sizes, [v * 100 for v in avg_vol], marker="o")\nplt.axhline(rets["SPY"].std() * np.sqrt(252) * 100, linestyle="--", label="SPY")\nplt.xlabel("number of stocks"); plt.ylabel("volatility, %"); plt.legend()\nplt.title("Equal-weight portfolio volatility vs number of stocks")\nprint([round(float(v) * 100, 1) for v in avg_vol])`}
        />
        <p>
          From about <B>29%</B> for one stock to <B>21%</B> with five, <B>19%</B> with ten... then it flattens out near{" "}
          <B>18%</B>, close to SPY. It never reaches zero, because these stocks share a correlation of about{" "}
          <B>0.33</B> on average: they all tend to fall together when the whole market falls.
        </p>
        <Note title="Two kinds of risk:">
          the part diversification removes is <B>specific risk</B> (one company&apos;s bad news). The part that&apos;s
          left is <B>market risk</B>, which no number of stocks gets rid of. Most of the benefit comes from the first
          10–20 stocks.
        </Note>
      </>
    ),
  },
  {
    title: "Challenge: the safest mix",
    gate: "l8-challenge",
    body: (
      <>
        <p>
          Back to Coca-Cola and Nvidia. 50/50 gave 27%. What mix gives the <B>lowest</B> volatility? Try every weight
          from 0% to 100% Coca-Cola in steps of 1%.
        </p>
        <YourTurn>
          Inside the loop, set <Code>vol</Code> for weights <Code>w</Code> using <Code>@</Code>. The loop keeps the
          lowest.
        </YourTurn>
        <PythonCell
          id="l8-challenge"
          files={F}
          prelude={`${TWO}cov2 = two.cov().values * 252\n`}
          starter={`best_w, best_vol = None, 1.0\nfor ko in np.arange(0, 1.001, 0.01):\n    w = np.array([ko, 1 - ko])          # [Coca-Cola, Nvidia]\n    vol = ___\n    if vol < best_vol:\n        best_w, best_vol = ko, vol\n\nprint("lowest volatility:", round(best_vol * 100, 1), "% with", round(best_w * 100), "% Coca-Cola")\nprint("Coca-Cola alone:  ", round(vol_ko * 100, 1), "%")`}
          solution={`best_w, best_vol = None, 1.0\nfor ko in np.arange(0, 1.001, 0.01):\n    w = np.array([ko, 1 - ko])          # [Coca-Cola, Nvidia]\n    vol = np.sqrt(w @ cov2 @ w)\n    if vol < best_vol:\n        best_w, best_vol = ko, vol\n\nprint("lowest volatility:", round(best_vol * 100, 1), "% with", round(best_w * 100), "% Coca-Cola")\nprint("Coca-Cola alone:  ", round(vol_ko * 100, 1), "%")`}
          check={`assert abs(best_w - 0.91) < 0.011, "Use vol = np.sqrt(w @ cov2 @ w) inside the loop. The best mix should be about 91% Coca-Cola."`}
          hint="vol = np.sqrt(w @ cov2 @ w)"
        />
        <p>
          <B>91% Coca-Cola, 9% Nvidia: 17.6%</B>, which is <em>lower</em> than Coca-Cola alone (18.2%). Adding a
          little of a much riskier stock made the portfolio safer, because the two barely move together. This is the{" "}
          <B>minimum-variance portfolio</B>, Markowitz&apos;s idea in miniature.
        </p>
      </>
    ),
  },
  {
    title: "Wrap-up",
    body: (
      <>
        <p>
          That&apos;s all the linear algebra this course needs: a covariance matrix holds every pair&apos;s
          co-movement, and <Code>w @ cov @ w</Code> turns weights into portfolio variance. You saw why it matters:
          diversification, its limit (market risk), and a mix safer than its safest part.
        </p>
        <Note title="Next:">
          the same matrix tells you how much of a portfolio&apos;s risk each position is responsible for, which is how
          professionals size positions.
        </Note>
        <Glossary
          items={[
            ["correlation", "How two returns move together, from −1 to +1."],
            ["covariance", "Correlation × the two standard deviations. Cov(X, X) = Var(X)."],
            ["covariance matrix", "Table of every pair's covariance; variances on the diagonal."],
            ["@", "Matrix multiplication in numpy. w @ cov @ w = portfolio variance."],
            ["diversification", "Lower risk from combining assets that don't move in lockstep."],
            ["specific risk", "One company's own ups and downs; diversifies away."],
            ["market risk", "What all stocks share; doesn't diversify away."],
            ["minimum variance", "The mix of assets with the lowest possible volatility."],
          ]}
        />
        <Sources>
          <li>
            Markowitz, H. (1952). Portfolio Selection. <em>Journal of Finance</em>, 7(1), 77–91.{" "}
            <A href="https://doi.org/10.1111/j.1540-6261.1952.tb01525.x">doi:10.1111/j.1540-6261.1952.tb01525.x</A>
          </li>
          <li>
            NumPy documentation:{" "}
            <A href="https://numpy.org/doc/stable/reference/generated/numpy.matmul.html">numpy.matmul (the @ operator)</A>
            .
          </li>
          {MCKINNEY}
          <li>{PRICE_DATA_NOTE}</li>
        </Sources>
      </>
    ),
  },
];

export default function MatricesJustEnough() {
  return <FocusLesson slug="matrices-just-enough" steps={STEPS} />;
}

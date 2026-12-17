// Loads Pyodide (CPython compiled to WebAssembly, https://pyodide.org) from
// its official CDN the first time any lesson box needs Python, then shares
// that one runtime across every code cell and "watch it run" animation.

const PYODIDE_VERSION = "0.28.3";
const INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

export type PyDict = { destroy?: () => void };
export type Pyodide = {
  runPythonAsync: (code: string, opts?: { globals?: unknown }) => Promise<unknown>;
  setStdout: (opts: { batched: (s: string) => void }) => void;
  setStderr: (opts: { batched: (s: string) => void }) => void;
  globals: { get: (name: string) => () => PyDict };
  loadPackagesFromImports: (code: string) => Promise<unknown>;
  FS: { writeFile: (path: string, data: Uint8Array) => void };
};

declare global {
  interface Window {
    loadPyodide?: (opts: { indexURL: string }) => Promise<Pyodide>;
  }
}

let pyodidePromise: Promise<Pyodide> | null = null;

export function getPyodide(): Promise<Pyodide> {
  if (pyodidePromise) return pyodidePromise;
  pyodidePromise = new Promise<Pyodide>((resolve, reject) => {
    const start = () => window.loadPyodide!({ indexURL: INDEX_URL }).then(resolve, reject);
    if (window.loadPyodide) return start();
    const s = document.createElement("script");
    s.src = `${INDEX_URL}pyodide.js`;
    s.onload = start;
    s.onerror = () => reject(new Error("Couldn't download Python. Check your connection and try again."));
    document.head.appendChild(s);
  }).catch((e) => {
    pyodidePromise = null; // let the next click retry
    throw e;
  });
  return pyodidePromise;
}

// A fresh, empty Python namespace, so one box never sees another's variables.
export function freshNamespace(py: Pyodide): PyDict {
  return py.globals.get("dict")();
}

// "Passed" marks, shared by code cells (which set them) and the focus-mode
// lesson player (which unlocks Next on them). Saved per browser.
const PASS_EVENT = "learn:passed";
export const passKey = (cellId: string) => `learn:pass:${cellId}`;
export function markPassed(cellId: string) {
  localStorage.setItem(passKey(cellId), "1");
  window.dispatchEvent(new CustomEvent(PASS_EVENT, { detail: cellId }));
}
export function hasPassed(cellId: string) {
  return localStorage.getItem(passKey(cellId)) === "1";
}
export function onPassed(fn: (cellId: string) => void) {
  const h = (e: Event) => fn((e as CustomEvent<string>).detail);
  window.addEventListener(PASS_EVENT, h);
  return () => window.removeEventListener(PASS_EVENT, h);
}

// Lesson data files live in public/data/learn/ and are copied into Python's
// own (in-memory) disk the first time a cell asks for them, so lesson code
// reads them the normal way: pd.read_csv("aapl.csv").
const written = new Set<string>();
async function writeDataFiles(py: Pyodide, files: string[]) {
  for (const f of files) {
    if (written.has(f)) continue;
    const res = await fetch(`/data/learn/${f}`);
    if (!res.ok) throw new Error(`Couldn't load the data file ${f}.`);
    py.FS.writeFile(f, new Uint8Array(await res.arrayBuffer()));
    written.add(f);
  }
}

// Charts: matplotlib draws off-screen (the Agg backend) and figures are
// handed back as PNGs for the cell to show. Tables print wide, not wrapped.
let setupDone = false;
const SETUP = `
import os
os.environ["MPLBACKEND"] = "Agg"
`;
const PANDAS_SETUP = `
import pandas as _pd
_pd.set_option("display.width", 100)
_pd.set_option("display.max_columns", 12)
`;
let pandasSetup = false;

/** Before running `code`: download any packages it imports (pandas,
 *  matplotlib, numpy...) and its data files. Python's package loader only
 *  fetches each package once. */
export async function prepare(py: Pyodide, code: string, files: string[] = []) {
  if (!setupDone) {
    await py.runPythonAsync(SETUP);
    setupDone = true;
  }
  await py.loadPackagesFromImports(code);
  if (!pandasSetup && /\bpandas\b/.test(code)) {
    await py.runPythonAsync(PANDAS_SETUP);
    pandasSetup = true;
  }
  await writeDataFiles(py, files);
}

/** PNGs (base64) of any matplotlib figures the code drew; closes them. */
export async function takeFigures(py: Pyodide): Promise<string[]> {
  const raw = (await py.runPythonAsync(`
import sys, json
_imgs = []
if "matplotlib.pyplot" in sys.modules:
    import io, base64
    import matplotlib.pyplot as _plt
    for _n in _plt.get_fignums():
        _b = io.BytesIO()
        _plt.figure(_n).savefig(_b, format="png", dpi=110, bbox_inches="tight")
        _imgs.append(base64.b64encode(_b.getvalue()).decode())
    _plt.close("all")
json.dumps(_imgs)
`)) as string;
  return JSON.parse(raw) as string[];
}

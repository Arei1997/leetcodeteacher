/// <reference lib="webworker" />
import type { WorkerInboundMessage, WorkerOutboundMessage } from './types'

// Pinned Pyodide release confirmed available on jsDelivr CDN.
const PYODIDE_VERSION = 'v0.27.5'
const PYODIDE_BASE_URL = `https://cdn.jsdelivr.net/pyodide/${PYODIDE_VERSION}/full/`
const PYODIDE_MJS_URL = `${PYODIDE_BASE_URL}pyodide.mjs`

interface PyodideInstance {
  globals: {
    set(key: string, value: unknown): void
    delete(key: string): void
  }
  runPython(code: string): unknown
}

type LoadPyodideFn = (options: { indexURL: string }) => Promise<PyodideInstance>

let pyodide: PyodideInstance | null = null
let loadingPromise: Promise<PyodideInstance> | null = null

const PYTHON_HARNESS = `
import json
import math
import io
import traceback
from contextlib import redirect_stdout

_MAX_STDOUT = 4000

def _clip_stdout(text):
    if len(text) > _MAX_STDOUT:
        return text[:_MAX_STDOUT] + "\\n... (output truncated)"
    return text

def _normalize_json(val):
    if val is None or isinstance(val, bool) or isinstance(val, str):
        return True, val
    if isinstance(val, int):
        return True, val
    if isinstance(val, float):
        if math.isnan(val) or math.isinf(val):
            return False, None
        return True, val
    if isinstance(val, (list, tuple)):
        out = []
        for item in val:
            ok, norm = _normalize_json(item)
            if not ok:
                return False, None
            out.append(norm)
        return True, out
    if isinstance(val, dict):
        out = {}
        for k, v in val.items():
            if not isinstance(k, str):
                return False, None
            ok, norm = _normalize_json(v)
            if not ok:
                return False, None
            out[k] = norm
        return True, out
    return False, None

def _json_equal(a, b):
    if isinstance(a, bool) or isinstance(b, bool):
        return type(a) is type(b) and a == b
    if a is None or b is None:
        return a is None and b is None
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return a == b
    if isinstance(a, str) and isinstance(b, str):
        return a == b
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(_json_equal(x, y) for x, y in zip(a, b))
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(_json_equal(a[k], b[k]) for k in a)
    return False

def _extract_error(exc):
    err_type = type(exc).__name__
    err_msg = str(exc)
    line = None
    if isinstance(exc, SyntaxError):
        line = exc.lineno
        err_msg = exc.msg or err_msg
    else:
        tb_entries = traceback.extract_tb(exc.__traceback__)
        for entry in tb_entries:
            if entry.filename == "<solution.py>":
                line = entry.lineno
    return {
        "type": err_type,
        "message": err_msg,
        "line": line,
        "traceback": traceback.format_exc(),
    }

def _run_exercise(user_code, function_name, tests_json):
    tests = json.loads(tests_json)
    ns = {"__name__": "__main__"}
    top_buf = io.StringIO()

    try:
        compiled = compile(user_code, "<solution.py>", "exec")
        with redirect_stdout(top_buf):
            exec(compiled, ns)
    except BaseException as exc:
        return json.dumps({
            "compileError": _extract_error(exc),
            "topLevelStdout": _clip_stdout(top_buf.getvalue()),
        })

    fn = ns.get(function_name)
    if not callable(fn):
        return json.dumps({
            "compileError": {
                "type": "MissingFunctionError",
                "message": f"Could not find a function named \`{function_name}\`. Keep the \`def {function_name}(...):\` line from the starter code.",
                "line": None,
                "traceback": "",
            },
            "topLevelStdout": _clip_stdout(top_buf.getvalue()),
        })

    results = []
    for idx, test in enumerate(tests):
        # Fresh copy of args per test by parsing from JSON each time
        fresh_args = json.loads(json.dumps(test["args"]))
        expected = test["expected"]
        out_buf = io.StringIO()
        try:
            with redirect_stdout(out_buf):
                actual = fn(*fresh_args)
            stdout_text = _clip_stdout(out_buf.getvalue())
            ok_json, normalized = _normalize_json(actual)
            if not ok_json:
                results.append({
                    "index": idx,
                    "passed": False,
                    "actualDisplay": repr(actual),
                    "stdout": stdout_text,
                    "nonJsonNote": f"Returned a Python {type(actual).__name__} value that cannot be converted to JSON.",
                })
            else:
                passed = _json_equal(normalized, expected)
                bool_int_mismatch = (not passed) and (normalized == expected)
                results.append({
                    "index": idx,
                    "passed": passed,
                    "actualDisplay": json.dumps(normalized),
                    "stdout": stdout_text,
                    "boolIntMismatch": bool_int_mismatch,
                })
        except BaseException as exc:
            results.append({
                "index": idx,
                "passed": False,
                "actualDisplay": "",
                "stdout": _clip_stdout(out_buf.getvalue()),
                "error": _extract_error(exc),
            })

    return json.dumps({
        "results": results,
        "topLevelStdout": _clip_stdout(top_buf.getvalue()),
    })
`

async function ensurePyodide(): Promise<PyodideInstance> {
  if (pyodide) return pyodide
  if (!loadingPromise) {
    loadingPromise = (async () => {
      const mod = (await import(/* @vite-ignore */ PYODIDE_MJS_URL)) as {
        loadPyodide: LoadPyodideFn
      }
      const instance = await mod.loadPyodide({ indexURL: PYODIDE_BASE_URL })
      instance.runPython(PYTHON_HARNESS)
      pyodide = instance
      return instance
    })()
  }
  try {
    return await loadingPromise
  } catch (err) {
    loadingPromise = null
    throw err
  }
}

function post(msg: WorkerOutboundMessage) {
  self.postMessage(msg)
}

self.onmessage = async (event: MessageEvent<WorkerInboundMessage>) => {
  const data = event.data

  if (data.type === 'init') {
    try {
      await ensurePyodide()
      post({ type: 'ready' })
    } catch (err) {
      post({
        type: 'load_error',
        message: err instanceof Error ? err.message : String(err),
      })
    }
    return
  }

  if (data.type === 'run') {
    try {
      const py = await ensurePyodide()
      py.globals.set('__lct_code', data.code)
      py.globals.set('__lct_fn', data.functionName)
      py.globals.set('__lct_tests_json', JSON.stringify(data.tests))
      const rawJson = py.runPython(
        '_run_exercise(__lct_code, __lct_fn, __lct_tests_json)',
      ) as string
      py.globals.delete('__lct_code')
      py.globals.delete('__lct_fn')
      py.globals.delete('__lct_tests_json')

      const parsed = JSON.parse(rawJson) as {
        compileError?: WorkerOutboundMessage extends { type: 'run_result'; compileError?: infer E }
          ? E
          : never
        topLevelStdout?: string
        results?: WorkerOutboundMessage extends { type: 'run_result'; results?: infer R }
          ? R
          : never
      }

      post({
        type: 'run_result',
        runId: data.runId,
        compileError: parsed.compileError,
        topLevelStdout: parsed.topLevelStdout,
        results: parsed.results,
      })
    } catch (err) {
      post({
        type: 'run_result',
        runId: data.runId,
        compileError: {
          type: 'RuntimeError',
          message: err instanceof Error ? err.message : String(err),
          line: null,
          traceback: '',
        },
      })
    }
  }
}

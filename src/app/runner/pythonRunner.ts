import { explainPythonError } from '../lib/pythonErrors'
import type {
  ExerciseTestCase,
  RunnerPhase,
  RunResult,
  TestCaseResult,
  WorkerOutboundMessage,
} from './types'

const EXECUTION_TIMEOUT_MS = 10_000

type RunResultMessage = Extract<WorkerOutboundMessage, { type: 'run_result' }>

interface Interpreter {
  worker: Worker
  ready: Promise<void>
}

function startInterpreter(): Interpreter {
  const worker = new Worker(new URL('./pythonWorker.ts', import.meta.url), { type: 'module' })
  const ready = new Promise<void>((resolve, reject) => {
    worker.addEventListener('message', (event: MessageEvent<WorkerOutboundMessage>) => {
      if (event.data.type === 'ready') resolve()
      if (event.data.type === 'load_error') reject(new Error(event.data.message))
    })
    worker.addEventListener('error', (event) => {
      reject(new Error(event.message || 'Worker failed to load Python runtime.'))
    })
  })
  // A spare may fail with nobody waiting for it; the next run reports the problem.
  ready.catch(() => undefined)
  worker.postMessage({ type: 'init' })
  return { worker, ready }
}

function toRunResult(msg: RunResultMessage, tests: ExerciseTestCase[]): RunResult {
  if (msg.compileError) {
    return {
      kind: 'compile-error',
      error: explainPythonError(msg.compileError),
      stdout: msg.topLevelStdout ?? '',
    }
  }
  const results = tests.map((test, index): TestCaseResult => {
    const base = { index, args: test.args, expected: test.expected }
    const raw = msg.results?.[index]
    if (!raw) {
      return {
        ...base,
        passed: false,
        actualDisplay: '',
        stdout: '',
        error: explainPythonError({
          type: 'RuntimeError',
          message: 'No result was returned for this test.',
        }),
      }
    }
    return {
      ...base,
      passed: raw.passed,
      actualDisplay: raw.actualDisplay,
      stdout: raw.stdout,
      boolIntMismatch: raw.boolIntMismatch,
      nonJsonNote: raw.nonJsonNote,
      error: raw.error ? explainPythonError(raw.error) : undefined,
    }
  })
  const passedCount = results.filter((r) => r.passed).length
  return {
    kind: 'completed',
    passedCount,
    totalCount: results.length,
    allPassed: results.length > 0 && passedCount === results.length,
    results,
  }
}

/**
 * Runs one submission at a time. Each submission gets its own interpreter, so nothing
 * a learner's code changes can affect a later run. The next one loads in the background.
 */
class PythonRunner {
  private spare: Interpreter | null = null
  private cancelActive: (() => void) | null = null

  /** Stops the current submission, whether Python is still loading or already running it. */
  stopActiveRun() {
    this.cancelActive?.()
  }

  runTests(params: {
    code: string
    functionName: string
    tests: ExerciseTestCase[]
    onPhaseChange?: (phase: RunnerPhase) => void
  }): Promise<RunResult> {
    const { code, functionName, tests, onPhaseChange } = params
    this.stopActiveRun()

    return new Promise<RunResult>((resolve) => {
      let interpreter: Interpreter | null = null
      let executing = false
      let settled = false
      let timer: number | undefined

      const finish = (result: RunResult) => {
        if (settled) return
        settled = true
        window.clearTimeout(timer)
        if (this.cancelActive === cancel) this.cancelActive = null
        // An interpreter that has not run any code yet is still clean, so keep it loading.
        if (executing || result.kind === 'offline') {
          interpreter?.worker.terminate()
          this.spare = null
        }
        if (executing) this.spare = startInterpreter()
        onPhaseChange?.('idle')
        resolve(result)
      }
      const cancel = () => finish({ kind: 'cancelled' })
      this.cancelActive = cancel

      const execute = (worker: Worker) => {
        if (settled) return
        executing = true
        onPhaseChange?.('running')
        timer = window.setTimeout(() => {
          finish({
            kind: 'timeout',
            error: explainPythonError({
              type: 'TimeoutError',
              message: 'Execution exceeded 10 seconds and was terminated.',
            }),
          })
        }, EXECUTION_TIMEOUT_MS)
        worker.addEventListener('message', (event: MessageEvent<WorkerOutboundMessage>) => {
          if (event.data.type === 'run_result') finish(toRunResult(event.data, tests))
        })
        worker.addEventListener('error', (event) => {
          finish({
            kind: 'compile-error',
            error: explainPythonError({
              type: 'RuntimeError',
              message: event.message || 'The Python worker crashed while running your code.',
            }),
            stdout: '',
          })
        })
        worker.postMessage({ type: 'run', runId: 1, code, functionName, tests })
      }

      onPhaseChange?.('loading-python')
      const load = async () => {
        interpreter = this.spare ??= startInterpreter()
        await interpreter.ready
        execute(interpreter.worker)
      }
      load().catch((err: unknown) => {
        finish({
          kind: 'offline',
          message:
            'Could not load the Python runner from the internet. Check that you are online (and that cdn.jsdelivr.net is reachable), then click Run tests again.',
          original: err instanceof Error ? err.message : String(err),
        })
      })
    })
  }
}

export const pythonRunner = new PythonRunner()

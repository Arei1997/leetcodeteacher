import type { Json } from '../../types'
import type { FriendlyPythonError } from '../lib/pythonErrors'

export interface ExerciseTestCase {
  args: Json[]
  expected: Json
}

export interface TestCaseResult {
  index: number
  args: Json[]
  expected: Json
  passed: boolean
  actualDisplay: string
  stdout: string
  boolIntMismatch?: boolean
  nonJsonNote?: string
  error?: FriendlyPythonError
}

export type RunResult =
  | {
      kind: 'completed'
      passedCount: number
      totalCount: number
      allPassed: boolean
      results: TestCaseResult[]
    }
  | {
      kind: 'compile-error'
      error: FriendlyPythonError
      stdout: string
    }
  | {
      kind: 'timeout'
      error: FriendlyPythonError
    }
  | {
      kind: 'offline'
      message: string
      original: string
    }
  | {
      kind: 'cancelled'
    }

export type RunnerPhase = 'idle' | 'loading-python' | 'running'

export type WorkerInboundMessage =
  | { type: 'init' }
  | {
      type: 'run'
      runId: number
      code: string
      functionName: string
      tests: ExerciseTestCase[]
    }

export interface RawWorkerError {
  type: string
  message: string
  line: number | null
  traceback: string
}

export interface RawWorkerTestResult {
  index: number
  passed: boolean
  actualDisplay: string
  stdout: string
  boolIntMismatch?: boolean
  nonJsonNote?: string
  error?: RawWorkerError
}

export type WorkerOutboundMessage =
  | { type: 'ready' }
  | { type: 'load_error'; message: string }
  | {
      type: 'run_result'
      runId: number
      compileError?: RawWorkerError
      topLevelStdout?: string
      results?: RawWorkerTestResult[]
    }

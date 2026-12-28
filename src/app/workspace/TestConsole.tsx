import { useState } from 'react'
import type { Exercise, Json } from '../../types'
import { Icon } from '../components/Icon'
import { RichText } from '../components/RichText'
import type { FriendlyPythonError } from '../lib/pythonErrors'
import { parameterNames } from '../lib/signature'
import type { RunnerPhase, RunResult, TestCaseResult } from '../runner/types'
import { Tabs } from './Tabs'

function Field({ label, children, tone }: { label: string; children: string; tone?: 'good' | 'bad' }) {
  return (
    <div className="io-field">
      <span className="io-label">{label}</span>
      <pre className={`io-value${tone ? ` io-value--${tone}` : ''}`}>{children || ' '}</pre>
    </div>
  )
}

function Inputs({ exercise, args }: { exercise: Exercise; args: Json[] }) {
  const names = parameterNames(exercise.starterCode, exercise.functionName)
  return args.map((arg, i) => (
    <Field key={i} label={`${names[i] ?? `input ${i + 1}`} =`}>
      {JSON.stringify(arg)}
    </Field>
  ))
}

function ErrorReport({ error }: { error: FriendlyPythonError }) {
  return (
    <div className="error-report">
      <strong>{error.title}</strong>
      <p>
        <RichText text={error.explanation} />
      </p>
      <pre className="error-original">{error.original}</pre>
    </div>
  )
}

function CaseResult({ exercise, result }: { exercise: Exercise; result: TestCaseResult }) {
  return (
    <div className="case">
      {result.error && <ErrorReport error={result.error} />}
      <Inputs exercise={exercise} args={result.args} />
      {result.stdout && <Field label="Printed output">{result.stdout}</Field>}
      {!result.error && (
        <Field label="Your answer" tone={result.passed ? 'good' : 'bad'}>
          {result.actualDisplay}
        </Field>
      )}
      <Field label="Expected answer">{JSON.stringify(result.expected)}</Field>
      {result.boolIntMismatch && (
        <p className="case-note">
          <RichText text="`True` and `1` are different answers here, and so are `False` and `0`." />
        </p>
      )}
      {result.nonJsonNote && <p className="case-note">{result.nonJsonNote}</p>}
    </div>
  )
}

function CompletedResult({
  exercise,
  result,
}: {
  exercise: Exercise
  result: Extract<RunResult, { kind: 'completed' }>
}) {
  const firstFailure = result.results.findIndex((r) => !r.passed)
  const [selected, setSelected] = useState(Math.max(0, firstFailure))
  const crashed = result.results.some((r) => r.error)
  const verdict = result.allPassed ? 'Accepted' : crashed ? 'Runtime error' : 'Wrong answer'

  return (
    <>
      <p className={`verdict verdict--${result.allPassed ? 'good' : 'bad'}`}>
        <strong>{verdict}</strong>
        <span>
          {result.passedCount} of {result.totalCount} test cases passed
        </span>
      </p>
      <Tabs
        variant="chips"
        label="Test case results"
        selected={selected}
        onSelect={setSelected}
        items={result.results.map((r) => ({
          label: (
            <>
              <span className={`case-mark case-mark--${r.passed ? 'good' : 'bad'}`} aria-hidden="true">
                {r.passed ? '✓' : '✕'}
              </span>
              Case {r.index + 1}
              <span className="sr-only">{r.passed ? ' passed' : ' failed'}</span>
            </>
          ),
          content: <CaseResult exercise={exercise} result={r} />,
        }))}
      />
    </>
  )
}

function ResultView({ exercise, result }: { exercise: Exercise; result: RunResult }) {
  switch (result.kind) {
    case 'completed':
      return <CompletedResult exercise={exercise} result={result} />
    case 'compile-error':
    case 'timeout':
      return (
        <>
          <p className="verdict verdict--bad">
            <strong>{result.kind === 'timeout' ? 'Time limit exceeded' : 'Your code could not run'}</strong>
          </p>
          <ErrorReport error={result.error} />
          {result.kind === 'compile-error' && result.stdout && (
            <Field label="Printed output">{result.stdout}</Field>
          )}
        </>
      )
    case 'offline':
      return (
        <>
          <p className="verdict verdict--bad">
            <strong>Python did not load</strong>
          </p>
          <p>{result.message}</p>
          <pre className="error-original">{result.original}</pre>
        </>
      )
    case 'cancelled':
      return <p className="console-empty">Run stopped. Run your code again when you are ready.</p>
  }
}

function isFailure(result: RunResult): boolean {
  return result.kind === 'compile-error' || result.kind === 'timeout' || (result.kind === 'completed' && !result.allPassed)
}

interface TestConsoleProps {
  exercise: Exercise
  tab: 'cases' | 'result'
  onTab: (tab: 'cases' | 'result') => void
  phase: RunnerPhase
  result: RunResult | null
  /** The code has changed since `result` was produced. */
  stale: boolean
  onExplain: () => void
}

/** Mount with a `key` per problem. */
export function TestConsole({ exercise, tab, onTab, phase, result, stale, onExplain }: TestConsoleProps) {
  const [selectedCase, setSelectedCase] = useState(0)
  // Each run produces a new object, so use it to reset which case is open.
  const [resultKeys] = useState(() => new WeakMap<RunResult, number>())
  if (result && !resultKeys.has(result)) resultKeys.set(result, Math.random())

  return (
    <Tabs
      variant="bar"
      label="Test console"
      selected={tab === 'cases' ? 0 : 1}
      onSelect={(i) => onTab(i === 0 ? 'cases' : 'result')}
      items={[
        {
          label: (
            <>
              <Icon name="check" /> Test cases
            </>
          ),
          content: (
            <div className="console-body">
              <Tabs
                variant="chips"
                label="Test cases"
                selected={selectedCase}
                onSelect={setSelectedCase}
                items={exercise.tests.map((test, i) => ({
                  label: `Case ${i + 1}`,
                  content: (
                    <div className="case">
                      <Inputs exercise={exercise} args={test.args} />
                      <Field label="Expected answer">{JSON.stringify(test.expected)}</Field>
                    </div>
                  ),
                }))}
              />
            </div>
          ),
        },
        {
          label: (
            <>
              <Icon name="terminal" /> Test result
            </>
          ),
          content: (
            <div className="console-body" aria-live="polite">
              {phase === 'loading-python' ? (
                <p className="console-empty">
                  Loading Python. The first run downloads about 10 MB and can take a moment.
                </p>
              ) : phase === 'running' ? (
                <p className="console-empty">Running your code…</p>
              ) : result ? (
                <>
                  {stale && (
                    <p className="stale-note">
                      You have edited your code since this run. Run it again to check your changes.
                    </p>
                  )}
                  <ResultView key={resultKeys.get(result)} exercise={exercise} result={result} />
                  {!stale && isFailure(result) && (
                    <button type="button" className="btn btn--secondary btn--sm explain-btn" onClick={onExplain}>
                      <Icon name="chat" size={15} /> Ask Claude what went wrong
                    </button>
                  )}
                </>
              ) : (
                <p className="console-empty">Run your code to see the result here.</p>
              )}
            </div>
          ),
        },
      ]}
    />
  )
}

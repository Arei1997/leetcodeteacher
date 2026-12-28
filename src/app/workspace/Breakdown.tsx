import { useMemo, useState } from 'react'
import type { Exercise } from '../../types'
import { CodeTokens } from '../components/CodeTokens'
import { PanelView } from '../components/panels/PanelView'
import { highlightPython } from '../lib/highlight'
import { computeVisualMetrics } from '../lib/visualMetrics'

/** The logic of a problem in plain words and pictures, one step at a time. */
export function Breakdown({ exercise }: { exercise: Exercise }) {
  const { idea, example, steps } = exercise.breakdown
  const [at, setAt] = useState<number | null>(null)
  const [showCode, setShowCode] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const code = useMemo(() => highlightPython(exercise.solution), [exercise.solution])
  const metrics = useMemo(
    () => computeVisualMetrics(steps.map((s) => ({ caption: s.say, lines: s.lines, panels: s.panels ?? [] }))),
    [steps],
  )
  const step = at === null ? undefined : steps[at]
  const last = at === steps.length - 1

  const codeFor = (lines: number[]) => (
    <code className="breakdown-code">
      {lines.map((line) => (
        <span key={line}>
          <CodeTokens tokens={code[line - 1]!} />
        </span>
      ))}
    </code>
  )

  return (
    <section className="breakdown">
      <h2>How it works</h2>
      <p>{idea}</p>

      {at === null || !step ? (
        <div className="breakdown-foot">
          <button type="button" className="btn btn--secondary" onClick={() => setAt(0)}>
            Show me the steps
          </button>
        </div>
      ) : (
        <>
          <p className="breakdown-example">Example: {example}</p>
          {showAll ? (
            <ol>
              {steps.map((s, i) => (
                <li key={i}>
                  {s.say}
                  {showCode && codeFor(s.lines)}
                </li>
              ))}
            </ol>
          ) : (
            <div className="breakdown-step">
              <div role="status">
                <p className="breakdown-example">
                  Step {at + 1} of {steps.length}
                </p>
                <p>{step.say}</p>
                <p className="breakdown-see">{step.see}</p>
              </div>
              {/* Every picture is laid out behind this one, so the buttons never move. */}
              <div className="visual-layers">
                {steps.map(
                  (s, i) =>
                    s.panels && (
                      <div
                        key={i}
                        className={`visual-panel-stack${i === at ? '' : ' visual-sizer'}`}
                        aria-hidden={i !== at}
                      >
                        {s.panels.map((panel, p) => (
                          <PanelView key={p} panel={panel} metrics={metrics} />
                        ))}
                      </div>
                    ),
                )}
              </div>
              {showCode && codeFor(step.lines)}
            </div>
          )}

          <div className="breakdown-foot">
            {!showAll && (
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => (last ? setShowAll(true) : setAt(at + 1))}
              >
                {last ? 'See all the steps' : 'Next step'}
              </button>
            )}
            {!showAll && at > 0 && (
              <button type="button" className="quiet-btn" onClick={() => setAt(at - 1)}>
                Back
              </button>
            )}
            {showAll && (
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => {
                  setShowAll(false)
                  setAt(0)
                }}
              >
                Start again
              </button>
            )}
            <button type="button" className="quiet-btn" aria-pressed={showCode} onClick={() => setShowCode(!showCode)}>
              {showCode ? 'Hide the code' : 'Show the code'}
            </button>
          </div>
        </>
      )}
    </section>
  )
}

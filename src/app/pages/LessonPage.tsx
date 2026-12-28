import { useEffect, useRef, useState } from 'react'
import type { Lesson } from '../../types'
import { Icon, type IconName } from '../components/Icon'
import { TopBar } from '../components/TopBar'
import { claudeLink, type AskContext } from '../lib/askPrompt'
import { exerciseKey, type ProgressState } from '../lib/storage'
import { useAsk } from '../lib/useAsk'
import { pythonRunner } from '../runner/pythonRunner'
import type { RunnerPhase, RunResult } from '../runner/types'
import { AskView } from '../workspace/AskView'
import { CodeEditor } from '../workspace/CodeEditor'
import { LessonView } from '../workspace/LessonView'
import { ProblemView } from '../workspace/ProblemView'
import { Splitter, useSplit } from '../workspace/Splitter'
import { TestConsole } from '../workspace/TestConsole'

interface LessonPageProps {
  lesson: Lesson
  lessonIndex: number
  totalLessons: number
  /** 1-based problem from the URL, or undefined for the lesson itself. */
  problem?: number
  prevLesson?: Lesson
  nextLesson?: Lesson
  progress: ProgressState
  homeLink: string
  lessonLinkFn: (id: string, problem?: number) => string
  onToggleComplete: (lessonId: string, done: boolean) => void
  onQuizSolved: (lessonId: string, blockIndex: number) => void
  onExerciseSolved: (lessonId: string, exKey: string, totalExercises: number) => void
  onDraftChange: (exKey: string, code: string) => void
  onDraftClear: (exKey: string) => void
}

/** `npm run dev` includes a helper that uses this computer's Claude login. The website has none. */
const ASK_IN_APP = import.meta.env.DEV

type MobileView = 'read' | 'code' | 'tests'

const MOBILE_VIEWS: { view: MobileView; label: string; icon: IconName }[] = [
  { view: 'read', label: 'Read', icon: 'book' },
  { view: 'code', label: 'Code', icon: 'code' },
  { view: 'tests', label: 'Tests', icon: 'terminal' },
]

/** The first line that raised an error in a run. */
function findErrorLine(result: RunResult | null): number | null {
  if (result?.kind === 'compile-error') return result.error.line
  if (result?.kind === 'completed') return result.results.find((r) => r.error)?.error?.line ?? null
  return null
}

/** Mount with a `key` per lesson. */
export function LessonPage({
  lesson,
  lessonIndex,
  totalLessons,
  problem,
  prevLesson,
  nextLesson,
  progress,
  homeLink,
  lessonLinkFn,
  onToggleComplete,
  onQuizSolved,
  onExerciseSolved,
  onDraftChange,
  onDraftClear,
}: LessonPageProps) {
  const showProblem = problem !== undefined && problem >= 1 && problem <= lesson.exercises.length
  // While reading the lesson, the editor stays on the problem you had open.
  const [openProblem, setOpenProblem] = useState(0)
  if (showProblem && problem - 1 !== openProblem) setOpenProblem(problem - 1)
  const active = showProblem ? problem - 1 : openProblem
  const exercise = lesson.exercises[active]
  const exKey = exercise ? exerciseKey(lesson.id, active, exercise.functionName) : ''
  const code = progress.drafts[exKey] ?? exercise?.starterCode ?? ''
  const solvedKeys = progress.solvedExercises[lesson.id] ?? []

  const [phase, setPhase] = useState<RunnerPhase>('idle')
  const [runningKey, setRunningKey] = useState('')
  const [runs, setRuns] = useState<Record<string, { result: RunResult; code: string }>>({})
  const [consoleTab, setConsoleTab] = useState<'cases' | 'result'>('cases')
  const [mobileView, setMobileView] = useState<MobileView>('read')
  const [cursor, setCursor] = useState({ line: 1, column: 1 })
  const [confirmReset, setConfirmReset] = useState(false)
  const [showAsk, setShowAsk] = useState(false)
  const chat = useAsk()
  const columns = useSplit('columns', 44)
  const rows = useSplit('rows', 58)
  const runButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => () => pythonRunner.stopActiveRun(), [])

  const busy = phase !== 'idle'
  const run = runs[exKey]
  const stale = run !== undefined && run.code !== code
  const runLabel = phase === 'loading-python' ? 'Loading' : phase === 'running' ? 'Running' : 'Run'

  const runCode = async () => {
    if (busy || !exercise) return
    setRunningKey(exKey)
    setConsoleTab('result')
    setMobileView('tests')
    const result = await pythonRunner.runTests({
      code,
      functionName: exercise.functionName,
      tests: exercise.tests,
      onPhaseChange: setPhase,
    })
    setRuns((prev) => ({ ...prev, [exKey]: { result, code } }))
    if (result.kind === 'completed' && result.allPassed) {
      onExerciseSolved(lesson.id, exKey, lesson.exercises.length)
    }
  }

  const askClaude = (question: string) => {
    const context: AskContext = { lesson, exercise, readingLesson: !showProblem, code, run }
    if (!ASK_IN_APP) {
      window.open(claudeLink(context, question), '_blank', 'noopener')
      return
    }
    setShowAsk(true)
    setMobileView('read')
    void chat.ask(question, context)
  }

  const stop = () => {
    pythonRunner.stopActiveRun()
    // Stop is about to disappear, so keep keyboard users in the same place.
    runButtonRef.current?.focus()
  }

  return (
    <>
      <TopBar
        left={
          <nav className="lesson-nav" aria-label="Lessons">
            <a href={homeLink} className="bar-link">
              <Icon name="list" /> <span className="bar-link-text">Problem list</span>
            </a>
            {prevLesson && (
              <a href={lessonLinkFn(prevLesson.id)} className="bar-link" aria-label={`Previous lesson: ${prevLesson.title}`} title={prevLesson.title}>
                <Icon name="left" />
              </a>
            )}
            {nextLesson && (
              <a href={lessonLinkFn(nextLesson.id)} className="bar-link" aria-label={`Next lesson: ${nextLesson.title}`} title={nextLesson.title}>
                <Icon name="right" />
              </a>
            )}
          </nav>
        }
        center={
          <>
            {exercise && (
              <>
                {busy && (
                  <button type="button" className="run-btn run-btn--stop" onClick={stop}>
                    <Icon name="stop" size={14} /> Stop
                  </button>
                )}
                <button
                  ref={runButtonRef}
                  type="button"
                  className="run-btn"
                  onClick={runCode}
                  aria-disabled={busy}
                  title="Run your code (Ctrl+Enter)"
                >
                  <Icon name="play" size={14} /> {runLabel}
                </button>
              </>
            )}
            <button type="button" className="ask-btn" onClick={() => setShowAsk(true)}>
              <Icon name="chat" /> Ask Claude
            </button>
          </>
        }
        right={
          <span className="lesson-count">
            Lesson {lessonIndex + 1} of {totalLessons}
          </span>
        }
      />

      <main
        id="main-content"
        tabIndex={-1}
        className="workspace"
        data-view={mobileView}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.defaultPrevented) {
            e.preventDefault()
            void runCode()
          }
        }}
      >
        <div className="work-column" style={{ flexBasis: `${columns.percent}%` }}>
          <section className="pane pane--code" aria-label="Code" style={{ flexBasis: `${rows.percent}%` }}>
            <div className="pane-tabs">
              <span className="pane-title">
                <Icon name="code" /> Code
              </span>
              <span className="pane-file">{exercise ? `${exercise.functionName}.py` : ''}</span>
              {exercise &&
                (confirmReset ? (
                  <span className="reset-confirm" role="group" aria-label="Confirm reset">
                    Lose your code?
                    <button
                      type="button"
                      className="btn btn--danger btn--xs"
                      onClick={() => {
                        onDraftClear(exKey)
                        setConfirmReset(false)
                      }}
                    >
                      Reset
                    </button>
                    <button type="button" className="btn btn--ghost btn--xs" onClick={() => setConfirmReset(false)}>
                      Keep it
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Reset to the starter code"
                    title="Reset to the starter code"
                    disabled={code === exercise.starterCode}
                    onClick={() => setConfirmReset(true)}
                  >
                    <Icon name="reset" />
                  </button>
                ))}
            </div>
            {exercise ? (
              <CodeEditor
                key={exKey}
                label={`Python code for ${exercise.title}`}
                value={code}
                errorLine={stale ? null : findErrorLine(run?.result ?? null)}
                onChange={(next) => {
                  setConfirmReset(false)
                  onDraftChange(exKey, next)
                }}
                onCursor={(line, column) => setCursor({ line, column })}
                onRun={() => void runCode()}
                onLeave={() => runButtonRef.current?.focus()}
              />
            ) : (
              <p className="console-empty">This lesson has no problems to code.</p>
            )}
            <div className="status-bar">
              <span>Python 3</span>
              <span>Saved on this device</span>
              <span className="status-cursor">
                Ln {cursor.line}, Col {cursor.column}
              </span>
            </div>
          </section>

          <Splitter direction="rows" label="Resize code and test panels" split={rows} />

          <section className="pane pane--tests" aria-label="Tests">
            {exercise && (
              <TestConsole
                key={exKey}
                exercise={exercise}
                tab={consoleTab}
                onTab={setConsoleTab}
                phase={runningKey === exKey ? phase : 'idle'}
                result={run?.result ?? null}
                stale={stale}
                onExplain={() => askClaude('What went wrong in my code?')}
              />
            )}
          </section>
        </div>

        <Splitter direction="columns" label="Resize code and lesson panels" split={columns} />

        <section className="pane pane--read" aria-label="Lesson and problems">
          <nav className="pane-tabs" aria-label="Lesson and problems">
            <a href={lessonLinkFn(lesson.id)} className="pane-tab" aria-current={!showAsk && !showProblem ? 'page' : undefined} onClick={() => setShowAsk(false)}>
              <Icon name="book" /> Lesson
            </a>
            {lesson.exercises.map((ex, i) => (
              <a
                key={i}
                href={lessonLinkFn(lesson.id, i + 1)}
                className="pane-tab"
                aria-current={!showAsk && showProblem && i === active ? 'page' : undefined}
                onClick={() => setShowAsk(false)}
                title={ex.title}
              >
                <Icon name={solvedKeys.includes(exerciseKey(lesson.id, i, ex.functionName)) ? 'check' : 'file'} />
                Problem {i + 1}
              </a>
            ))}
            <button type="button" className="pane-tab" aria-current={showAsk ? 'page' : undefined} onClick={() => setShowAsk(true)}>
              <Icon name="chat" /> Ask Claude
            </button>
          </nav>
          {showAsk && (
            <AskView
              inApp={ASK_IN_APP}
              suggestions={
                showProblem
                  ? ['Give me a hint', 'Explain the problem more simply', 'What does my code do?']
                  : ['Explain this lesson more simply', 'Give me an everyday example', 'Quiz me on this']
              }
              messages={chat.messages}
              busy={chat.busy}
              error={chat.error}
              onAsk={askClaude}
              onStop={chat.stop}
              onClear={chat.clear}
            />
          )}
          {/* These stay mounted so diagrams, quizzes and scroll position survive switching. */}
          <div className="pane-scroll" hidden={showAsk || showProblem}>
            <LessonView
              lesson={lesson}
              completed={progress.completedLessons.includes(lesson.id)}
              solvedQuizzes={progress.solvedQuizzes[lesson.id] ?? []}
              firstProblemHref={lessonLinkFn(lesson.id, 1)}
              nextLesson={nextLesson && { title: nextLesson.title, href: lessonLinkFn(nextLesson.id) }}
              onToggleComplete={() => onToggleComplete(lesson.id, !progress.completedLessons.includes(lesson.id))}
              onQuizSolved={(i) => onQuizSolved(lesson.id, i)}
            />
          </div>
          {lesson.exercises.map((ex, i) => (
            <div key={i} className="pane-scroll" hidden={showAsk || !showProblem || i !== active}>
              <ProblemView
                exercise={ex}
                number={i + 1}
                solved={solvedKeys.includes(exerciseKey(lesson.id, i, ex.functionName))}
              />
            </div>
          ))}
        </section>
      </main>

      <nav className="mobile-views" aria-label="Panels">
        {MOBILE_VIEWS.map(({ view, label, icon }) => (
          <button key={view} type="button" aria-pressed={mobileView === view} onClick={() => setMobileView(view)}>
            <Icon name={icon} /> {label}
          </button>
        ))}
      </nav>
    </>
  )
}

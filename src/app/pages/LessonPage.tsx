import { useEffect, useRef, useState } from 'react'
import type { Lesson } from '../../types'
import { Icon, type IconName } from '../components/Icon'
import { TopBar } from '../components/TopBar'
import { claudeLink, type AskContext } from '../lib/askPrompt'
import { loadAskPanel, saveAskPanel, type AskPlace } from '../lib/askPlace'
import { exerciseKey, type ProgressState } from '../lib/storage'
import { useAsk } from '../lib/useAsk'
import { useMediaQuery } from '../lib/useMediaQuery'
import { pythonRunner } from '../runner/pythonRunner'
import type { RunnerPhase, RunResult } from '../runner/types'
import { AskDock, AskPlaceButtons, DropPreview } from '../workspace/AskDock'
import { AskView } from '../workspace/AskView'
import { CodeEditor } from '../workspace/CodeEditor'
import { LessonView } from '../workspace/LessonView'
import { ProblemView } from '../workspace/ProblemView'
import { Splitter, useSplit } from '../workspace/Splitter'
import { TestConsole } from '../workspace/TestConsole'
import { useAskDrag } from '../workspace/useAskDrag'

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
  const [askPanel, setAskPanel] = useState(loadAskPanel)
  // Small screens show one pane at a time, so there the panel is always a tab.
  const smallScreen = useMediaQuery('(max-width: 860px)')
  const askPlace = smallScreen ? 'tabs' : askPanel.place
  const showAsk = askPanel.open
  const askInTabs = showAsk && askPlace === 'tabs'
  const chat = useAsk()
  const columns = useSplit('columns', 44)
  const rows = useSplit('rows', 58)
  const askLeft = useSplit('ask-left', 26)
  const askRight = useSplit('ask-right', 74)
  const askBottom = useSplit('ask-bottom', 58)
  const workspaceRef = useRef<HTMLElement>(null)
  const readColumnRef = useRef<HTMLDivElement>(null)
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

  const setShowAsk = (open: boolean) => {
    const next = { ...askPanel, open }
    setAskPanel(next)
    saveAskPanel(next)
  }
  const moveAsk = (place: AskPlace) => {
    const next = { place, open: true }
    setAskPanel(next)
    saveAskPanel(next)
  }
  const { drag, handleProps } = useAskDrag(workspaceRef, readColumnRef, moveAsk)
  const leaveAskTab = () => {
    if (askInTabs) setShowAsk(false)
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

  const askView = (
    <AskView
      inApp={ASK_IN_APP}
      suggestions={
        showProblem
          ? ['Give me a hint', 'Explain the problem more simply', 'What does my code do?']
          : ['Explain this lesson more simply', 'Give me an everyday example', 'Quiz me on this']
      }
      messages={chat.messages}
      draft={chat.draft}
      onDraft={chat.setDraft}
      busy={chat.busy}
      error={chat.error}
      onAsk={askClaude}
      onStop={chat.stop}
      onClear={chat.clear}
    />
  )
  const askDock = (place: AskPlace, size?: number) => (
    <AskDock
      place={place}
      style={size === undefined ? { flex: 1 } : { flex: `0 0 ${size}%` }}
      handleProps={handleProps}
      onMove={moveAsk}
      onClose={() => setShowAsk(false)}
    >
      {askView}
    </AskDock>
  )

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
        ref={workspaceRef}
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
        {showAsk && askPlace === 'left' && (
          <>
            {askDock('left', askLeft.percent)}
            <Splitter direction="columns" label="Resize Ask Claude" split={askLeft} />
          </>
        )}
        <div
          className="work-area"
          style={{ flex: showAsk && askPlace === 'right' ? `0 0 ${askRight.percent}%` : 1 }}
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

          <div className="read-column" ref={readColumnRef}>
            <section
              className="pane pane--read"
              aria-label="Lesson and problems"
              style={{ flex: showAsk && askPlace === 'bottom' ? `0 0 ${askBottom.percent}%` : 1 }}
            >
              <nav className="pane-tabs" aria-label="Lesson and problems">
                <a href={lessonLinkFn(lesson.id)} className="pane-tab" aria-current={!askInTabs && !showProblem ? 'page' : undefined} onClick={leaveAskTab}>
                  <Icon name="book" /> Lesson
                </a>
                {lesson.exercises.map((ex, i) => (
                  <a
                    key={i}
                    href={lessonLinkFn(lesson.id, i + 1)}
                    className="pane-tab"
                    aria-current={!askInTabs && showProblem && i === active ? 'page' : undefined}
                    onClick={leaveAskTab}
                    title={ex.title}
                  >
                    <Icon name={solvedKeys.includes(exerciseKey(lesson.id, i, ex.functionName)) ? 'check' : 'file'} />
                    Problem {i + 1}
                  </a>
                ))}
                {askPlace === 'tabs' && (
                  <button
                    type="button"
                    className="pane-tab ask-handle"
                    aria-current={showAsk ? 'page' : undefined}
                    title={smallScreen ? undefined : 'Drag to move'}
                    onClick={() => setShowAsk(true)}
                    {...(smallScreen ? {} : handleProps)}
                  >
                    <Icon name="chat" /> Ask Claude
                  </button>
                )}
                {askInTabs && !smallScreen && <AskPlaceButtons place="tabs" onMove={moveAsk} />}
              </nav>
              {askInTabs && askView}
              {/* These stay mounted so diagrams, quizzes and scroll position survive switching. */}
              <div className="pane-scroll" hidden={askInTabs || showProblem}>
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
                <div key={i} className="pane-scroll" hidden={askInTabs || !showProblem || i !== active}>
                  <ProblemView
                    exercise={ex}
                    number={i + 1}
                    solved={solvedKeys.includes(exerciseKey(lesson.id, i, ex.functionName))}
                  />
                </div>
              ))}
            </section>
            {showAsk && askPlace === 'bottom' && (
              <>
                <Splitter direction="rows" label="Resize lesson and Ask Claude" split={askBottom} />
                {askDock('bottom')}
              </>
            )}
          </div>
        </div>
        {showAsk && askPlace === 'right' && (
          <>
            <Splitter direction="columns" label="Resize Ask Claude" split={askRight} />
            {askDock('right')}
          </>
        )}
        {drag && <DropPreview drag={drag} />}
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

import type { Exercise, Lesson } from '../../types'
import { Icon } from '../components/Icon'
import { TopBar } from '../components/TopBar'
import { exerciseKey, type ProgressState } from '../lib/storage'
import { Difficulty } from '../workspace/Difficulty'

interface HomePageProps {
  lessons: readonly Lesson[]
  progress: ProgressState
  lessonLinkFn: (id: string, problem?: number) => string
}

const DIFFICULTIES: Exercise['difficulty'][] = ['warm-up', 'easy', 'medium']
const RING_LENGTH = 2 * Math.PI * 52

function Status({ state }: { state: 'done' | 'started' | 'new' }) {
  if (state === 'new') return <span className="row-status" />
  return (
    <span className={`row-status row-status--${state}`}>
      {state === 'done' ? <Icon name="check" /> : <span className="row-dot" />}
      <span className="sr-only">{state === 'done' ? 'Done' : 'Started'}</span>
    </span>
  )
}

export function HomePage({ lessons, progress, lessonLinkFn }: HomePageProps) {
  const problems = lessons.flatMap((lesson) =>
    lesson.exercises.map((exercise, i) => {
      const key = exerciseKey(lesson.id, i, exercise.functionName)
      return {
        lesson,
        exercise,
        number: i + 1,
        solved: progress.solvedExercises[lesson.id]?.includes(key) ?? false,
        started: key in progress.drafts,
      }
    }),
  )
  const solvedCount = problems.filter((p) => p.solved).length
  const isDone = (lesson: Lesson) => progress.completedLessons.includes(lesson.id)

  const next =
    lessons.find((l) => l.id === progress.lastLessonId && !isDone(l)) ??
    lessons.find((l) => !isDone(l)) ??
    lessons[0]

  return (
    <>
      <TopBar left={<span className="brand-name">LeetCode Teacher</span>} />
      <main id="main-content" tabIndex={-1} className="home">
        <div className="home-main">
          <h1>LeetCode from scratch</h1>
          <p className="home-intro">
            Read a lesson, step through its diagrams, then solve its problems in Python. Go in order or open anything.
          </p>

          {lessons.map((lesson, i) => (
            <section key={lesson.id} className="topic" aria-labelledby={`topic-${lesson.id}`}>
              <a className="row row--lesson" href={lessonLinkFn(lesson.id)}>
                <Status
                  state={isDone(lesson) ? 'done' : progress.visitedLessons.includes(lesson.id) ? 'started' : 'new'}
                />
                <span className="row-title">
                  <h2 id={`topic-${lesson.id}`}>
                    {i + 1}. {lesson.title}
                  </h2>
                  <span className="row-note">{lesson.tagline}</span>
                </span>
                <span className="row-meta">{lesson.minutes} min lesson</span>
              </a>
              {problems
                .filter((p) => p.lesson === lesson)
                .map((p) => (
                  <a key={p.number} className="row" href={lessonLinkFn(lesson.id, p.number)}>
                    <Status state={p.solved ? 'done' : p.started ? 'started' : 'new'} />
                    <span className="row-title">{p.exercise.title}</span>
                    <Difficulty value={p.exercise.difficulty} />
                  </a>
                ))}
            </section>
          ))}
        </div>

        <aside className="home-side" aria-label="Your progress">
          <div className="progress-card">
            <svg className="ring" viewBox="0 0 120 120" role="img" aria-label={`${solvedCount} of ${problems.length} problems solved`}>
              <circle cx="60" cy="60" r="52" className="ring-track" />
              {solvedCount > 0 && (
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  className="ring-fill"
                  strokeDasharray={`${(solvedCount / problems.length) * RING_LENGTH} ${RING_LENGTH}`}
                />
              )}
              <text x="60" y="58" className="ring-count">
                {solvedCount}/{problems.length}
              </text>
              <text x="60" y="78" className="ring-label">
                Solved
              </text>
            </svg>
            <dl className="solved-by">
              {DIFFICULTIES.map((difficulty) => {
                const group = problems.filter((p) => p.exercise.difficulty === difficulty)
                return (
                  <div key={difficulty}>
                    <dt>
                      <Difficulty value={difficulty} />
                    </dt>
                    <dd>
                      {group.filter((p) => p.solved).length}/{group.length}
                    </dd>
                  </div>
                )
              })}
            </dl>
          </div>
          {next && (
            <a className="btn btn--primary btn--wide" href={lessonLinkFn(next.id)}>
              {progress.visitedLessons.length > 0 ? 'Continue' : 'Start'}: {next.title}
            </a>
          )}
        </aside>
      </main>
    </>
  )
}

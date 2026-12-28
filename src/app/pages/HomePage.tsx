import type { Lesson } from '../../types'
import { Icon } from '../components/Icon'
import { TopBar } from '../components/TopBar'
import type { ProgressState } from '../lib/storage'

interface HomePageProps {
  lessons: readonly Lesson[]
  progress: ProgressState
  lessonLinkFn: (id: string, problem?: number) => string
}

export function HomePage({ lessons, progress, lessonLinkFn }: HomePageProps) {
  const isDone = (lesson: Lesson) => progress.completedLessons.includes(lesson.id)
  const next = lessons.find((l) => l.id === progress.lastLessonId && !isDone(l)) ?? lessons.find((l) => !isDone(l))

  return (
    <>
      <TopBar left={<span className="brand-name">LeetCode Teacher</span>} />
      <main id="main-content" tabIndex={-1} className="home">
        {next ? (
          <section className="home-next">
            <h1>{next.title}</h1>
            <p>{next.tagline}</p>
            <a className="btn btn--primary btn--lg" href={lessonLinkFn(next.id)}>
              {progress.visitedLessons.includes(next.id) ? 'Carry on' : 'Start'}
            </a>
          </section>
        ) : (
          <section className="home-next">
            <h1>You finished every lesson.</h1>
            <p>Open any of them again to practise.</p>
          </section>
        )}

        <h2>All lessons</h2>
        <ol className="lesson-list">
          {lessons.map((lesson, i) => {
            const solved = progress.solvedExercises[lesson.id]?.length ?? 0
            const state = isDone(lesson) ? 'done' : lesson === next ? 'next' : 'new'
            return (
              <li key={lesson.id}>
                <a href={lessonLinkFn(lesson.id)}>
                  <span className={`lesson-box lesson-box--${state}`} aria-hidden="true">
                    {state === 'done' ? <Icon name="check" size={20} /> : i + 1}
                  </span>
                  <span className="lesson-name">{lesson.title}</span>
                  {state === 'done' ? (
                    <span className="lesson-note">Done</span>
                  ) : (
                    solved > 0 && (
                      <span className="lesson-note">
                        {solved} of {lesson.exercises.length} solved
                      </span>
                    )
                  )}
                </a>
              </li>
            )
          })}
        </ol>
      </main>
    </>
  )
}

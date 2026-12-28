import type { Lesson } from '../../types'
import { TopBar } from '../components/TopBar'
import type { ProgressState } from '../lib/storage'

interface HomePageProps {
  lessons: readonly Lesson[]
  progress: ProgressState
  lessonLinkFn: (id: string, problem?: number) => string
}

/** One lesson to do next. The file list beside it holds the rest. */
export function HomePage({ lessons, progress, lessonLinkFn }: HomePageProps) {
  const isDone = (lesson: Lesson) => progress.completedLessons.includes(lesson.id)
  const next = lessons.find((l) => l.id === progress.lastLessonId && !isDone(l)) ?? lessons.find((l) => !isDone(l))

  return (
    <>
      <TopBar left={<span className="brand-name">LeetCode Teacher</span>} />
      <main id="main-content" tabIndex={-1} className="home">
        {next ? (
          <>
            <h1>{next.title}</h1>
            <p>{next.tagline}</p>
            <a className="btn btn--primary btn--lg" href={lessonLinkFn(next.id)}>
              {progress.visitedLessons.includes(next.id) ? 'Carry on' : 'Start'}
            </a>
          </>
        ) : (
          <>
            <h1>You finished every lesson.</h1>
            <p>Open any of them again to practise.</p>
          </>
        )}
      </main>
      <footer className="status-line">
        {lessons.filter(isDone).length} of {lessons.length} lessons done
      </footer>
    </>
  )
}

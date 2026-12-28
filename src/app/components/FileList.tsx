import type { Lesson } from '../../types'
import type { ProgressState } from '../lib/storage'

interface FileListProps {
  lessons: readonly Lesson[]
  progress: ProgressState
  activeId?: string
  lessonLinkFn: (id: string) => string
}

/** `two-pointers` shows as `two_pointers.py`. */
export const fileName = (lesson: Lesson) => `${lesson.id.replaceAll('-', '_')}.py`

/** Every lesson, shown like the files in a code editor. */
export function FileList({ lessons, progress, activeId, lessonLinkFn }: FileListProps) {
  return (
    <nav className="files" aria-labelledby="files-title">
      <h2 id="files-title">Lessons</h2>
      <ol>
        {lessons.map((lesson) => {
          const done = progress.completedLessons.includes(lesson.id)
          return (
            <li key={lesson.id}>
              <a
                href={lessonLinkFn(lesson.id)}
                className={done ? 'file file--done' : 'file'}
                aria-current={lesson.id === activeId ? 'page' : undefined}
                aria-label={done ? `${lesson.title}, done` : lesson.title}
                title={lesson.title}
              >
                <span className="file-mark">{done ? '✓' : ''}</span>
                {fileName(lesson)}
              </a>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

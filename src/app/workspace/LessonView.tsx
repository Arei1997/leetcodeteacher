import type { Lesson } from '../../types'
import { CodeBlock } from '../components/CodeBlock'
import { QuizBlock } from '../components/QuizBlock'
import { RichText } from '../components/RichText'
import { VisualPlayer } from '../components/VisualPlayer'

interface LessonViewProps {
  lesson: Lesson
  completed: boolean
  solvedQuizzes: readonly number[]
  firstProblemHref: string
  nextLesson?: { title: string; href: string }
  onToggleComplete: () => void
  onQuizSolved: (blockIndex: number) => void
}

export function LessonView({
  lesson,
  completed,
  solvedQuizzes,
  firstProblemHref,
  nextLesson,
  onToggleComplete,
  onQuizSolved,
}: LessonViewProps) {
  return (
    <article className="lesson">
      <header>
        <h1>{lesson.title}</h1>
        <p className="lesson-tagline">{lesson.tagline}</p>
      </header>

      <div className="analogy">
        <RichText text={lesson.analogy} paragraphs />
      </div>

      {lesson.clues.length > 0 && (
        <section>
          <h2>When to use it</h2>
          <ul className="clues">
            {lesson.clues.map((clue, i) => (
              <li key={i}>
                <RichText text={clue} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <h2>How it works</h2>
      {lesson.blocks.map((block, i) => {
        switch (block.kind) {
          case 'text':
            return <RichText key={i} text={block.text} paragraphs />
          case 'tip':
            return (
              <aside key={i} className="tip">
                <h3>{block.title}</h3>
                <RichText text={block.text} paragraphs />
              </aside>
            )
          case 'code':
            return <CodeBlock key={i} code={block.code} caption={block.caption} />
          case 'visual':
            return <VisualPlayer key={i} visual={block.visual} />
          case 'quiz':
            return (
              <QuizBlock
                key={i}
                quiz={block}
                alreadySolved={solvedQuizzes.includes(i)}
                onSolved={() => onQuizSolved(i)}
              />
            )
        }
      })}

      <footer className="lesson-end">
        {lesson.exercises.length > 0 && (
          <a className="btn btn--primary" href={firstProblemHref}>
            Start problem 1
          </a>
        )}
        <button type="button" className="btn btn--secondary" onClick={onToggleComplete}>
          {completed ? 'Mark as not done' : 'Mark lesson as done'}
        </button>
        {nextLesson && (
          <a className="btn btn--ghost" href={nextLesson.href}>
            Next lesson: {nextLesson.title}
          </a>
        )}
      </footer>
    </article>
  )
}

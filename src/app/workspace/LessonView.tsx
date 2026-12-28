import { useRef, useState, type ReactNode } from 'react'
import type { Block, Lesson } from '../../types'
import { CodeBlock } from '../components/CodeBlock'
import { QuizBlock } from '../components/QuizBlock'
import { RichText } from '../components/RichText'
import { VisualPlayer } from '../components/VisualPlayer'
import { loadPlace, savePlace, type Place } from '../lib/place'
import { splitSentences } from '../lib/sentences'
import { TapLesson } from './TapLesson'

interface LessonViewProps {
  lesson: Lesson
  completed: boolean
  solvedQuizzes: readonly number[]
  problemHref: (index: number) => string
  nextLesson?: { title: string; href: string }
  onToggleComplete: () => void
  onQuizSolved: (blockIndex: number) => void
}

/** One sentence per line, so there is never a wall of text. */
function Sentences({ text }: { text: string }) {
  return <RichText text={splitSentences(text).join('\n\n')} paragraphs />
}

export function LessonView({
  lesson,
  completed,
  solvedQuizzes,
  problemHref,
  nextLesson,
  onToggleComplete,
  onQuizSolved,
}: LessonViewProps) {
  const [place, setPlace] = useState(() => loadPlace(lesson.id))
  const topRef = useRef<HTMLDivElement>(null)

  const go = (change: Partial<Place>) => {
    const next = { ...place, ...change }
    setPlace(next)
    savePlace(lesson.id, next)
    // Next and Back swap what is on screen, so start at its top.
    topRef.current?.parentElement?.scrollTo({ top: 0 })
    topRef.current?.focus({ preventScroll: true })
  }

  const showBlock = (block: Block, i: number) => {
    switch (block.kind) {
      case 'text':
        return <Sentences text={block.text} />
      case 'tip':
        return (
          <aside className="tip">
            <h3>{block.title}</h3>
            <Sentences text={block.text} />
          </aside>
        )
      case 'code':
        return <CodeBlock code={block.code} caption={block.caption} />
      case 'visual':
        return <VisualPlayer visual={block.visual} />
      case 'quiz':
        return <QuizBlock quiz={block} alreadySolved={solvedQuizzes.includes(i)} onSolved={() => onQuizSolved(i)} />
    }
  }

  const taps = lesson.taps
  if (taps && place.view === 'tap') {
    const part = Math.min(place.part, taps.length - 1)
    return (
      <div ref={topRef} tabIndex={-1} className="lesson-top">
        <TapLesson
          parts={taps}
          part={part}
          tap={Math.min(place.tap, taps[part]!.steps.length)}
          onMove={(nextPart, tap) => go({ part: nextPart, tap })}
          problemHref={problemHref}
          onReadAll={() => go({ view: 'steps', step: 0 })}
        />
      </div>
    )
  }

  const sections: ReactNode[] = [
    <>
      <h1>{lesson.title}</h1>
      <Sentences text={lesson.analogy} />
    </>,
    ...(lesson.clues.length > 0
      ? [
          <>
            <h2>When to use it</h2>
            <ul className="clues">
              {lesson.clues.map((clue, i) => (
                <li key={i}>
                  <RichText text={clue} />
                </li>
              ))}
            </ul>
          </>,
        ]
      : []),
    ...lesson.blocks.map(showBlock),
  ]
  const showAll = place.view === 'all'
  const step = Math.min(place.step, sections.length - 1)
  // A diagram has its own Next step button, which should stand out more.
  const onDiagram = lesson.blocks[step - (sections.length - lesson.blocks.length)]?.kind === 'visual'
  const atEnd = showAll || step === sections.length - 1

  return (
    <div ref={topRef} tabIndex={-1} className="lesson-top">
      <article className="lesson">
        {!showAll && (
          <p className="lesson-place">
            Part {step + 1} of {sections.length}
          </p>
        )}
        {/* Every part stays mounted, so quizzes and diagrams keep their place. */}
        {sections.map((section, i) => (
          <section key={i} className="lesson-part" hidden={!showAll && i !== step}>
            {section}
          </section>
        ))}

        {!showAll && (
          <div className="lesson-steps">
            {!atEnd && (
              <button
                type="button"
                className={`btn btn--lg ${onDiagram ? 'btn--secondary' : 'btn--primary'}`}
                onClick={() => go({ step: step + 1 })}
              >
                {onDiagram ? 'Next part' : 'Next'}
              </button>
            )}
            {step > 0 && (
              <button type="button" className="quiet-btn" onClick={() => go({ step: step - 1 })}>
                Back
              </button>
            )}
          </div>
        )}

        {atEnd && (
          <footer className="lesson-end">
            {lesson.exercises.length > 0 && (
              <a className="btn btn--primary btn--lg" href={problemHref(0)}>
                Try problem 1
              </a>
            )}
            <button type="button" className="btn btn--secondary btn--lg" onClick={onToggleComplete}>
              {completed ? 'Mark as not done' : 'Mark lesson as done'}
            </button>
            {nextLesson && (
              <a className="quiet-btn" href={nextLesson.href}>
                Next lesson: {nextLesson.title}
              </a>
            )}
          </footer>
        )}

        <div className="tap-more">
          {taps && (
            <button type="button" className="quiet-btn" onClick={() => go({ view: 'tap' })}>
              Back to the tap version
            </button>
          )}
          <button type="button" className="quiet-btn" onClick={() => go({ view: showAll ? 'steps' : 'all' })}>
            {showAll ? 'Show one part at a time' : 'Show the whole lesson'}
          </button>
        </div>
      </article>
    </div>
  )
}

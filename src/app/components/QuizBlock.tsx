import { useState } from 'react'
import type { Block } from '../../types'
import { RichText } from './RichText'

type QuizData = Extract<Block, { kind: 'quiz' }>

interface QuizBlockProps {
  quiz: QuizData
  alreadySolved?: boolean
  onSolved?: () => void
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

export function QuizBlock({ quiz, alreadySolved = false, onSolved }: QuizBlockProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null)
  const [hasSolvedThisSession, setHasSolvedThisSession] = useState(false)

  const selectedOption = selectedIdx !== null ? quiz.options[selectedIdx] : undefined
  const isSolved = alreadySolved || hasSolvedThisSession

  const choose = (idx: number) => {
    setSelectedIdx(idx)
    const opt = quiz.options[idx]
    if (opt?.correct) {
      setHasSolvedThisSession(true)
      onSolved?.()
    }
  }

  const retry = () => {
    setSelectedIdx(null)
  }

  return (
    <section className="quiz-card" aria-label="Quick check quiz">
      <div className="quiz-header">
        <span className="quiz-eyebrow">Quick check</span>
        {isSolved && (
          <span className="status-pill status-pill--good">
            <span aria-hidden="true">✓</span> Answered
          </span>
        )}
      </div>

      <div className="quiz-question">
        <RichText text={quiz.question} />
      </div>

      <div className="quiz-options" role="group" aria-label="Answer choices">
        {quiz.options.map((opt, idx) => {
          const isPicked = selectedIdx === idx
          const letter = OPTION_LETTERS[idx] ?? String(idx + 1)
          let stateClass = ''
          if (isPicked) {
            stateClass = opt.correct ? ' quiz-option--correct' : ' quiz-option--wrong'
          }

          return (
            <button
              key={idx}
              type="button"
              className={`quiz-option${stateClass}`}
              aria-pressed={isPicked}
              onClick={() => choose(idx)}
            >
              <span className="quiz-option-letter" aria-hidden="true">
                {letter}
              </span>
              <span className="quiz-option-text">
                <RichText text={opt.text} />
              </span>
              {isPicked && (
                <span className="quiz-option-status" aria-hidden="true">
                  {opt.correct ? '✓' : '✕'}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {selectedOption && (
        <div
          className={`quiz-feedback ${
            selectedOption.correct ? 'quiz-feedback--correct' : 'quiz-feedback--wrong'
          }`}
          role="status"
          aria-live="polite"
        >
          <div className="quiz-feedback-head">
            <strong>
              {selectedOption.correct ? '✓ Correct' : '✕ Not quite'}
            </strong>
            <button type="button" className="btn btn--ghost btn--xs" onClick={retry}>
              {selectedOption.correct ? 'Reset choice' : 'Try again'}
            </button>
          </div>
          <p className="quiz-feedback-why">
            <RichText text={selectedOption.why} />
          </p>
        </div>
      )}
    </section>
  )
}

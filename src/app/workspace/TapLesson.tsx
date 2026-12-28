import { useEffect, useMemo, useRef, useState } from 'react'
import type { TapPart, TapStep } from '../../types'
import { CodeTokens } from '../components/CodeTokens'
import { highlightPython } from '../lib/highlight'

interface TapLessonProps {
  parts: TapPart[]
  part: number
  /** Equal to the number of steps when the part is finished. */
  tap: number
  onMove: (part: number, tap: number) => void
  problemHref: (part: number) => string
  onReadAll: () => void
}

const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

function say(text: string) {
  if (!canSpeak) return
  speechSynthesis.cancel()
  speechSynthesis.speak(new SpeechSynthesisUtterance(text.replaceAll('>=', ' is at least ').replace(/\[(\w+)\]/g, ', $1')))
}

export function TapLesson({ parts, part, tap, onMove, problemHref, onReadAll }: TapLessonProps) {
  const [voice, setVoice] = useState(false)
  const current = parts[part]!
  const step = current.steps[tap]
  const nextPart = parts[part + 1]
  const doneText = `Done. That was “${current.title}”.`
  const lineOf = (p: number, t: number) => parts[p]?.steps[t]?.ask ?? doneText

  useEffect(() => () => void (canSpeak && speechSynthesis.cancel()), [])

  const move = (p: number, t: number) => {
    onMove(p, t)
    if (voice) say(lineOf(p, t))
  }

  return (
    <article className="tap">
      <div className="tap-top">
        <div className="tap-dots" role="img" aria-label={`${tap} of ${current.steps.length} done`}>
          {current.steps.map((_, i) => (
            <i key={i} className={i < tap ? 'is-done' : i === tap ? 'is-now' : undefined} />
          ))}
        </div>
        {canSpeak && (
          <button
            type="button"
            className="quiet-btn"
            aria-pressed={voice}
            onClick={() => {
              setVoice(!voice)
              if (voice) speechSynthesis.cancel()
              else say(lineOf(part, tap))
            }}
          >
            {voice ? 'Stop reading' : 'Read aloud'}
          </button>
        )}
      </div>

      {step ? (
        <TapCard
          key={`${part}-${tap}`}
          step={step}
          code={current.code}
          onSay={voice ? say : undefined}
          onNext={() => move(part, tap + 1)}
          onBack={tap > 0 ? () => move(part, tap - 1) : undefined}
        />
      ) : (
        <div className="tap-done">
          <h1>{doneText}</h1>
          <p>Now try it in real code, or stop here for today.</p>
          <div className="tap-foot">
            <a className="btn btn--primary btn--lg" href={problemHref(part)}>
              Try problem {part + 1}
            </a>
            {nextPart && (
              <button type="button" className="btn btn--secondary btn--lg" onClick={() => move(part + 1, 0)}>
                Next: {nextPart.title}
              </button>
            )}
            <button type="button" className="quiet-btn" onClick={() => move(part, 0)}>
              Do it again
            </button>
          </div>
        </div>
      )}

      <div className="tap-more">
        {parts.map(
          (p, i) =>
            i !== part &&
            (step || i !== part + 1) && (
              <button key={i} type="button" className="quiet-btn" onClick={() => move(i, 0)}>
                Go to part {i + 1}: {p.title}
              </button>
            ),
        )}
        <button type="button" className="quiet-btn" onClick={onReadAll}>
          Read the full lesson
        </button>
      </div>
    </article>
  )
}

interface TapCardProps {
  step: TapStep
  code: string
  onSay?: (text: string) => void
  onNext: () => void
  onBack?: () => void
}

function TapCard({ step, code, onSay, onNext, onBack }: TapCardProps) {
  const [wrong, setWrong] = useState<number[]>([])
  const [solved, setSolved] = useState(false)
  const [reply, setReply] = useState('')
  const nextRef = useRef<HTMLButtonElement>(null)
  const lines = useMemo(() => (step.kind === 'line' ? highlightPython(code) : []), [step.kind, code])

  useEffect(() => {
    if (solved) nextRef.current?.focus()
  }, [solved])

  const tell = (text: string) => {
    setReply(text)
    onSay?.(text)
  }

  const pick = (i: number) => {
    if (solved) return
    if (step.kind === 'search') {
      // Boxes open in order, the way the code will visit them.
      const due = wrong.length
      if (i !== due) return tell(i < due ? 'You already opened that one.' : `Go left to right. Open box ${due}.`)
    }
    if (i === step.answer) {
      setSolved(true)
      tell(step.yes)
      return
    }
    setWrong((prev) => (prev.includes(i) ? prev : [...prev, i]))
    tell(step.kind === 'search' ? `${step.values[i]} is too small. Next box.` : step.no)
  }

  const stateOf = (i: number) => (solved && i === step.answer ? ' is-right' : wrong.includes(i) ? ' is-wrong' : '')

  return (
    <>
      <h1>{step.ask}</h1>
      <div className="tap-stage">
        {step.kind !== 'line' && step.values && (
          <div className="tap-boxes">
            {step.values.map((value, i) => {
              const numbered = step.kind !== 'boxes' || step.numbered !== false
              const closed = step.kind === 'search' && !wrong.includes(i) && !(solved && i === step.answer)
              return (
                <div key={i} className="tap-cell">
                  {step.kind === 'choice' ? (
                    <span className={`tap-box${step.mark === i ? ' is-marked' : ''}`}>{value}</span>
                  ) : (
                    <button
                      type="button"
                      className={`tap-box${stateOf(i)}`}
                      aria-label={closed ? `Box ${i}, closed` : numbered ? `Box ${i}, holds ${value}` : String(value)}
                      onClick={() => pick(i)}
                    >
                      {closed ? '?' : value}
                    </button>
                  )}
                  {numbered && <span className="tap-index">{i}</span>}
                </div>
              )
            })}
          </div>
        )}
        {step.kind === 'choice' && (
          <div className="tap-options">
            {step.options.map((option, i) => (
              <button key={i} type="button" className={`tap-option${stateOf(i)}`} onClick={() => pick(i)}>
                {option}
              </button>
            ))}
          </div>
        )}
        {step.kind === 'line' && (
          <div className="tap-code">
            {lines.map((tokens, i) => (
              <button key={i} type="button" className={`tap-line${stateOf(i)}`} onClick={() => pick(i)}>
                <CodeTokens tokens={tokens} />
              </button>
            ))}
          </div>
        )}
      </div>
      <p className="tap-reply" role="status">
        {reply}
      </p>
      <div className="tap-foot">
        {solved ? (
          <button ref={nextRef} type="button" className="btn btn--primary btn--lg" onClick={onNext}>
            Next
          </button>
        ) : (
          <button type="button" className="quiet-btn" onClick={() => tell(step.help)}>
            I’m lost
          </button>
        )}
        {onBack && (
          <button type="button" className="quiet-btn" onClick={onBack}>
            Back
          </button>
        )}
      </div>
    </>
  )
}

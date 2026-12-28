import { useEffect, useRef } from 'react'
import { CodeBlock } from '../components/CodeBlock'
import { Icon } from '../components/Icon'
import { RichText } from '../components/RichText'
import { splitReply, type ChatMessage } from '../lib/askPrompt'

interface AskViewProps {
  /** False on the website, where questions open in Claude instead. */
  inApp: boolean
  suggestions: string[]
  messages: readonly ChatMessage[]
  draft: string
  onDraft: (draft: string) => void
  busy: boolean
  error: string | null
  onAsk: (question: string) => void
  onStop: () => void
  onClear: () => void
}

function Message({ message }: { message: ChatMessage }) {
  if (message.from === 'you') return <p className="chat-you">{message.text}</p>
  return (
    <div className="chat-claude">
      {splitReply(message.text).map((part, i) =>
        part.kind === 'code' ? <CodeBlock key={i} code={part.text} /> : <RichText key={i} text={part.text} paragraphs />,
      )}
    </div>
  )
}

export function AskView({ inApp, suggestions, messages, draft, onDraft, busy, error, onAsk, onStop, onClear }: AskViewProps) {
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const logRef = useRef<HTMLDivElement>(null)
  const followRef = useRef(true)

  useEffect(() => {
    // Follow the answer as it grows, unless the reader has scrolled up.
    const log = logRef.current
    if (log && followRef.current) log.scrollTop = log.scrollHeight
  }, [messages, busy, error])

  const send = (question: string) => {
    if (busy || !question.trim()) return
    followRef.current = true
    onAsk(question.trim())
    onDraft('')
    inputRef.current?.focus()
  }

  return (
    <div className="ask">
      <div
        ref={logRef}
        className="ask-log"
        role="log"
        aria-label="Conversation"
        aria-busy={busy}
        onScroll={(e) => {
          const el = e.currentTarget
          followRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40
        }}
      >
        {messages.length === 0 && (
          <div className="ask-intro">
            <h1>Stuck? Ask Claude</h1>
            <p>
              Claude can see this lesson, your code and your last test result.
              {!inApp && ' Your question opens in Claude in a new tab.'}
            </p>
          </div>
        )}
        {messages.map((message, i) => (
          <Message key={i} message={message} />
        ))}
        {busy && messages.at(-1)?.from === 'you' && <p className="ask-thinking">Claude is thinking…</p>}
        {error && (
          <p className="ask-error" role="alert">
            <RichText text={error} />
          </p>
        )}
      </div>

      <div className="ask-suggestions">
        {suggestions.map((s) => (
          <button key={s} type="button" className="btn btn--secondary btn--xs" disabled={busy} onClick={() => send(s)}>
            {s}
          </button>
        ))}
        {messages.length > 0 && (
          <button type="button" className="btn btn--ghost btn--xs ask-clear" onClick={onClear}>
            Clear chat
          </button>
        )}
      </div>

      <form
        className="ask-form"
        onSubmit={(e) => {
          e.preventDefault()
          send(draft)
        }}
      >
        <textarea
          ref={inputRef}
          rows={2}
          value={draft}
          aria-label="Your question"
          placeholder="Ask anything, like “what does range do?”"
          onChange={(e) => onDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              send(draft)
            }
          }}
        />
        {busy ? (
          <button type="button" className="btn btn--secondary" onClick={onStop}>
            <Icon name="stop" size={14} /> Stop
          </button>
        ) : (
          <button type="submit" className="btn btn--primary" disabled={!draft.trim()}>
            Ask {!inApp && <Icon name="external" size={14} />}
          </button>
        )}
      </form>
    </div>
  )
}

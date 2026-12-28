import { useCallback, useEffect, useRef, useState } from 'react'
import { ASK_PATH, buildPrompt, type AskContext, type AskEvent, type ChatMessage } from './askPrompt'

async function* readEvents(response: Response): AsyncGenerator<AskEvent> {
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader()
  let pending = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) return
    const lines = (pending + value).split('\n')
    pending = lines.pop() ?? ''
    for (const line of lines) yield JSON.parse(line) as AskEvent
  }
}

/** A chat with Claude through the helper in `server/askClaude.ts`. */
export function useAsk() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  /** Kept here so moving the panel does not lose a half-typed question. */
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const active = useRef<AbortController | null>(null)

  useEffect(() => () => active.current?.abort(), [])

  const ask = async (question: string, context: AskContext) => {
    if (active.current) return
    const controller = new AbortController()
    active.current = controller
    const asked: ChatMessage[] = [...messages, { from: 'you', text: question }]
    setMessages(asked)
    setError(null)
    setBusy(true)
    try {
      const response = await fetch(ASK_PATH, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: buildPrompt(context, asked) }),
        signal: controller.signal,
      })
      if (!response.ok || !response.body) throw new Error(`The helper answered with ${response.status}.`)
      let reply = ''
      let ended = false
      for await (const event of readEvents(response)) {
        if ('text' in event) {
          reply += event.text
          setMessages([...asked, { from: 'claude', text: reply }])
        } else {
          ended = true
          if ('error' in event) setError(event.error)
        }
      }
      if (!ended) setError('The answer was cut off. Ask again.')
    } catch (cause) {
      if (!controller.signal.aborted) {
        setError(
          cause instanceof TypeError
            ? 'The app’s server is not running. Start it again, then ask again.'
            : cause instanceof Error
              ? cause.message
              : String(cause),
        )
      }
    } finally {
      active.current = null
      setBusy(false)
    }
  }

  const stop = useCallback(() => active.current?.abort(), [])
  const clear = useCallback(() => {
    active.current?.abort()
    setMessages([])
    setError(null)
  }, [])

  return { messages, draft, setDraft, busy, error, ask, stop, clear }
}

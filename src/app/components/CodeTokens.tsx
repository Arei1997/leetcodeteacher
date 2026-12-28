import type { CodeToken } from '../lib/highlight'

export function CodeTokens({ tokens }: { tokens: readonly CodeToken[] }) {
  if (tokens.length === 0) return ' '
  return tokens.map((token, i) =>
    token.className ? (
      <span key={i} className={token.className}>
        {token.text}
      </span>
    ) : (
      token.text
    ),
  )
}

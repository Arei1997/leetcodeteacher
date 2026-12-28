import type { Tone } from '../../types'

export interface ToneInfo {
  symbol: string
  label: string
}

export const TONE_INFO: Record<Tone, ToneInfo> = {
  active: { symbol: '●', label: 'Current' },
  good: { symbol: '✓', label: 'Match' },
  bad: { symbol: '✕', label: 'Rejected' },
  muted: { symbol: '–', label: 'Ruled out' },
}

export function ToneMarker({ tone }: { tone?: Tone }) {
  if (!tone) return null
  const info = TONE_INFO[tone]
  return (
    <span className={`tone-marker tone-marker--${tone}`} aria-label={info.label} title={info.label}>
      <span aria-hidden="true">{info.symbol}</span>
    </span>
  )
}

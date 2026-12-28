import type { Exercise } from '../../types'

const LABELS: Record<Exercise['difficulty'], string> = {
  'warm-up': 'Warm-up',
  easy: 'Easy',
  medium: 'Medium',
}

export function Difficulty({ value }: { value: Exercise['difficulty'] }) {
  return <span className={`difficulty difficulty--${value}`}>{LABELS[value]}</span>
}

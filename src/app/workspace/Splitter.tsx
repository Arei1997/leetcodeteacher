import { useState, type KeyboardEvent, type PointerEvent } from 'react'

const MIN = 20
const MAX = 80

/** A split position in percent that survives reloads. */
export function useSplit(name: string, initial: number) {
  const key = `leetcode-teacher:split:${name}`
  const [percent, setPercent] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(key))
      return saved >= MIN && saved <= MAX ? saved : initial
    } catch {
      return initial
    }
  })
  const update = (next: number) => {
    const clamped = Math.round(Math.min(MAX, Math.max(MIN, next)) * 10) / 10
    setPercent(clamped)
    try {
      localStorage.setItem(key, String(clamped))
    } catch {
      // The layout still works, it just is not remembered.
    }
  }
  return { percent, update, reset: () => update(initial) }
}

interface SplitterProps {
  /** `columns` sits between side-by-side panes, `rows` between stacked ones. */
  direction: 'columns' | 'rows'
  label: string
  split: ReturnType<typeof useSplit>
}

/** Resizes its previous sibling as a share of the parent element. */
export function Splitter({ direction, label, split }: SplitterProps) {
  const columns = direction === 'columns'

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const box = e.currentTarget.parentElement!.getBoundingClientRect()
    split.update(
      columns ? ((e.clientX - box.left) / box.width) * 100 : ((e.clientY - box.top) / box.height) * 100,
    )
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const step = { [columns ? 'ArrowLeft' : 'ArrowUp']: -3, [columns ? 'ArrowRight' : 'ArrowDown']: 3 }[e.key]
    if (step === undefined) return
    e.preventDefault()
    split.update(split.percent + step)
  }

  return (
    <div
      className={`splitter splitter--${direction}`}
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-orientation={columns ? 'vertical' : 'horizontal'}
      aria-valuenow={Math.round(split.percent)}
      aria-valuemin={MIN}
      aria-valuemax={MAX}
      onPointerDown={(e) => {
        e.preventDefault()
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={onPointerMove}
      onKeyDown={onKeyDown}
      onDoubleClick={split.reset}
    />
  )
}

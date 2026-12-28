import { useId, type KeyboardEvent, type ReactNode } from 'react'

export interface TabItem {
  label: ReactNode
  content: ReactNode
}

interface TabsProps {
  label: string
  items: readonly TabItem[]
  selected: number
  onSelect: (index: number) => void
  variant: 'bar' | 'chips'
}

export function Tabs({ label, items, selected, onSelect, variant }: TabsProps) {
  const id = useId()

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (step === undefined) return
    e.preventDefault()
    const next = (selected + step + items.length) % items.length
    onSelect(next)
    e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus()
  }

  return (
    <div className={`tabs tabs--${variant}`}>
      <div className="tabs-list" role="tablist" aria-label={label} onKeyDown={onKeyDown}>
        {items.map((item, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            id={`${id}-tab-${i}`}
            className="tab"
            aria-selected={i === selected}
            aria-controls={`${id}-panel`}
            tabIndex={i === selected ? 0 : -1}
            onClick={() => onSelect(i)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div
        className="tabs-panel"
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={`${id}-tab-${selected}`}
        tabIndex={0}
      >
        {items[selected]?.content}
      </div>
    </div>
  )
}

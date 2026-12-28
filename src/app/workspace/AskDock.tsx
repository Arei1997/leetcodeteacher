import type { CSSProperties, ReactNode } from 'react'
import { Icon, type IconName } from '../components/Icon'
import { ASK_PLACES, type AskPlace } from '../lib/askPlace'
import type { AskDrag, useAskDrag } from './useAskDrag'

const PLACE_ICONS: Record<AskPlace, IconName> = {
  left: 'dockLeft',
  bottom: 'dockBottom',
  right: 'dockRight',
  tabs: 'dockTabs',
}

export function AskPlaceButtons({ place, onMove }: { place: AskPlace; onMove: (place: AskPlace) => void }) {
  return (
    <span className="ask-places" role="group" aria-label="Move Ask Claude">
      {ASK_PLACES.map((option) => (
        <button
          key={option.place}
          type="button"
          className="icon-btn"
          aria-label={option.label}
          aria-pressed={option.place === place}
          title={option.label}
          onClick={() => onMove(option.place)}
        >
          <Icon name={PLACE_ICONS[option.place]} />
        </button>
      ))}
    </span>
  )
}

interface AskDockProps {
  place: AskPlace
  style?: CSSProperties
  handleProps: ReturnType<typeof useAskDrag>['handleProps']
  onMove: (place: AskPlace) => void
  onClose: () => void
  children: ReactNode
}

/** The Ask Claude panel when it sits outside the lesson tabs. */
export function AskDock({ place, style, handleProps, onMove, onClose, children }: AskDockProps) {
  return (
    <section className="pane pane--ask" aria-label="Ask Claude" style={style}>
      <div className="pane-tabs">
        <span className="pane-title ask-handle" title="Drag to move" {...handleProps}>
          <Icon name="chat" /> Ask Claude
        </span>
        <AskPlaceButtons place={place} onMove={onMove} />
        <button type="button" className="icon-btn" aria-label="Close Ask Claude" title="Close" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      {children}
    </section>
  )
}

/** Shows where the panel will land while it is being dragged. */
export function DropPreview({ drag }: { drag: AskDrag }) {
  if (!drag.place) return null
  const { start, end } = drag.read
  const percent = (n: number) => `${n * 100}%`
  const lesson = { left: percent(start), width: percent(end - start) }
  const box: CSSProperties = {
    left: { left: 0, top: 0, bottom: 0, width: '26%' },
    right: { right: 0, top: 0, bottom: 0, width: '26%' },
    bottom: { ...lesson, top: '58%', bottom: 0 },
    tabs: { ...lesson, top: 0, bottom: 0 },
  }[drag.place]
  return (
    <div className="drop-preview" style={box}>
      <span>{ASK_PLACES.find((p) => p.place === drag.place)?.label}</span>
    </div>
  )
}

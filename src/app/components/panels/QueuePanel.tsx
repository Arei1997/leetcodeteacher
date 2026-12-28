import type { Panel } from '../../../types'
import { ToneMarker, TONE_INFO } from '../ToneBadge'

type QueuePanelData = Extract<Panel, { kind: 'queue' }>

interface QueuePanelProps {
  panel: QueuePanelData
}

export function QueuePanel({ panel }: QueuePanelProps) {
  return (
    <div className="panel-card">
      <div className="panel-header">
        <span className="panel-label">{panel.label}</span>
        <span className="panel-meta">
          {panel.items.length === 0
            ? 'empty queue'
            : `${panel.items.length} ${panel.items.length === 1 ? 'item' : 'items'}`}
        </span>
      </div>

      <div className="panel-scroll" role="region" aria-label={`${panel.label} queue diagram`}>
        <div className="queue-track">
          {panel.items.length === 0 ? (
            <div className="panel-empty-inline">Empty queue</div>
          ) : (
            <div className="queue-items" role="list">
              {panel.items.map((item, idx) => {
                const isFront = idx === 0
                const isBack = panel.items.length > 1 && idx === panel.items.length - 1
                const tone = isFront ? panel.frontTone : undefined

                return (
                  <div key={`${idx}-${item}`} role="listitem" className="queue-slot">
                    <div className="queue-badge-row">
                      {isFront && <span className="structure-badge">FRONT</span>}
                      {isBack && <span className="structure-badge structure-badge--muted">BACK</span>}
                    </div>
                    <div
                      className={`queue-item${tone ? ` tone-box tone-box--${tone}` : ''}`}
                      title={tone ? `${item} (${TONE_INFO[tone].label})` : item}
                    >
                      <ToneMarker tone={tone} />
                      <span className="queue-item-value">{item}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

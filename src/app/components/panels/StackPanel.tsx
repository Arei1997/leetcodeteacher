import type { Panel } from '../../../types'
import { ToneMarker, TONE_INFO } from '../ToneBadge'

type StackPanelData = Extract<Panel, { kind: 'stack' }>

interface StackPanelProps {
  panel: StackPanelData
  maxItems?: number
}

export function StackPanel({ panel, maxItems = 0 }: StackPanelProps) {
  const slots = Math.max(maxItems, panel.items.length, 2)
  const bucketMinHeight = Math.min(slots, 8) * 40 + 20

  return (
    <div className="panel-card">
      <div className="panel-header">
        <span className="panel-label">{panel.label}</span>
        <span className="panel-meta">
          {panel.items.length === 0
            ? 'empty stack'
            : `${panel.items.length} ${panel.items.length === 1 ? 'item' : 'items'}`}
        </span>
      </div>

      <div className="stack-stage">
        <div
          className="stack-bucket"
          style={{ minHeight: bucketMinHeight }}
          role="list"
          aria-label={`${panel.label} stack, top item first`}
        >
          {panel.items.length === 0 ? (
            <div className="panel-empty-inline">Empty stack</div>
          ) : (
            // Render last item at the top of the visual stack
            [...panel.items].reverse().map((item, revIdx) => {
              const isTop = revIdx === 0
              const tone = isTop ? panel.topTone : undefined
              return (
                <div
                  key={`${panel.items.length - 1 - revIdx}-${item}`}
                  role="listitem"
                  className={`stack-item${isTop ? ' stack-item--top' : ''}${
                    tone ? ` tone-box tone-box--${tone}` : ''
                  }`}
                  title={tone ? `${item} (${TONE_INFO[tone].label})` : item}
                >
                  <span className="stack-item-value">{item}</span>
                  <span className="stack-item-right">
                    {isTop && <span className="structure-badge">TOP</span>}
                    <ToneMarker tone={tone} />
                  </span>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}

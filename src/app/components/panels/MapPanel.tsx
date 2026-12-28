import type { Panel } from '../../../types'
import { ToneMarker, TONE_INFO } from '../ToneBadge'

type MapPanelData = Extract<Panel, { kind: 'map' }>

interface MapPanelProps {
  panel: MapPanelData
  maxEntries?: number
}

export function MapPanel({ panel, maxEntries = 0 }: MapPanelProps) {
  const minBodyHeight = maxEntries > 0 ? Math.min(maxEntries, 8) * 38 : 48

  return (
    <div className="panel-card">
      <div className="panel-header">
        <span className="panel-label">{panel.label}</span>
        <span className="panel-meta">
          {panel.entries.length === 0
            ? 'empty map'
            : `${panel.entries.length} ${panel.entries.length === 1 ? 'entry' : 'entries'}`}
        </span>
      </div>

      <div className="map-body" style={{ minHeight: minBodyHeight }}>
        {panel.entries.length === 0 ? (
          <div className="panel-empty-inline">Empty map {'{}'}</div>
        ) : (
          <div className="map-list" role="list" aria-label={`${panel.label} key-value map`}>
            {panel.entries.map((entry, idx) => (
              <div
                key={`${entry.key}-${idx}`}
                role="listitem"
                className={`map-row${entry.tone ? ` tone-box tone-box--${entry.tone}` : ''}`}
                title={entry.tone ? `${entry.key} → ${entry.value} (${TONE_INFO[entry.tone].label})` : undefined}
              >
                <span className="map-key">{entry.key}</span>
                <span className="map-arrow" aria-hidden="true">
                  →
                </span>
                <span className="map-value">{entry.value}</span>
                <ToneMarker tone={entry.tone} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

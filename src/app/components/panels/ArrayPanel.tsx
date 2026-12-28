import type { Panel } from '../../../types'
import type { ArrayMetrics } from '../../lib/visualMetrics'
import { ToneMarker, TONE_INFO } from '../ToneBadge'

type ArrayPanelData = Extract<Panel, { kind: 'array' }>

interface ArrayPanelProps {
  panel: ArrayPanelData
  metrics?: ArrayMetrics
}

export function ArrayPanel({ panel, metrics }: ArrayPanelProps) {
  const { values, tones = {}, pointers = [], window: win } = panel
  const maxPtrs = Math.max(metrics?.maxPointersAtAnyIndex ?? 0, 0)
  const reserveWindow = Boolean(metrics?.hasAnyWindow || win)
  const cellWidth = metrics?.maxCellWidth ?? 56

  // Group pointers by index so pointers sharing an index stack cleanly without overlap.
  const pointersByIndex = new Map<number, string[]>()
  const beforePointers: { name: string; index: number }[] = []
  const afterPointers: { name: string; index: number }[] = []

  for (const ptr of pointers) {
    if (ptr.index < 0) {
      beforePointers.push(ptr)
    } else if (ptr.index >= values.length) {
      afterPointers.push(ptr)
    } else {
      const list = pointersByIndex.get(ptr.index) ?? []
      list.push(ptr.name)
      pointersByIndex.set(ptr.index, list)
    }
  }

  const pointerTrackMinH = maxPtrs > 0 ? maxPtrs * 24 + 16 : 0
  const hasWindow =
    win !== undefined && values.length > 0 && win.start <= win.end && win.end >= 0 && win.start < values.length
  const clampedStart = hasWindow && win ? Math.max(0, win.start) : 0
  const clampedEnd = hasWindow && win ? Math.min(values.length - 1, win.end) : -1

  return (
    <div className="panel-card">
      <div className="panel-header">
        <span className="panel-label">{panel.label}</span>
        <span className="panel-meta">
          {values.length === 0 ? 'empty list' : `${values.length} ${values.length === 1 ? 'item' : 'items'}`}
        </span>
      </div>

      <div className="panel-scroll" role="region" aria-label={`${panel.label} array diagram`}>
        {values.length === 0 ? (
          <div className="panel-empty-box">
            {pointers.length > 0 && (
              <div className="array-overflow-pointers">
                {pointers.map((p, i) => (
                  <span key={`${p.name}-${i}`} className="pointer-pill">
                    {p.name} = {p.index}
                  </span>
                ))}
              </div>
            )}
            <span className="panel-empty-text">Empty list []</span>
          </div>
        ) : (
          <div className="array-stage">
            {beforePointers.length > 0 && (
              <div className="array-oob array-oob--left" style={{ paddingTop: pointerTrackMinH > 0 ? 0 : undefined }}>
                <div className="array-pointer-slot" style={{ minHeight: pointerTrackMinH || undefined }}>
                  {beforePointers.map((p, i) => (
                    <span key={`${p.name}-${i}`} className="pointer-pill pointer-pill--oob">
                      {p.name} ({p.index})
                    </span>
                  ))}
                  <span className="pointer-arrow pointer-arrow--oob" aria-hidden="true">
                    ↓
                  </span>
                </div>
                <div className="array-oob-spacer" aria-hidden="true">
                  …
                </div>
              </div>
            )}

            <div className="array-grid-wrap">
              <div
                className="array-columns"
                style={{
                  gridTemplateColumns: `repeat(${values.length}, minmax(${cellWidth}px, auto))`,
                }}
              >
                {values.map((val, idx) => {
                  const tone = tones[idx]
                  const ptrNames = pointersByIndex.get(idx) ?? []
                  const inWindow = hasWindow && idx >= clampedStart && idx <= clampedEnd
                  const isWinStart = hasWindow && idx === clampedStart
                  const isWinEnd = hasWindow && idx === clampedEnd
                  const valText = String(val)

                  return (
                    <div
                      key={idx}
                      className={`array-col${inWindow ? ' array-col--in-window' : ''}${
                        isWinStart ? ' array-col--win-start' : ''
                      }${isWinEnd ? ' array-col--win-end' : ''}`}
                    >
                      {pointerTrackMinH > 0 && (
                        <div className="array-pointer-slot" style={{ minHeight: pointerTrackMinH }}>
                          {ptrNames.length > 0 && (
                            <>
                              <div className="pointer-stack">
                                {ptrNames.map((name, pIdx) => (
                                  <span key={`${name}-${pIdx}`} className="pointer-pill">
                                    {name}
                                  </span>
                                ))}
                              </div>
                              <span className="pointer-arrow" aria-hidden="true">
                                ↓
                              </span>
                            </>
                          )}
                        </div>
                      )}

                      <div
                        className={`array-cell${tone ? ` tone-box tone-box--${tone}` : ''}`}
                        title={
                          tone
                            ? `Index ${idx}: ${valText} (${TONE_INFO[tone].label})`
                            : `Index ${idx}: ${valText}`
                        }
                      >
                        <ToneMarker tone={tone} />
                        <span className="array-cell-value">{valText}</span>
                      </div>

                      <div className="array-index" aria-label={`index ${idx}`}>
                        {idx}
                      </div>
                    </div>
                  )
                })}
              </div>

              {reserveWindow && (
                <div
                  className="array-window-track"
                  style={{
                    gridTemplateColumns: `repeat(${values.length}, minmax(${cellWidth}px, auto))`,
                  }}
                >
                  {hasWindow && win ? (
                    <div
                      className="array-window-bracket"
                      style={{
                        gridColumn: `${clampedStart + 1} / ${clampedEnd + 2}`,
                      }}
                      aria-label={`Window from index ${win.start} to ${win.end}`}
                    >
                      <div className="array-window-line" aria-hidden="true" />
                      <span className="array-window-label">
                        window [{win.start}..{win.end}]
                      </span>
                    </div>
                  ) : win && win.start > win.end ? (
                    <div className="array-window-empty" style={{ gridColumn: `1 / ${values.length + 1}` }}>
                      window empty
                    </div>
                  ) : null}
                </div>
              )}
            </div>

            {afterPointers.length > 0 && (
              <div className="array-oob array-oob--right">
                <div className="array-pointer-slot" style={{ minHeight: pointerTrackMinH || undefined }}>
                  {afterPointers.map((p, i) => (
                    <span key={`${p.name}-${i}`} className="pointer-pill pointer-pill--oob">
                      {p.name} ({p.index})
                    </span>
                  ))}
                  <span className="pointer-arrow pointer-arrow--oob" aria-hidden="true">
                    ↓
                  </span>
                </div>
                <div className="array-oob-spacer" aria-hidden="true">
                  …
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

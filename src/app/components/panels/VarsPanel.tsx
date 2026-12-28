import type { Panel } from '../../../types'

type VarsPanelData = Extract<Panel, { kind: 'vars' }>

interface VarsPanelProps {
  panel: VarsPanelData
  prevVars?: Record<string, string>
}

export function VarsPanel({ panel, prevVars }: VarsPanelProps) {
  return (
    <div className="panel-card panel-card--vars">
      <div className="panel-header">
        <span className="panel-label">{panel.label}</span>
      </div>

      {panel.vars.length === 0 ? (
        <div className="panel-empty-inline">No variables yet</div>
      ) : (
        <div className="vars-list" role="list" aria-label={`${panel.label} variables`}>
          {panel.vars.map((v) => {
            const changed = prevVars !== undefined && prevVars[v.name] !== undefined && prevVars[v.name] !== v.value
            return (
              <div
                key={v.name}
                role="listitem"
                className={`var-pill${changed ? ' var-pill--changed' : ''}`}
              >
                <span className="var-name">{v.name}</span>
                <span className="var-eq" aria-hidden="true">
                  =
                </span>
                <span className="var-value">{v.value}</span>
                {changed && <span className="sr-only"> (updated)</span>}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

import type { Panel, Tone } from '../../../types'
import { describeTree } from '../../lib/describePanel'
import { layoutBinaryTree } from '../../lib/treeLayout'
import { TONE_INFO } from '../ToneBadge'

type TreePanelData = Extract<Panel, { kind: 'tree' }>

interface TreePanelProps {
  panel: TreePanelData
  minHeight?: number
}

function truncate(val: string, maxChars: number): string {
  if (val.length <= maxChars) return val
  return `${val.slice(0, maxChars - 1)}…`
}

function toneStrokeDash(tone?: Tone): string | undefined {
  if (tone === 'bad') return '5 3'
  if (tone === 'muted') return '2 3'
  return undefined
}

export function TreePanel({ panel, minHeight = 110 }: TreePanelProps) {
  const layout = layoutBinaryTree(panel.rootId, panel.nodes)
  const containerMinH = Math.max(minHeight, layout.height)

  return (
    <div className="panel-card">
      <div className="panel-header">
        <span className="panel-label">{panel.label}</span>
        <span className="panel-meta">
          {layout.isEmpty
            ? 'empty tree'
            : `${layout.nodes.length} ${layout.nodes.length === 1 ? 'node' : 'nodes'}`}
        </span>
      </div>

      <div
        className="panel-scroll tree-scroll"
        style={{ minHeight: containerMinH }}
        role="region"
        aria-label={`${panel.label} binary tree diagram`}
      >
        {layout.isEmpty ? (
          <div className="panel-empty-inline">Empty tree (root = None)</div>
        ) : (
          <svg
            className="diagram-svg"
            width={layout.width}
            height={layout.height}
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            role="img"
            aria-label={`${panel.label}: ${describeTree(panel)}`}
          >
            {/* Edges underneath nodes */}
            {layout.edges.map((edge) => (
              <line
                key={`${edge.fromId}-${edge.toId}-${edge.side}`}
                x1={edge.x1}
                y1={edge.y1}
                x2={edge.x2}
                y2={edge.y2}
                className="svg-tree-edge"
              />
            ))}

            {/* Nodes */}
            {layout.nodes.map((node) => {
              const tone = node.tone
              const toneClass = tone ? ` svg-node--${tone}` : ''
              const rx = node.width <= node.height + 6 ? node.height / 2 : 14
              const label = truncate(node.value, 12)

              return (
                <g key={node.id} className="svg-node-group">
                  <title>{tone ? `${node.value} (${TONE_INFO[tone].label})` : node.value}</title>
                  <rect
                    x={node.x - node.width / 2}
                    y={node.y - node.height / 2}
                    width={node.width}
                    height={node.height}
                    rx={rx}
                    className={`svg-node-rect${toneClass}`}
                    strokeDasharray={toneStrokeDash(tone)}
                  />
                  <text x={node.x} y={node.y} className="svg-node-text">
                    {label}
                  </text>
                  {tone && (
                    <g transform={`translate(${node.x + node.width / 2 - 4}, ${node.y - node.height / 2 + 4})`}>
                      <circle r={8} className={`svg-tone-badge svg-tone-badge--${tone}`} />
                      <text y={0.5} className="svg-tone-symbol">
                        {TONE_INFO[tone].symbol}
                      </text>
                    </g>
                  )}
                </g>
              )
            })}
          </svg>
        )}
      </div>
    </div>
  )
}

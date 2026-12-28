import { useId } from 'react'
import type { Panel, Tone } from '../../../types'
import { describeLinkedList } from '../../lib/describePanel'
import { TONE_INFO } from '../ToneBadge'

type LinkedListPanelData = Extract<Panel, { kind: 'linked-list' }>

interface LinkedListPanelProps {
  panel: LinkedListPanelData
  maxPointersPerNode?: number
  reserveBackArc?: boolean
  reserveJumpArc?: boolean
}

function truncateLabel(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text
  return `${text.slice(0, Math.max(1, maxChars - 1))}…`
}

function toneStrokeDash(tone?: Tone): string | undefined {
  if (tone === 'bad') return '5 3'
  if (tone === 'muted') return '2 3'
  return undefined
}

export function LinkedListPanel({
  panel,
  maxPointersPerNode = 0,
  reserveBackArc = false,
  reserveJumpArc = false,
}: LinkedListPanelProps) {
  const uid = useId().replace(/:/g, '')
  const arrowId = `ll-arrow-${uid}`
  const backArrowId = `ll-back-arrow-${uid}`

  const { nodes, pointers = [] } = panel

  // Group pointers by target nodeId (or '__null__')
  const pointersByTarget = new Map<string, string[]>()
  for (const ptr of pointers) {
    const key = ptr.nodeId ?? '__null__'
    const list = pointersByTarget.get(key) ?? []
    list.push(ptr.name)
    pointersByTarget.set(key, list)
  }

  let frameMaxPtrs = 0
  for (const list of pointersByTarget.values()) {
    if (list.length > frameMaxPtrs) frameMaxPtrs = list.length
  }
  const ptrRows = Math.max(maxPointersPerNode, frameMaxPtrs)

  const NODE_H = 44
  const PTR_CELL_W = 24
  const GAP_X = 48
  const PAD_X = 24
  const NULL_W = 54
  const NULL_H = 30
  const PTR_ROW_H = 24
  const topZone = ptrRows > 0 ? ptrRows * PTR_ROW_H + 26 : 18

  // Compute variable width per node so long values stay readable
  const nodeBoxes = nodes.map((n) => {
    const displayText = truncateLabel(n.value, 14)
    const valW = Math.max(46, Math.min(132, Math.ceil(displayText.length * 8.5 + 18)))
    const totalW = valW + PTR_CELL_W
    return { node: n, displayText, valW, totalW, x: 0 }
  })

  let cursorX = PAD_X
  for (const box of nodeBoxes) {
    box.x = cursorX
    cursorX += box.totalW + GAP_X
  }

  const idxById = new Map<string, number>()
  nodeBoxes.forEach((b, idx) => idxById.set(b.node.id, idx))

  // Inspect edges to compute required bottom clearance
  let hasInlineNullStub = false
  let maxArcDepth = 0

  nodeBoxes.forEach((box, i) => {
    const nextId = box.node.next
    if (nextId === null) {
      if (i < nodeBoxes.length - 1) {
        hasInlineNullStub = true
      }
      return
    }
    const targetIdx = idxById.get(nextId)
    if (targetIdx === undefined) return
    if (targetIdx === i) {
      maxArcDepth = Math.max(maxArcDepth, 46)
    } else if (targetIdx < i) {
      const span = i - targetIdx
      maxArcDepth = Math.max(maxArcDepth, 36 + span * 16)
    } else if (targetIdx > i + 1) {
      const span = targetIdx - i
      maxArcDepth = Math.max(maxArcDepth, 32 + span * 14)
    }
  })

  if (reserveBackArc) maxArcDepth = Math.max(maxArcDepth, 54)
  if (reserveJumpArc) maxArcDepth = Math.max(maxArcDepth, 46)
  if (hasInlineNullStub) maxArcDepth = Math.max(maxArcDepth, 46)

  const nodeY = topZone
  const bottomZone = Math.max(24, maxArcDepth + 20)
  const svgHeight = nodeY + NODE_H + bottomZone

  const hasNullPointers = (pointersByTarget.get('__null__')?.length ?? 0) > 0
  const lastNodeIsNull = nodeBoxes.length > 0 && nodeBoxes[nodeBoxes.length - 1]!.node.next === null
  const showTerminalNull = nodeBoxes.length === 0 || lastNodeIsNull || hasNullPointers

  const nullX = nodeBoxes.length === 0 ? PAD_X + 20 : cursorX
  const nullY = nodeY + (NODE_H - NULL_H) / 2
  const svgWidth = Math.max(240, showTerminalNull ? nullX + NULL_W + PAD_X : cursorX - GAP_X + PAD_X)

  return (
    <div className="panel-card">
      <div className="panel-header">
        <span className="panel-label">{panel.label}</span>
        <span className="panel-meta">
          {nodes.length === 0 ? 'empty list' : `${nodes.length} ${nodes.length === 1 ? 'node' : 'nodes'}`}
        </span>
      </div>

      <div className="panel-scroll" role="region" aria-label={`${panel.label} linked list diagram`}>
        <svg
          className="diagram-svg"
          width={svgWidth}
          height={svgHeight}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          role="img"
          aria-label={`${panel.label}: ${describeLinkedList(panel)}`}
        >
          <defs>
            <marker
              id={arrowId}
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" className="svg-arrow-head" />
            </marker>
            <marker
              id={backArrowId}
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" className="svg-arrow-head svg-arrow-head--back" />
            </marker>
          </defs>

          {/* Edges following each node's next pointer */}
          {nodeBoxes.map((box, i) => {
            const nextId = box.node.next
            const dotX = box.x + box.valW + PTR_CELL_W / 2
            const dotY = nodeY + NODE_H / 2

            if (nextId === null) {
              // Last node points straight to terminal null pill
              if (i === nodeBoxes.length - 1) {
                return (
                  <g key={`edge-${box.node.id}`}>
                    <line
                      x1={dotX + 3}
                      y1={dotY}
                      x2={nullX - 4}
                      y2={dotY}
                      className="svg-edge"
                      markerEnd={`url(#${arrowId})`}
                    />
                  </g>
                )
              }
              // Non-last node pointing to null (e.g. during reversal): compact downward null badge
              const stubY = nodeY + NODE_H + 20
              return (
                <g key={`edge-${box.node.id}`}>
                  <path
                    d={`M ${dotX} ${dotY + 3} L ${dotX} ${stubY - 4}`}
                    className="svg-edge"
                    fill="none"
                    markerEnd={`url(#${arrowId})`}
                  />
                  <rect
                    x={dotX - 20}
                    y={stubY}
                    width={40}
                    height={20}
                    rx={6}
                    className="svg-null-box"
                  />
                  <text x={dotX} y={stubY + 10} className="svg-null-text svg-null-text--sm">
                    null
                  </text>
                </g>
              )
            }

            const targetIdx = idxById.get(nextId)
            if (targetIdx === undefined) return null
            const target = nodeBoxes[targetIdx]!

            // Straight forward arrow to immediate right neighbor
            if (targetIdx === i + 1) {
              return (
                <line
                  key={`edge-${box.node.id}`}
                  x1={dotX + 3}
                  y1={dotY}
                  x2={target.x - 4}
                  y2={dotY}
                  className="svg-edge"
                  markerEnd={`url(#${arrowId})`}
                />
              )
            }

            // Self-loop
            if (targetIdx === i) {
              const targetX = box.x + box.valW / 2
              const loopY = nodeY + NODE_H + 34
              return (
                <path
                  key={`edge-${box.node.id}`}
                  d={`M ${dotX} ${dotY + 3} C ${dotX + 18} ${loopY}, ${targetX - 18} ${loopY}, ${targetX} ${nodeY + NODE_H + 4}`}
                  className="svg-edge svg-edge--back"
                  fill="none"
                  markerEnd={`url(#${backArrowId})`}
                />
              )
            }

            // Backward arrow (e.g. reversed link or cycle)
            if (targetIdx < i) {
              const span = i - targetIdx
              const arcY = nodeY + NODE_H + 24 + span * 16
              const targetX = target.x + target.valW / 2
              return (
                <path
                  key={`edge-${box.node.id}`}
                  d={`M ${dotX} ${dotY + 3} C ${dotX} ${arcY}, ${targetX} ${arcY}, ${targetX} ${nodeY + NODE_H + 4}`}
                  className="svg-edge svg-edge--back"
                  fill="none"
                  markerEnd={`url(#${backArrowId})`}
                />
              )
            }

            // Forward jump arrow (skipping over intermediate nodes)
            const span = targetIdx - i
            const arcY = nodeY + NODE_H + 20 + span * 14
            const targetX = target.x + target.valW / 2
            return (
              <path
                key={`edge-${box.node.id}`}
                d={`M ${dotX} ${dotY + 3} C ${dotX} ${arcY}, ${targetX} ${arcY}, ${targetX} ${nodeY + NODE_H + 4}`}
                className="svg-edge"
                fill="none"
                markerEnd={`url(#${arrowId})`}
              />
            )
          })}

          {/* Nodes */}
          {nodeBoxes.map((box) => {
            const tone = box.node.tone
            const toneClass = tone ? ` svg-node--${tone}` : ''
            const ptrX = box.x + box.valW + PTR_CELL_W / 2
            const centerY = nodeY + NODE_H / 2
            const ptrNames = pointersByTarget.get(box.node.id) ?? []
            const anchorX = box.x + box.totalW / 2

            return (
              <g key={box.node.id} className="svg-node-group">
                <title>
                  {tone ? `${box.node.value} (${TONE_INFO[tone].label})` : box.node.value}
                </title>
                <rect
                  x={box.x}
                  y={nodeY}
                  width={box.totalW}
                  height={NODE_H}
                  rx={10}
                  className={`svg-node-rect${toneClass}`}
                  strokeDasharray={toneStrokeDash(tone)}
                />
                {/* Divider between value and pointer dot */}
                <line
                  x1={box.x + box.valW}
                  y1={nodeY + 4}
                  x2={box.x + box.valW}
                  y2={nodeY + NODE_H - 4}
                  className="svg-node-divider"
                />
                <text x={box.x + box.valW / 2} y={centerY} className="svg-node-text">
                  {box.displayText}
                </text>
                <circle cx={ptrX} cy={centerY} r={3.5} className="svg-ptr-dot" />

                {tone && (
                  <g transform={`translate(${box.x + box.totalW - 6}, ${nodeY + 4})`}>
                    <circle r={8} className={`svg-tone-badge svg-tone-badge--${tone}`} />
                    <text y={0.5} className="svg-tone-symbol">
                      {TONE_INFO[tone].symbol}
                    </text>
                  </g>
                )}

                {/* Stacked pointers above this node */}
                {ptrNames.length > 0 && (
                  <g>
                    <line
                      x1={anchorX}
                      y1={nodeY - 16}
                      x2={anchorX}
                      y2={nodeY - 4}
                      className="svg-pointer-stem"
                      markerEnd={`url(#${arrowId})`}
                    />
                    {ptrNames.map((name, idx) => {
                      const pillW = Math.max(38, name.length * 7.6 + 14)
                      const pillY = nodeY - 18 - (idx + 1) * PTR_ROW_H + 2
                      return (
                        <g key={`${name}-${idx}`}>
                          <rect
                            x={anchorX - pillW / 2}
                            y={pillY}
                            width={pillW}
                            height={20}
                            rx={10}
                            className="svg-pointer-pill"
                          />
                          <text x={anchorX} y={pillY + 10.5} className="svg-pointer-text">
                            {name}
                          </text>
                        </g>
                      )
                    })}
                  </g>
                )}
              </g>
            )
          })}

          {/* Terminal null target box + any null pointers */}
          {showTerminalNull && (
            <g>
              <rect
                x={nullX}
                y={nullY}
                width={NULL_W}
                height={NULL_H}
                rx={8}
                className="svg-null-box"
              />
              <text x={nullX + NULL_W / 2} y={nullY + NULL_H / 2} className="svg-null-text">
                null
              </text>

              {(pointersByTarget.get('__null__') ?? []).length > 0 && (
                <g>
                  <line
                    x1={nullX + NULL_W / 2}
                    y1={nullY - 14}
                    x2={nullX + NULL_W / 2}
                    y2={nullY - 3}
                    className="svg-pointer-stem"
                    markerEnd={`url(#${arrowId})`}
                  />
                  {(pointersByTarget.get('__null__') ?? []).map((name, idx) => {
                    const pillW = Math.max(38, name.length * 7.6 + 14)
                    const pillY = nullY - 16 - (idx + 1) * PTR_ROW_H + 2
                    return (
                      <g key={`${name}-${idx}`}>
                        <rect
                          x={nullX + NULL_W / 2 - pillW / 2}
                          y={pillY}
                          width={pillW}
                          height={20}
                          rx={10}
                          className="svg-pointer-pill"
                        />
                        <text x={nullX + NULL_W / 2} y={pillY + 10.5} className="svg-pointer-text">
                          {name}
                        </text>
                      </g>
                    )
                  })}
                </g>
              )}
            </g>
          )}
        </svg>
      </div>
    </div>
  )
}

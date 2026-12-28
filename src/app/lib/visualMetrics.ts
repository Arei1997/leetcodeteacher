import type { Frame, Panel } from '../../types'
import { layoutBinaryTree } from './treeLayout'

export interface ArrayMetrics {
  maxPointersAtAnyIndex: number
  hasAnyWindow: boolean
  maxCellWidth: number
}

export interface PanelMetrics {
  array?: ArrayMetrics
  mapMaxEntries?: number
  stackMaxItems?: number
  queueMaxItems?: number
  linkedListMaxPointersPerNode?: number
  linkedListHasBackArc?: boolean
  linkedListHasJumpArc?: boolean
  treeMaxHeight?: number
  varsMaxCount?: number
}

export interface VisualMetrics {
  byKey: Record<string, PanelMetrics>
}

export function panelMetricKey(panel: Pick<Panel, 'kind' | 'label'>): string {
  return `${panel.kind}::${panel.label}`
}

/**
 * Inspects every frame of a Visual so each panel can reserve consistent vertical
 * space across steps, preventing distracting layout jumps while stepping.
 */
export function computeVisualMetrics(frames: readonly Frame[]): VisualMetrics {
  const byKey: Record<string, PanelMetrics> = {}

  for (const frame of frames) {
    for (const panel of frame.panels) {
      const key = panelMetricKey(panel)
      const current: PanelMetrics = byKey[key] ?? {}

      switch (panel.kind) {
        case 'array': {
          const prev = current.array ?? {
            maxPointersAtAnyIndex: 0,
            hasAnyWindow: false,
            maxCellWidth: 52,
          }
          const counts = new Map<number, number>()
          for (const ptr of panel.pointers ?? []) {
            counts.set(ptr.index, (counts.get(ptr.index) ?? 0) + 1)
          }
          let frameMaxPtrs = 0
          for (const c of counts.values()) {
            if (c > frameMaxPtrs) frameMaxPtrs = c
          }
          let frameCellW = prev.maxCellWidth
          for (const v of panel.values) {
            const len = String(v).length
            const needed = Math.min(132, Math.max(52, len * 9 + 24))
            if (needed > frameCellW) frameCellW = needed
          }
          current.array = {
            maxPointersAtAnyIndex: Math.max(prev.maxPointersAtAnyIndex, frameMaxPtrs),
            hasAnyWindow: prev.hasAnyWindow || Boolean(panel.window),
            maxCellWidth: frameCellW,
          }
          break
        }
        case 'map': {
          current.mapMaxEntries = Math.max(current.mapMaxEntries ?? 0, panel.entries.length)
          break
        }
        case 'stack': {
          current.stackMaxItems = Math.max(current.stackMaxItems ?? 0, panel.items.length)
          break
        }
        case 'queue': {
          current.queueMaxItems = Math.max(current.queueMaxItems ?? 0, panel.items.length)
          break
        }
        case 'linked-list': {
          const ptrCounts = new Map<string, number>()
          for (const p of panel.pointers ?? []) {
            const k = p.nodeId ?? '__null__'
            ptrCounts.set(k, (ptrCounts.get(k) ?? 0) + 1)
          }
          let maxPtr = current.linkedListMaxPointersPerNode ?? 0
          for (const c of ptrCounts.values()) {
            if (c > maxPtr) maxPtr = c
          }
          current.linkedListMaxPointersPerNode = maxPtr

          const idxById = new Map<string, number>()
          panel.nodes.forEach((n, idx) => idxById.set(n.id, idx))
          for (let i = 0; i < panel.nodes.length; i++) {
            const nextId = panel.nodes[i]?.next
            if (nextId !== null && nextId !== undefined) {
              const targetIdx = idxById.get(nextId)
              if (targetIdx !== undefined) {
                if (targetIdx <= i) current.linkedListHasBackArc = true
                if (targetIdx > i + 1) current.linkedListHasJumpArc = true
              }
            }
          }
          break
        }
        case 'tree': {
          const layout = layoutBinaryTree(panel.rootId, panel.nodes)
          current.treeMaxHeight = Math.max(current.treeMaxHeight ?? 110, layout.height)
          break
        }
        case 'vars': {
          current.varsMaxCount = Math.max(current.varsMaxCount ?? 0, panel.vars.length)
          break
        }
      }

      byKey[key] = current
    }
  }

  return { byKey }
}

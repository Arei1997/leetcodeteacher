import { describe, expect, it } from 'vitest'
import type { Frame } from '../../types'
import { computeVisualMetrics, panelMetricKey } from './visualMetrics'

describe('computeVisualMetrics', () => {
  it('computes cross-frame maximums for array pointers, windows, and cell widths', () => {
    const frames: Frame[] = [
      {
        caption: 'Start',
        lines: [1],
        panels: [{ kind: 'array', label: 'nums', values: [1, 2, 3] }],
      },
      {
        caption: 'Two pointers share index 1',
        lines: [2],
        panels: [
          {
            kind: 'array',
            label: 'nums',
            values: [1, 2, 3],
            pointers: [
              { name: 'left', index: 1 },
              { name: 'right', index: 1 },
            ],
            window: { start: 0, end: 2 },
          },
        ],
      },
    ]

    const metrics = computeVisualMetrics(frames)
    const key = panelMetricKey({ kind: 'array', label: 'nums' })
    expect(metrics.byKey[key]?.array?.maxPointersAtAnyIndex).toBe(2)
    expect(metrics.byKey[key]?.array?.hasAnyWindow).toBe(true)
  })

  it('tracks linked-list back arcs and pointer stacking across frames', () => {
    const frames: Frame[] = [
      {
        caption: 'Reverse link',
        lines: [3],
        panels: [
          {
            kind: 'linked-list',
            label: 'list',
            nodes: [
              { id: 'a', value: '1', next: null },
              { id: 'b', value: '2', next: 'a' },
            ],
            pointers: [
              { name: 'prev', nodeId: 'a' },
              { name: 'curr', nodeId: 'a' },
            ],
          },
        ],
      },
    ]

    const metrics = computeVisualMetrics(frames)
    const key = panelMetricKey({ kind: 'linked-list', label: 'list' })
    expect(metrics.byKey[key]?.linkedListMaxPointersPerNode).toBe(2)
    expect(metrics.byKey[key]?.linkedListHasBackArc).toBe(true)
  })
})

import { describe, expect, it } from 'vitest'
import { layoutBinaryTree, type TreeInputNode } from './treeLayout'

describe('layoutBinaryTree', () => {
  it('handles null root or empty node list', () => {
    const empty1 = layoutBinaryTree(null, [])
    expect(empty1.isEmpty).toBe(true)
    expect(empty1.nodes).toEqual([])
    expect(empty1.edges).toEqual([])

    const empty2 = layoutBinaryTree('missing', [{ id: 'a', value: '1', left: null, right: null }])
    expect(empty2.isEmpty).toBe(true)
  })

  it('places left child strictly left of parent and right child strictly right', () => {
    const nodes: TreeInputNode[] = [
      { id: '1', value: '10', left: '2', right: '3' },
      { id: '2', value: '5', left: null, right: null },
      { id: '3', value: '15', left: null, right: null },
    ]
    const layout = layoutBinaryTree('1', nodes)
    expect(layout.isEmpty).toBe(false)
    expect(layout.nodes).toHaveLength(3)
    expect(layout.edges).toHaveLength(2)

    const root = layout.nodes.find((n) => n.id === '1')!
    const left = layout.nodes.find((n) => n.id === '2')!
    const right = layout.nodes.find((n) => n.id === '3')!

    expect(left.x).toBeLessThan(root.x)
    expect(right.x).toBeGreaterThan(root.x)
    expect(left.y).toBeGreaterThan(root.y)
    expect(left.y).toBe(right.y)
  })

  it('slants single children cleanly so left vs right is visually clear', () => {
    const leftOnly = layoutBinaryTree('1', [
      { id: '1', value: 'A', left: '2', right: null },
      { id: '2', value: 'B', left: null, right: null },
    ])
    const r1 = leftOnly.nodes.find((n) => n.id === '1')!
    const c1 = leftOnly.nodes.find((n) => n.id === '2')!
    expect(c1.x).toBeLessThan(r1.x)

    const rightOnly = layoutBinaryTree('1', [
      { id: '1', value: 'A', left: null, right: '2' },
      { id: '2', value: 'B', left: null, right: null },
    ])
    const r2 = rightOnly.nodes.find((n) => n.id === '1')!
    const c2 = rightOnly.nodes.find((n) => n.id === '2')!
    expect(c2.x).toBeGreaterThan(r2.x)
  })

  it('never overlaps nodes at the same depth even with deep inner branches and long labels', () => {
    const nodes: TreeInputNode[] = [
      { id: 'root', value: 'root_value', left: 'L', right: 'R' },
      { id: 'L', value: 'left_branch', left: null, right: 'LR' },
      { id: 'LR', value: 'long_inner_left', left: null, right: 'LRR' },
      { id: 'LRR', value: 'deep_L', left: null, right: null },
      { id: 'R', value: 'right_branch', left: 'RL', right: null },
      { id: 'RL', value: 'long_inner_right', left: 'RLL', right: null },
      { id: 'RLL', value: 'deep_R', left: null, right: null },
    ]
    const layout = layoutBinaryTree('root', nodes)

    // Group by depth and check bounding boxes do not overlap
    const byDepth = new Map<number, typeof layout.nodes>()
    for (const n of layout.nodes) {
      const list = byDepth.get(n.depth) ?? []
      list.push(n)
      byDepth.set(n.depth, list)
    }

    for (const [, row] of byDepth) {
      row.sort((a, b) => a.x - b.x)
      for (let i = 1; i < row.length; i++) {
        const prev = row[i - 1]!
        const curr = row[i]!
        const prevRight = prev.x + prev.width / 2
        const currLeft = curr.x - curr.width / 2
        expect(currLeft).toBeGreaterThan(prevRight)
      }
    }

    // All nodes must fit inside [0, width] x [0, height]
    for (const n of layout.nodes) {
      expect(n.x - n.width / 2).toBeGreaterThanOrEqual(0)
      expect(n.x + n.width / 2).toBeLessThanOrEqual(layout.width)
      expect(n.y - n.height / 2).toBeGreaterThanOrEqual(0)
      expect(n.y + n.height / 2).toBeLessThanOrEqual(layout.height)
    }
  })

  it('safely breaks cycles in malformed tree input without infinite recursion', () => {
    const cyclic: TreeInputNode[] = [
      { id: '1', value: '1', left: '2', right: null },
      { id: '2', value: '2', left: '1', right: null },
    ]
    const layout = layoutBinaryTree('1', cyclic)
    expect(layout.nodes).toHaveLength(2)
    expect(layout.edges).toHaveLength(1)
  })
})

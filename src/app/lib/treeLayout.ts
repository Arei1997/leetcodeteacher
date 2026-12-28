import type { Tone } from '../../types'

export interface TreeInputNode {
  id: string
  value: string
  left: string | null
  right: string | null
  tone?: Tone
}

export interface PositionedTreeNode {
  id: string
  value: string
  tone?: Tone
  x: number
  y: number
  width: number
  height: number
  depth: number
}

export interface TreeEdge {
  fromId: string
  toId: string
  side: 'left' | 'right'
  x1: number
  y1: number
  x2: number
  y2: number
}

export interface TreeLayoutResult {
  nodes: PositionedTreeNode[]
  edges: TreeEdge[]
  width: number
  height: number
  isEmpty: boolean
}

export interface TreeLayoutOptions {
  nodeHeight?: number
  minNodeWidth?: number
  maxNodeWidth?: number
  charWidth?: number
  nodePadX?: number
  horizontalGap?: number
  levelGap?: number
  paddingX?: number
  paddingY?: number
}

const DEFAULT_OPTS: Required<TreeLayoutOptions> = {
  nodeHeight: 40,
  minNodeWidth: 44,
  maxNodeWidth: 120,
  charWidth: 8.5,
  nodePadX: 20,
  horizontalGap: 20,
  levelGap: 72,
  paddingX: 28,
  paddingY: 28,
}

interface SubtreeBox {
  id: string
  value: string
  tone?: Tone
  width: number
  height: number
  depth: number
  /** Relative offset from parent's x (0 for root of this subtree). */
  relX: number
  left: SubtreeBox | null
  right: SubtreeBox | null
  /** Leftmost edge (x - width/2) at each relative depth, relative to this node's x = 0. */
  leftContour: number[]
  /** Rightmost edge (x + width/2) at each relative depth, relative to this node's x = 0. */
  rightContour: number[]
}

export function measureTreeNodeWidth(value: string, opts: Required<TreeLayoutOptions> = DEFAULT_OPTS): number {
  const estimated = Math.ceil(value.length * opts.charWidth + opts.nodePadX)
  return Math.max(opts.minNodeWidth, Math.min(opts.maxNodeWidth, estimated))
}

/**
 * Computes a clean, non-overlapping binary tree layout using contour merging
 * (Reingold-Tilford style). Preserves left/right child slant even when a node
 * has only one child, sizes nodes to fit labels, and safely breaks cycles.
 */
export function layoutBinaryTree(
  rootId: string | null,
  inputNodes: readonly TreeInputNode[],
  options: TreeLayoutOptions = {},
): TreeLayoutResult {
  const opts = { ...DEFAULT_OPTS, ...options }

  if (!rootId || inputNodes.length === 0) {
    return { nodes: [], edges: [], width: 240, height: 110, isEmpty: true }
  }

  const nodeMap = new Map<string, TreeInputNode>()
  for (const n of inputNodes) {
    nodeMap.set(n.id, n)
  }

  if (!nodeMap.has(rootId)) {
    return { nodes: [], edges: [], width: 240, height: 110, isEmpty: true }
  }

  const visited = new Set<string>()

  function buildSubtree(id: string, depth: number): SubtreeBox | null {
    if (visited.has(id)) return null
    const data = nodeMap.get(id)
    if (!data) return null
    visited.add(id)

    const width = measureTreeNodeWidth(data.value, opts)
    const halfW = width / 2

    const leftChild = data.left ? buildSubtree(data.left, depth + 1) : null
    const rightChild = data.right ? buildSubtree(data.right, depth + 1) : null

    const leftContour: number[] = [-halfW]
    const rightContour: number[] = [halfW]

    if (leftChild && rightChild) {
      // Find minimum separation so leftChild's right contour never collides with rightChild's left contour
      const sharedDepths = Math.min(leftChild.rightContour.length, rightChild.leftContour.length)
      let minSep = leftChild.width / 2 + rightChild.width / 2 + opts.horizontalGap
      for (let d = 0; d < sharedDepths; d++) {
        const leftEdge = leftChild.rightContour[d] ?? 0
        const rightEdge = rightChild.leftContour[d] ?? 0
        const needed = leftEdge - rightEdge + opts.horizontalGap
        if (needed > minSep) {
          minSep = needed
        }
      }

      const halfSep = minSep / 2
      leftChild.relX = -halfSep
      rightChild.relX = halfSep

      const maxChildDepth = Math.max(leftChild.leftContour.length, rightChild.leftContour.length)
      for (let d = 0; d < maxChildDepth; d++) {
        const lFromLeft = d < leftChild.leftContour.length ? leftChild.leftContour[d]! - halfSep : Infinity
        const lFromRight = d < rightChild.leftContour.length ? rightChild.leftContour[d]! + halfSep : Infinity
        leftContour.push(Math.min(lFromLeft, lFromRight))

        const rFromLeft = d < leftChild.rightContour.length ? leftChild.rightContour[d]! - halfSep : -Infinity
        const rFromRight = d < rightChild.rightContour.length ? rightChild.rightContour[d]! + halfSep : -Infinity
        rightContour.push(Math.max(rFromLeft, rFromRight))
      }
    } else if (leftChild) {
      // Single left child: slant clearly to the left
      const offset = Math.max(halfW, leftChild.width / 2) + opts.horizontalGap * 0.75
      leftChild.relX = -offset
      for (let d = 0; d < leftChild.leftContour.length; d++) {
        leftContour.push(leftChild.leftContour[d]! - offset)
        rightContour.push(leftChild.rightContour[d]! - offset)
      }
    } else if (rightChild) {
      // Single right child: slant clearly to the right
      const offset = Math.max(halfW, rightChild.width / 2) + opts.horizontalGap * 0.75
      rightChild.relX = offset
      for (let d = 0; d < rightChild.leftContour.length; d++) {
        leftContour.push(rightChild.leftContour[d]! + offset)
        rightContour.push(rightChild.rightContour[d]! + offset)
      }
    }

    return {
      id: data.id,
      value: data.value,
      tone: data.tone,
      width,
      height: opts.nodeHeight,
      depth,
      relX: 0,
      left: leftChild,
      right: rightChild,
      leftContour,
      rightContour,
    }
  }

  const root = buildSubtree(rootId, 0)
  if (!root) {
    return { nodes: [], edges: [], width: 240, height: 110, isEmpty: true }
  }

  const rawNodes: PositionedTreeNode[] = []
  const rawEdges: TreeEdge[] = []

  function flatten(box: SubtreeBox, absX: number) {
    const absY = opts.paddingY + opts.nodeHeight / 2 + box.depth * opts.levelGap
    rawNodes.push({
      id: box.id,
      value: box.value,
      tone: box.tone,
      x: absX,
      y: absY,
      width: box.width,
      height: box.height,
      depth: box.depth,
    })

    if (box.left) {
      const childX = absX + box.left.relX
      const childY = opts.paddingY + opts.nodeHeight / 2 + box.left.depth * opts.levelGap
      rawEdges.push({
        fromId: box.id,
        toId: box.left.id,
        side: 'left',
        x1: absX,
        y1: absY,
        x2: childX,
        y2: childY,
      })
      flatten(box.left, childX)
    }

    if (box.right) {
      const childX = absX + box.right.relX
      const childY = opts.paddingY + opts.nodeHeight / 2 + box.right.depth * opts.levelGap
      rawEdges.push({
        fromId: box.id,
        toId: box.right.id,
        side: 'right',
        x1: absX,
        y1: absY,
        x2: childX,
        y2: childY,
      })
      flatten(box.right, childX)
    }
  }

  flatten(root, 0)

  let minLeft = Infinity
  let maxRight = -Infinity
  let maxBottom = 0

  for (const n of rawNodes) {
    minLeft = Math.min(minLeft, n.x - n.width / 2)
    maxRight = Math.max(maxRight, n.x + n.width / 2)
    maxBottom = Math.max(maxBottom, n.y + n.height / 2)
  }

  const shiftX = opts.paddingX - minLeft
  const nodes = rawNodes.map((n) => ({ ...n, x: Math.round((n.x + shiftX) * 10) / 10 }))
  const edges = rawEdges.map((e) => ({
    ...e,
    x1: Math.round((e.x1 + shiftX) * 10) / 10,
    x2: Math.round((e.x2 + shiftX) * 10) / 10,
  }))

  const width = Math.max(240, Math.ceil(maxRight - minLeft + opts.paddingX * 2))
  const height = Math.max(110, Math.ceil(maxBottom + opts.paddingY))

  return { nodes, edges, width, height, isEmpty: false }
}

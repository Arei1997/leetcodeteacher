import type { Panel } from '../../types'

type LinkedList = Extract<Panel, { kind: 'linked-list' }>
type Tree = Extract<Panel, { kind: 'tree' }>

/** Says in words what the arrows of a linked-list diagram show. */
export function describeLinkedList(panel: LinkedList): string {
  if (panel.nodes.length === 0 && !panel.pointers?.length) return 'empty list.'
  const valueOf = new Map(panel.nodes.map((n) => [n.id, n.value]))
  const target = (id: string | null) => (id === null ? 'null' : (valueOf.get(id) ?? 'null'))
  return [
    ...panel.nodes.map((n) => `${n.value} links to ${target(n.next)}.`),
    ...(panel.pointers ?? []).map((p) => `${p.name} is at ${target(p.nodeId)}.`),
  ].join(' ')
}

/** Says in words what the edges of a tree diagram show. */
export function describeTree(panel: Tree): string {
  const byId = new Map(panel.nodes.map((n) => [n.id, n]))
  const root = panel.rootId === null ? undefined : byId.get(panel.rootId)
  if (!root) return 'empty tree.'
  const value = (id: string | null) => (id === null ? 'none' : (byId.get(id)?.value ?? 'none'))
  return [
    `root is ${root.value}.`,
    ...panel.nodes.map((n) =>
      n.left === null && n.right === null
        ? `${n.value} is a leaf.`
        : `${n.value} has left child ${value(n.left)} and right child ${value(n.right)}.`,
    ),
  ].join(' ')
}

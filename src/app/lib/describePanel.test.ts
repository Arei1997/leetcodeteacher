import { expect, test } from 'vitest'
import { describeLinkedList, describeTree } from './describePanel'

test('describes links that point backwards and to null', () => {
  expect(
    describeLinkedList({
      kind: 'linked-list',
      label: 'x',
      nodes: [
        { id: 'a', value: '4', next: null },
        { id: 'b', value: '6', next: 'a' },
      ],
      pointers: [{ name: 'current', nodeId: null }],
    }),
  ).toBe('4 links to null. 6 links to 4. current is at null.')
})

test('describes left and right children', () => {
  expect(
    describeTree({
      kind: 'tree',
      label: 'x',
      rootId: 'a',
      nodes: [
        { id: 'a', value: '1', left: null, right: 'b' },
        { id: 'b', value: '2', left: null, right: null },
      ],
    }),
  ).toBe('root is 1. 1 has left child none and right child 2. 2 is a leaf.')
})

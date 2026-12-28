import type { Json, Lesson, Panel, Tone } from '../types'
import { array, vars, visual } from './trace'

interface Node {
  id: string
  value: number
  next: Node | null
}

type ListPanel = Extract<Panel, { kind: 'linked-list' }>

function sample() {
  const tail: Node = { id: 'C', value: 9, next: null }
  const middle: Node = { id: 'B', value: 6, next: tail }
  const head: Node = { id: 'A', value: 4, next: middle }
  return { head, nodes: [head, middle, tail] }
}

function listPanel(nodes: Node[], pointers: Record<string, Node | null>, active?: Node, tone: Tone = 'active'): ListPanel {
  return {
    kind: 'linked-list',
    label: 'Nodes and next links',
    nodes: nodes.map(node => ({
      id: node.id,
      value: String(node.value),
      next: node.next?.id ?? null,
      tone: node === active ? tone : undefined,
    })),
    pointers: Object.entries(pointers).map(([name, node]) => ({ name, nodeId: node?.id ?? null })),
  }
}

/** Nodes A, B and C hold 4, 6 and 9. `links` names where each one points, with `-` for None. */
function route(links: string, pointers: Record<string, string | null>, active?: string): ListPanel {
  return {
    kind: 'linked-list',
    label: 'Chain',
    nodes: ['A', 'B', 'C'].map((id, i) => ({
      id,
      value: String([4, 6, 9][i]),
      next: links[i] === '-' ? null : links[i]!,
      tone: id === active ? 'active' : undefined,
    })),
    pointers: Object.entries(pointers).map(([name, nodeId]) => ({ name, nodeId })),
  }
}

function chainValues(head: Node | null): number[] {
  const values: number[] = []
  for (let node = head; node !== null; node = node.next) values.push(node.value)
  return values
}

function chain(...values: number[]): Json {
  return values.reduceRight<Json>((next, value) => ({ value, next }), null)
}

const representation = 'A node is a dictionary such as `{"value": 4, "next": {"value": 6, "next": None}}` in Python. Each `next` holds the following node or `None` for the end. The argument `head` is the first node, or `None` for an empty chain. The test data spells `None` as JSON `null`.'

export const linkedLists: Lesson = {
  id: 'linked-lists',
  title: 'Linked lists',
  tagline: 'Follow one link at a time and learn to change the direction of a chain.',
  minutes: 20,
  analogy: 'On a treasure hunt, the first clue tells you where to find the second, and the second leads to the third. To walk the route backward, you could copy every location to a notebook. Or you could update each clue to point back to the one before it, saving the way forward before you change it.',
  clues: [
    'Each item tells you how to reach the next item.',
    'You are given the starting node and need to walk the chain.',
    'You need to redirect links while keeping the rest of the chain reachable.',
  ],
  blocks: [
    { kind: 'text', text: 'A linked list is a chain of **nodes**. Each node holds a value and a link to the next node. The **head** is the first node. You read its `next` link to move forward. To reach the third node from the head, follow two links.' },
    { kind: 'text', text: representation },
    { kind: 'text', text: '`node["next"]` reads the link. Assigning `node["next"] = previous` changes the link in the dictionary itself. Two variables referring to the same node both see the change. `node is not None` is a safe test before trying to read a node’s fields.' },
    { kind: 'text', text: 'For a first reversal, follow the links and save every node in a regular list. Then read that list in its original order and put each node in front of the reversed chain. The saved list gives you access to all the nodes while their links are changing.' },
    visual('Save all nodes before flipping links', `def reverse_with_notes(head):
    order = []
    node = head
    while node is not None:
        order.append(node)
        node = node["next"]
    reversed_head = None
    for node in order:
        node["next"] = reversed_head
        reversed_head = node
    return reversed_head`, emit => {
      const { head, nodes } = sample()
      const order: Node[] = []
      let node: Node | null = head
      while (node !== null) {
        order.push(node)
        emit('        order.append(node)', `Save node ${node.value} in the list so we can still reach it after the links change.`,
          listPanel(nodes, { node }, node), array('Saved nodes in order', order.map(saved => saved.value)))
        node = node.next
      }
      let reversed: Node | null = null
      for (const saved of order) {
        saved.next = reversed
        reversed = saved
        emit(['        node["next"] = reversed_head', '        reversed_head = node'], `Put node ${saved.value} in front of the reversed part. The saved notes still give us the rest of the original nodes.`,
          listPanel(nodes, { reversed_head: reversed }, saved, 'good'), array('Saved nodes in order', order.map(item => item.value)))
      }
      const values = chainValues(reversed)
      emit('    return reversed_head', `Return the new head. Following its links gives ${values.join(' → ')}.`,
        listPanel(nodes, { reversed_head: reversed }), vars('Result', { values: JSON.stringify(values) }))
    }),
    { kind: 'text', text: 'You can save just one link ahead. Before redirecting `current["next"]`, save it in `following`. Point the current node at the reversed part, advance the head of that part, and continue with `following`.' },
    visual('Save one next link before changing it', `def reverse_chain(head):
    previous = None
    current = head
    while current is not None:
        following = current["next"]
        current["next"] = previous
        previous = current
        current = following
    return previous`, emit => {
      const { head, nodes } = sample()
      let previous: Node | null = null
      let current: Node | null = head
      emit(['    previous = None', '    current = head'], 'Start at the head. The reversed part is empty, so its head points to None.', listPanel(nodes, { previous, current }))
      while (current !== null) {
        const following: Node | null = current.next
        emit('        following = current["next"]', following ? `Save the link to ${following.value} so changing the current link won’t lose the rest of the chain.` : 'The next link is None. This is the last node of the original chain.',
          listPanel(nodes, { previous, current, following }, current))
        current.next = previous
        emit('        current["next"] = previous', previous ? `Point ${current.value} back to ${previous.value}. This adds it to the front of the reversed part.` : `Point ${current.value} to None. The original first node is becoming the new tail.`,
          listPanel(nodes, { previous, current, following }, current, 'good'))
        previous = current
        current = following
        emit(['        previous = current', '        current = following'], current ? `Advance to ${current.value}. The previous pointer holds the new front of the reversed part.` : 'Advance to None. Previous points to the front of the whole reversed list.',
          listPanel(nodes, { previous, current }))
      }
      const values = chainValues(previous)
      emit('    return previous', `Return the new head. Its links give ${values.join(' → ')} without storing a list of all the nodes.`,
        listPanel(nodes, { previous }), vars('Result', { values: JSON.stringify(values) }))
    }),
    {
      kind: 'quiz',
      question: 'You are reversing `4 → 6 → 9` and change the link from 4 to None. Why save the node with 6 first?',
      options: [
        { text: 'It gives you a way to continue to 6 and 9 after changing the link.', correct: true, why: 'Once four points to None, following its link ends the walk. The saved reference still reaches the unreversed part.' },
        { text: 'It keeps 4 as the final head of the reversed chain.', correct: false, why: 'Four becomes the tail in the new direction. The last original node becomes the new head.' },
        { text: 'It makes a copy of the remaining nodes.', correct: false, why: 'Saving the link gives you another reference to the same node, including access to its existing links.' },
      ],
    },
    {
      kind: 'quiz',
      question: 'Both reversal methods take time proportional to the number of nodes. What grows when you save every node in a notebook?',
      options: [
        { text: 'The number of links leaving each node.', correct: false, why: 'Every node still has one next field. The notebook is a separate collection.' },
        { text: 'The amount of extra storage.', correct: true, why: 'The notebook stores one reference per node. Saving just the following link uses a fixed number of references.' },
        { text: 'The number of nodes in the returned chain.', correct: false, why: 'Both methods reuse the same nodes and only change their order.' },
      ],
    },
  ],
  exercises: [
    {
      title: 'Read the whole chain',
      prompt: `${representation} Follow the links from head and return a regular list of the node values in the order you see them. Each input chain eventually ends.`,
      difficulty: 'warm-up',
      functionName: 'read_chain',
      starterCode: 'def read_chain(head):\n    pass',
      hints: ['Keep one variable pointing to the node you are reading.', 'While that node is not None, append its value to the result list.', 'After reading a node, move to node["next"]. Return the result after the loop finishes.'],
      breakdown: {
        idea: 'Start at the front. Read a value, follow the link, repeat.',
        example: '4 → 6 → 9',
        steps: [
          { say: 'Start an empty list. Stand on the first node.', see: 'values = [], node is the 4', lines: [2, 3],
            panels: [route('BC-', { node: 'A' }), array('values', [])] },
          { say: 'Keep going while there is a node.', see: 'There is a node, so carry on', lines: [4],
            panels: [route('BC-', { node: 'A' }, 'A'), array('values', [])] },
          { say: 'Write down its value.', see: 'values = [4]', lines: [5],
            panels: [route('BC-', { node: 'A' }, 'A'), array('values', [4], { tones: { 0: 'good' } })] },
          { say: 'Follow the link to the next node.', see: 'node is now the 6', lines: [6],
            panels: [route('BC-', { node: 'B' }, 'B'), array('values', [4])] },
          { say: 'When the chain ends, return the list.', see: '[4, 6, 9]', lines: [7],
            panels: [route('BC-', { node: null }), array('values', [4, 6, 9], { tones: { 0: 'good', 1: 'good', 2: 'good' } })] },
        ],
      },
      solution: `def read_chain(head):
    values = []
    node = head
    while node is not None:
        values.append(node["value"])
        node = node["next"]
    return values`,
      solutionNotes: 'Each advance follows exactly one link. The condition keeps the function from trying to read a field on `None`.',
      complexity: { time: 'O(n)', space: 'O(n) result, O(1) extra', why: 'Each node is read once. Its value goes in the result and only one current node reference is needed.' },
      tests: [
        { args: [chain(4, 6, 9)], expected: [4, 6, 9] }, { args: [null], expected: [] },
        { args: [chain(0)], expected: [0] }, { args: [chain(7, 7)], expected: [7, 7] },
        { args: [chain(-5, 0, 2, -1)], expected: [-5, 0, 2, -1] },
      ],
    },
    {
      title: 'Reverse the route',
      prompt: `${representation} Reverse the direction of the chain and return its new head in the same nested-dictionary format. Return \`None\` for an empty chain. You may change the input nodes. Use only a fixed number of extra node references, even for a long chain.`,
      difficulty: 'easy',
      leetcodeUrl: 'https://leetcode.com/problems/reverse-linked-list/',
      functionName: 'reverse_chain',
      starterCode: 'def reverse_chain(head):\n    pass',
      hints: ['Separate the part already reversed from the part you have yet to visit.', 'Start previous at None. Save the current node’s next link before changing it.', 'Set current["next"] to previous, then move previous to current and current to the saved next node. Return previous when current reaches None.'],
      breakdown: {
        idea: 'Walk along the chain and turn each arrow around.',
        example: '4 → 6 → 9',
        steps: [
          { say: 'Stand on the first node, with nothing behind you.', see: 'previous = None, current is the 4', lines: [2, 3],
            panels: [route('BC-', { previous: null, current: 'A' }, 'A')] },
          { say: 'While there is a node, save the next one first.', see: 'following is the 6', lines: [4, 5],
            panels: [route('BC-', { previous: null, current: 'A', following: 'B' }, 'A')] },
          { say: 'Turn the arrow around to point behind you.', see: '4 now points to None', lines: [6],
            panels: [route('-C-', { previous: null, current: 'A', following: 'B' }, 'A')] },
          { say: 'Take one step forward.', see: 'previous is the 4, current is the 6', lines: [7, 8],
            panels: [route('-C-', { previous: 'A', current: 'B' }, 'B')] },
          { say: 'At the end, previous is the new front. Return it.', see: '9 → 6 → 4', lines: [9],
            panels: [route('-AB', { previous: 'C', current: null })] },
        ],
      },
      solution: `def reverse_chain(head):
    previous = None
    current = head
    while current is not None:
        following = current["next"]
        current["next"] = previous
        previous = current
        current = following
    return previous`,
      solutionNotes: 'At the start of each turn, `previous` is the head of the reversed part and `current` is the next node from the original chain. Saving its next link preserves access to the rest.',
      complexity: { time: 'O(n)', space: 'O(1)', why: 'Each node has its next link changed once. The same few references are reused.' },
      tests: [
        { args: [chain(4, 6, 9)], expected: chain(9, 6, 4) }, { args: [null], expected: null },
        { args: [chain(0)], expected: chain(0) }, { args: [chain(3, 3, 8)], expected: chain(8, 3, 3) },
        { args: [chain(-3, 12)], expected: chain(12, -3) },
        { args: [chain(1, 2, 3, 4)], expected: chain(4, 3, 2, 1) },
      ],
    },
  ],
}

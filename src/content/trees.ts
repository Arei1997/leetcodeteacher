import type { Json, Lesson, Panel, Tone } from '../types'
import { vars, visual } from './trace'

interface Node {
  id: string
  value: number
  left: Node | null
  right: Node | null
}

const lower: Node = { id: 'lower', value: 4, left: null, right: null }
const middle: Node = { id: 'middle', value: 3, left: lower, right: null }
const left: Node = { id: 'left', value: 2, left: middle, right: null }
const right: Node = { id: 'right', value: 5, left: null, right: null }
const root: Node = { id: 'root', value: 1, left, right }
const nodes = [root, left, right, middle, lower]

function treePanel(active?: Node, tone: Tone = 'active'): Panel {
  return {
    kind: 'tree',
    label: 'Sample tree',
    rootId: root.id,
    nodes: nodes.map(node => ({
      id: node.id,
      value: String(node.value),
      left: node.left?.id ?? null,
      right: node.right?.id ?? null,
      tone: node === active ? tone : undefined,
    })),
  }
}

/** A root with only a left child. */
function small(active: 'top' | 'child'): Panel {
  return {
    kind: 'tree',
    label: 'Tree',
    rootId: 'top',
    nodes: [
      { id: 'top', value: '8', left: 'child', right: null, tone: active === 'top' ? 'active' : undefined },
      { id: 'child', value: '2', left: null, right: null, tone: active === 'child' ? 'good' : undefined },
    ],
  }
}

function branch(value: number, left: Json = null, right: Json = null): Json {
  return { value, left, right }
}

const representation = 'A tree node is a dictionary with three keys, `"value"`, `"left"`, and `"right"`. Each child is another node or `None` if it is missing. The argument `root` is the top node or `None` for an empty tree. Test data uses JSON `null` for Python’s `None`.'

export const trees: Lesson = {
  id: 'trees',
  title: 'Trees and traversal',
  tagline: 'Follow branches to the bottom or visit one level at a time.',
  minutes: 24,
  analogy: 'Think of a folder opening into smaller folders. You can open one folder and follow its folders all the way down. Or you can look through every folder on the current level before opening anything deeper. Both walks can cover the whole structure.',
  clues: [
    'The input branches into smaller parts with the same structure.',
    'You need the longest route to the end of a branch or the nearest match to the top.',
    'You can combine answers from the children to answer a question about their parent.',
  ],
  blocks: [
    { kind: 'text', text: 'A **tree** starts at a top node called the **root**. Each link leads to a child node. In a **binary tree**, each node can have a left and a right child. A node with no children is called a **leaf**.' },
    { kind: 'text', text: representation },
    { kind: 'text', text: 'A **traversal** is a way to visit the nodes. **Depth-first search** follows a branch before moving to its siblings. **Breadth-first search** visits all the nodes at one distance from the root before going farther.' },
    { kind: 'text', text: 'We count the root at depth 1 and an empty tree at depth 0. To find the maximum depth, ask each child for the depth of its own little tree, take the larger answer with `max(left_depth, right_depth)`, and add one for the current node.' },
    { kind: 'text', text: 'A function calling itself is **recursion**. Each call waits for its own smaller calls to return. The **base case** stops the questions when there is no node. Python keeps waiting calls on a stack and resumes the newest waiting call first.' },
    visual('Ask each child for its depth', `def depth(root):
    if root is None:
        return 0
    left_depth = depth(root["left"])
    right_depth = depth(root["right"])
    return 1 + max(left_depth, right_depth)`, emit => {
      const calls: Node[] = []
      const stack = (): Panel => ({ kind: 'stack', label: 'Calls waiting for an answer', items: calls.map(node => `depth(${node.value})`) })
      function depth(node: Node | null, parent?: Node, side?: 'left' | 'right'): number {
        if (node === null) {
          emit(['    if root is None:', '        return 0'],
            `Node ${parent!.value} has no ${side} child, so this call gets None. That is the base case, and it returns 0.`, treePanel(),
            { kind: 'stack', label: 'Calls waiting for an answer', items: [...calls.map(call => `depth(${call.value})`), 'depth(None)'], topTone: 'active' },
            vars('depth(None) returns', { root: 'None', depth: 0 }))
          return 0
        }
        calls.push(node)
        emit('    left_depth = depth(root["left"])', `At node ${node.value}, ask its left child first. This call waits while the child finds its answer.`, treePanel(node), stack())
        const leftDepth = depth(node.left, node, 'left')
        emit('    right_depth = depth(root["right"])', `The left side of node ${node.value} has depth ${leftDepth}. Ask the right child so we can compare the two.`, treePanel(node), stack(), vars('Known depth', { left_depth: leftDepth }))
        const rightDepth = depth(node.right, node, 'right')
        const answer = 1 + Math.max(leftDepth, rightDepth)
        calls.pop()
        emit('    return 1 + max(left_depth, right_depth)',
          node === root ? `The root adds one to the deeper child’s answer. The maximum depth of the whole tree is ${answer}.`
            : `Node ${node.value} adds one to the larger child depth and returns ${answer} to the waiting call.`,
          treePanel(node, 'good'), stack(), vars(node === root ? 'Result' : 'Depth returned', { left_depth: leftDepth, right_depth: rightDepth, depth: answer }))
        return answer
      }
      depth(root)
    }),
    { kind: 'text', text: 'Breadth-first search keeps a **queue** of the next nodes to visit. A queue works like a line at a cafe: new items join at the back, and the item waiting longest leaves from the front. Use `from collections import deque` to get a Python queue with fast operations at both ends. `append` adds at the back and `popleft` removes from the front.' },
    { kind: 'text', text: 'Each queue entry can be a list of two values: the node and its depth. `node, level = queue.popleft()` gives a separate name to each of those two values. Give each child a level one larger than its parent’s. `deque([[root, 1]])` has two sets of brackets because the outer list is the line and `[root, 1]` is the first entry in it.' },
    visual('Use a queue to go level by level', `from collections import deque

def depth_by_queue(root):
    if root is None:
        return 0
    queue = deque([[root, 1]])
    deepest = 0
    while len(queue) > 0:
        node, level = queue.popleft()
        deepest = level
        if node["left"] is not None:
            queue.append([node["left"], level + 1])
        if node["right"] is not None:
            queue.append([node["right"], level + 1])
    return deepest`, emit => {
      const queue = [{ node: root, level: 1 }]
      const queuePanel = (): Panel => ({ kind: 'queue', label: 'Next to visit', items: queue.map(item => `${item.node.value} (depth ${item.level})`), frontTone: queue.length > 0 ? 'active' : undefined })
      let deepest = 0
      let visits = 0
      emit('    queue = deque([[root, 1]])', 'Put the root first because it is the only node at depth one.', treePanel(root), queuePanel())
      while (queue.length > 0) {
        const { node, level } = queue.shift()!
        deepest = level
        visits += 1
        emit(['        node, level = queue.popleft()', '        deepest = level'], `Visit node ${node.value} at depth ${level}. The oldest queue entry is the next node in level order.`,
          treePanel(node), queuePanel(), vars('Work so far', { deepest, visits }))
        if (node.left !== null) {
          queue.push({ node: node.left, level: level + 1 })
          emit('            queue.append([node["left"], level + 1])', `Add left child ${node.left.value} at depth ${level + 1}. Nodes already waiting get their turns first.`, treePanel(node.left), queuePanel())
        }
        if (node.right !== null) {
          queue.push({ node: node.right, level: level + 1 })
          emit('            queue.append([node["right"], level + 1])', `Add right child ${node.right.value} at depth ${level + 1}. It joins after any left child at that same level.`, treePanel(node.right), queuePanel())
        }
      }
      emit('    return deepest', `The queue is empty. The maximum depth is ${deepest}, found by visiting each of the ${visits} nodes once.`, treePanel(), queuePanel(), vars('Result', { depth: deepest, visits }))
    }),
    {
      kind: 'quiz',
      question: 'A node gets depths of 2 and 4 from its children. What depth should it return?',
      options: [
        { text: '4', correct: false, why: 'Four counts from the deeper child. The current node adds one more step in the node count.' },
        { text: '5', correct: true, why: 'A single downward path chooses one child. Take the deeper path and add one for the current node.' },
        { text: '7', correct: false, why: 'That adds both branches, which cannot be part of one downward path.' },
      ],
    },
    {
      kind: 'quiz',
      question: 'The left branch goes far down. You want to visit every node one edge from the root before visiting anything farther. Which walk gives that order?',
      options: [
        { text: 'Depth-first, because it starts on the left.', correct: false, why: 'Depth-first can go down several edges on the left before looking at the right child.' },
        { text: 'Breadth-first with a queue.', correct: true, why: 'The children join the queue before their own children, so they are visited first.' },
        { text: 'Either one, because both visit every node.', correct: false, why: 'Visiting the same nodes does not guarantee the same order. Breadth-first groups nodes by level.' },
      ],
    },
  ],
  exercises: [
    {
      title: 'Count the children at the root',
      prompt: `${representation} Return how many children the root has. Count its immediate left and right nodes only. An empty tree has zero children.`,
      difficulty: 'warm-up',
      functionName: 'root_children',
      starterCode: 'def root_children(root):\n    pass',
      hints: ['If there is no root, the answer is already known.', 'Start a counter at zero and check both child fields for a node.', 'Add one for root["left"] if it is not None, and do the same for root["right"].'],
      breakdown: {
        idea: 'Look left, look right, and count what is there.',
        example: 'a root with only a left child',
        steps: [
          { say: 'No tree? Return 0.', see: 'There is a root, so carry on', lines: [2, 3],
            panels: [small('top')] },
          { say: 'Start counting at 0.', see: 'count = 0', lines: [4],
            panels: [small('top'), vars('Notes', { count: 0 })] },
          { say: 'Is there a left child? Add 1.', see: 'Yes, so count = 1', lines: [5, 6],
            panels: [small('child'), vars('Notes', { count: 1 })] },
          { say: 'Is there a right child? Add 1.', see: 'No, so count stays at 1', lines: [7, 8],
            panels: [small('top'), vars('Notes', { count: 1 })] },
          { say: 'Return the count.', see: '1', lines: [9],
            panels: [vars('Notes', { count: 1 })] },
        ],
      },
      solution: `def root_children(root):
    if root is None:
        return 0
    count = 0
    if root["left"] is not None:
        count = count + 1
    if root["right"] is not None:
        count = count + 1
    return count`,
      solutionNotes: 'A child can have value zero and still be a node. Checking each link against `None` tells you whether the child exists.',
      complexity: { time: 'O(1)', space: 'O(1)', why: 'The work only inspects the root and two child links, regardless of how big the tree is.' },
      tests: [
        { args: [null], expected: 0 }, { args: [branch(0)], expected: 0 },
        { args: [branch(8, branch(0, branch(12)))], expected: 1 },
        { args: [branch(8, null, branch(2))], expected: 1 },
        { args: [branch(8, branch(2), branch(3))], expected: 2 },
      ],
    },
    {
      title: 'Find the longest route down',
      prompt: `${representation} Return the number of nodes on the longest route that starts at the root and follows child links to a leaf. This includes the root and the leaf. Return zero if the tree is empty. Practice trees are at most 100 levels deep.`,
      difficulty: 'easy',
      leetcodeUrl: 'https://leetcode.com/problems/maximum-depth-of-binary-tree/',
      functionName: 'max_depth',
      starterCode: 'def max_depth(root):\n    pass',
      hints: ['What depth can an empty tree contribute?', 'A downward route from this node can go through either the left child or the right child. Find the depth of each smaller tree.', 'Return 0 if root is None. Otherwise return 1 + max(max_depth(root["left"]), max_depth(root["right"])).'],
      breakdown: {
        idea: 'Ask each child how deep it goes. Take the bigger answer and add 1.',
        example: 'a tree 3 deep on the left and 1 deep on the right',
        steps: [
          { say: 'Nothing here? The depth is 0.', see: 'There is a root, so carry on', lines: [2, 3],
            panels: [treePanel(root)] },
          { say: 'Ask the left child how deep it goes.', see: 'left_depth = 3', lines: [4],
            panels: [treePanel(left), vars('Notes', { left_depth: 3 })] },
          { say: 'Ask the right child how deep it goes.', see: 'right_depth = 1', lines: [5],
            panels: [treePanel(right), vars('Notes', { left_depth: 3, right_depth: 1 })] },
          { say: 'Take the bigger one. Add 1 for this node.', see: '1 + 3 = 4', lines: [6],
            panels: [treePanel(root, 'good'), vars('Notes', { depth: 4 })] },
        ],
      },
      solution: `def max_depth(root):
    if root is None:
        return 0
    left_depth = max_depth(root["left"])
    right_depth = max_depth(root["right"])
    return 1 + max(left_depth, right_depth)`,
      solutionNotes: 'Each recursive call solves the same problem starting from a smaller tree. The base case stops at missing children, and each actual node adds one to the deeper child’s answer.',
      complexity: { time: 'O(n)', space: 'O(h)', why: 'Every node is visited once, and the calls waiting on the stack follow one branch at a time. The tallest such branch has h nodes.' },
      tests: [
        { args: [null], expected: 0 }, { args: [branch(0)], expected: 1 },
        { args: [branch(1, branch(2, branch(3, branch(4))), branch(5))], expected: 4 },
        { args: [branch(1, null, branch(2, null, branch(3)))], expected: 3 },
        { args: [branch(5, branch(5), branch(5, null, branch(5)))], expected: 3 },
        { args: [branch(8, branch(2), branch(3))], expected: 2 },
        { args: [branch(1, branch(2, null, branch(3, branch(4))), branch(5))], expected: 4 },
      ],
    },
  ],
}

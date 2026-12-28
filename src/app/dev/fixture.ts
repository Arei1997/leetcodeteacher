import type { Lesson } from '../../types'

/**
 * Local UI development fixture covering every Block kind, every Panel kind,
 * and layout edge cases (empty structures, shared pointers, backward links,
 * null pointers, long values, all four tones).
 *
 * The shipped app renders `lessons` from `src/content`, not this fixture.
 */
export const devFixtureLessons: Lesson[] = [
  {
    id: 'fixture-panels-showcase',
    title: 'Panels & Blocks Showcase',
    tagline: 'Exercises arrays, maps, stacks, queues, linked lists, trees, vars, quizzes, and code.',
    minutes: 8,
    analogy:
      'Think of this fixture like a **workbench** where every drawer (`array`, `map`, `stack`, `queue`, `linked-list`, `tree`, `vars`) is laid out side by side so we can verify each piece.',
    clues: [
      'Two pointers sharing the same index stay stacked and readable.',
      'Linked-list arrows curve cleanly when pointing backwards or to `null`.',
      'Empty structures and long text values never break a 375px screen.',
    ],
    blocks: [
      {
        kind: 'text',
        text: 'This text block verifies **bold emphasis**, inline `code_with_underscores`, and Python power syntax like `2 ** 3` inside code.\n\nSecond paragraph confirms spacing between paragraphs stays calm and legible.',
      },
      {
        kind: 'tip',
        title: 'Accessibility reminder',
        text: 'Every tone (**active**, **good**, **bad**, **muted**) pairs colour with a border style and symbol (`●`, `✓`, `✕`, `–`).',
      },
      {
        kind: 'code',
        code: 'def sample_sum(nums):\n    total = 0\n    for x in nums:\n        total += x\n    return total',
        caption: 'Standalone code block with line numbers and an optional caption.',
      },
      {
        kind: 'visual',
        visual: {
          title: 'Array, Map, Stack, Queue & Vars Walkthrough',
          code: [
            'left, right = 0, 0',
            'seen = {}',
            'stack = []',
            'queue = []',
            'while right < len(nums):',
            '    seen[nums[right]] = right',
            '    right += 1',
          ].join('\n'),
          frames: [
            {
              caption: 'Step 1 starts with **empty** structures to verify every empty state cleanly.',
              lines: [1, 2, 3, 4],
              panels: [
                { kind: 'array', label: 'nums (empty edge case)', values: [] },
                { kind: 'map', label: 'seen', entries: [] },
                { kind: 'stack', label: 'call_stack', items: [] },
                { kind: 'queue', label: 'bfs_queue', items: [] },
                {
                  kind: 'vars',
                  label: 'State',
                  vars: [
                    { name: 'left', value: '0' },
                    { name: 'right', value: '0' },
                  ],
                },
              ],
            },
            {
              caption:
                'Both `left` and `right` pointers share index **0** with a window bracket and mixed tones.',
              lines: [5, 6],
              panels: [
                {
                  kind: 'array',
                  label: 'nums',
                  values: [2, 7, 11, 15, 'very_long_value_12345'],
                  tones: { 0: 'active', 1: 'good', 2: 'bad', 3: 'muted' },
                  pointers: [
                    { name: 'left', index: 0 },
                    { name: 'right', index: 0 },
                    { name: 'end', index: 4 },
                  ],
                  window: { start: 0, end: 2 },
                },
                {
                  kind: 'map',
                  label: 'seen',
                  entries: [
                    { key: '2', value: 'index 0', tone: 'active' },
                    { key: 'long_composite_key_alpha', value: 'long_explanatory_value_99', tone: 'good' },
                    { key: 'bad_key', value: 'rejected', tone: 'bad' },
                    { key: 'old_key', value: 'ruled out', tone: 'muted' },
                  ],
                },
                {
                  kind: 'stack',
                  label: 'call_stack',
                  items: ['base_frame', 'middle_item', 'top_element'],
                  topTone: 'active',
                },
                {
                  kind: 'queue',
                  label: 'bfs_queue',
                  items: ['node_A', 'node_B', 'node_C', 'long_node_label_D'],
                  frontTone: 'good',
                },
                {
                  kind: 'vars',
                  label: 'State',
                  vars: [
                    { name: 'left', value: '0' },
                    { name: 'right', value: '1' },
                    { name: 'found', value: 'True' },
                  ],
                },
              ],
            },
          ],
        },
      },
      {
        kind: 'visual',
        visual: {
          title: 'Linked List (Backward Arrows & Null Pointers) + Binary Tree',
          code: [
            'prev = None',
            'curr = head',
            'while curr:',
            '    nxt = curr.next',
            '    curr.next = prev',
            '    prev, curr = curr, nxt',
          ].join('\n'),
          frames: [
            {
              caption: 'Empty linked list and empty tree with `prev` and `curr` pointing to `null`.',
              lines: [1],
              panels: [
                {
                  kind: 'linked-list',
                  label: 'Empty list',
                  nodes: [],
                  pointers: [
                    { name: 'prev', nodeId: null },
                    { name: 'curr', nodeId: null },
                  ],
                },
                {
                  kind: 'tree',
                  label: 'Empty tree',
                  rootId: null,
                  nodes: [],
                },
              ],
            },
            {
              caption:
                'Reversing in progress: node `1` points to `null`, node `2` points **backwards** to `1`, and `prev` + `saved` share node `2`.',
              lines: [4, 5],
              panels: [
                {
                  kind: 'linked-list',
                  label: 'Reversing list',
                  nodes: [
                    { id: 'n1', value: '1', next: null, tone: 'good' },
                    { id: 'n2', value: '2', next: 'n1', tone: 'active' },
                    { id: 'n3', value: 'long_node_val', next: 'n4', tone: 'muted' },
                    { id: 'n4', value: '4', next: null, tone: 'bad' },
                  ],
                  pointers: [
                    { name: 'prev', nodeId: 'n2' },
                    { name: 'saved', nodeId: 'n2' },
                    { name: 'curr', nodeId: 'n3' },
                    { name: 'tail_next', nodeId: null },
                  ],
                },
                {
                  kind: 'tree',
                  label: 'Binary tree',
                  rootId: 'r',
                  nodes: [
                    { id: 'r', value: '10', left: 'l', right: 'ri', tone: 'active' },
                    { id: 'l', value: '5', left: 'll', right: 'lr', tone: 'good' },
                    { id: 'ri', value: '15_wide', left: null, right: 'rr', tone: 'muted' },
                    { id: 'll', value: '2', left: null, right: null },
                    { id: 'lr', value: '7', left: null, right: null, tone: 'bad' },
                    { id: 'rr', value: '20', left: null, right: null },
                  ],
                },
              ],
            },
          ],
        },
      },
      {
        kind: 'quiz',
        question: 'In Python, what does `True == 1` evaluate to?',
        options: [
          {
            text: '`True` — because `bool` is a subclass of `int` in Python.',
            correct: true,
            why: 'Right! Python treats `True == 1` as `True`, which is why our test runner checks types as well as values.',
          },
          {
            text: '`False` — Python never compares booleans and integers.',
            correct: false,
            why: 'Not quite. In Python, `isinstance(True, int)` is actually `True`, so `True == 1` returns `True`.',
          },
        ],
      },
    ],
    exercises: [
      {
        title: 'Has Duplicate (Bool vs Int Check)',
        prompt:
          'Return `True` if any number appears more than once in `nums`, otherwise return `False`.\n\nTry printing intermediate values with `print(...)` to inspect your loop.',
        difficulty: 'warm-up',
        leetcodeUrl: 'https://leetcode.com/problems/contains-duplicate/',
        functionName: 'has_duplicate',
        starterCode: 'def has_duplicate(nums):\n    # Write your solution here\n    return False\n',
        hints: [
          'A Python `set` lets you check `if x in seen:` in `O(1)` average time.',
          'Loop through `nums`. If `x` is already in `seen`, return `True`; otherwise add `x` to `seen`.',
        ],
        breakdown: { idea: 'The trick.', example: 'nums = [1]', steps: [{ say: 'Do it.', see: '1', lines: [2] }] },
        solution:
          'def has_duplicate(nums):\n    seen = set()\n    for x in nums:\n        if x in seen:\n            return True\n        seen.add(x)\n    return False\n',
        solutionNotes:
          'We keep a **set** of numbers we have already visited. As soon as a number shows up a second time, we return `True`.',
        complexity: {
          time: 'O(n)',
          space: 'O(n)',
          why: 'Each number is checked and inserted into the set at most once.',
        },
        tests: [
          { args: [[1, 2, 3, 1]], expected: true },
          { args: [[1, 2, 3, 4]], expected: false },
          { args: [[]], expected: false },
        ],
      },
    ],
  },
  {
    id: 'fixture-second-lesson',
    title: 'Second Fixture Lesson',
    tagline: 'Verifies Next/Previous lesson links and home path progress.',
    minutes: 4,
    analogy: 'A second stepping stone on the path.',
    clues: ['Helps verify navigation between lessons.'],
    blocks: [
      {
        kind: 'text',
        text: 'This short lesson verifies previous/next pagination and completion toggling when a lesson has no exercises.',
      },
    ],
    exercises: [],
  },
]

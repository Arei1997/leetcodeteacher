import type { Lesson } from '../types'
import { array, map, vars, visual } from './trace'

const brackets = '[({})]()'
const openingFor = new Map([[')', '('], [']', '['], ['}', '{']])
const pairs = [...openingFor].map(([closing, opening]) => opening + closing)

export const stacks: Lesson = {
  id: 'stacks',
  title: 'Stacks',
  tagline: 'Handle the most recent unfinished item first.',
  minutes: 18,
  analogy: 'When you pile clean plates, each new plate goes on top. The next plate you pick up is the most recently added one. A stack keeps things in that same order, which is handy when the newest unfinished job must be completed first.',
  clues: [
    'Each closing mark belongs to the newest opening mark still waiting.',
    'You need to undo the most recent action first.',
    'A problem contains layers that have to close from the inside out.',
  ],
  blocks: [
    { kind: 'text', text: 'A **stack** gives you access to the newest item first. With a Python list, `append(item)` adds to the top and `pop()` removes and returns the top. The top is the last list item, so `stack[-1]` lets you read it without removing it. Check that the stack has items before reading or popping.' },
    { kind: 'text', text: 'For brackets, a valid closing mark must match the newest opening mark that is still waiting. In `[()]`, the round pair closes while the outer square pair is still waiting. `[(])` crosses the pairs, so it is invalid.' },
    { kind: 'text', text: 'One way to check is to remove adjacent pairs and rescan what remains. `pair in ["()", "[]", "{}"]` checks whether the two neighboring characters match one of the three complete pairs.' },
    { kind: 'text', text: 'A **slice** takes a piece of a string or list. `symbols[:index]` is the piece before index, and `symbols[index + 2:]` is the piece after the removed pair. `break` exits the current loop, so the next scan starts from the beginning.' },
    visual('Keep rescanning for an adjacent pair', `def balanced_by_removal(symbols):
    while len(symbols) > 0:
        removed = False
        for index in range(len(symbols) - 1):
            pair = symbols[index] + symbols[index + 1]
            if pair in ["()", "[]", "{}"]:
                symbols = symbols[:index] + symbols[index + 2:]
                removed = True
                break
        if removed == False:
            return False
    return True`, emit => {
      let symbols = brackets
      while (symbols.length > 0) {
        let removed = false
        for (let index = 0; index < symbols.length - 1; index += 1) {
          const pair = symbols[index]! + symbols[index + 1]!
          if (pairs.includes(pair)) {
            emit(['            pair = symbols[index] + symbols[index + 1]', '            if pair in ["()", "[]", "{}"]:'],
              `${pair} is a matching pair. Its two brackets close each other, so it is safe to remove.`,
              array('Brackets remaining', [...symbols], { window: { start: index, end: index + 1 }, tones: { [index]: 'good', [index + 1]: 'good' } }))
            symbols = symbols.slice(0, index) + symbols.slice(index + 2)
            removed = true
            emit(['                symbols = symbols[:index] + symbols[index + 2:]', '                break'],
              `${pair} is gone. Restart the scan, because removing it may have brought another pair together.`, array('Brackets remaining', [...symbols]))
            break
          }
          emit(['            pair = symbols[index] + symbols[index + 1]', '            if pair in ["()", "[]", "{}"]:'],
            `${pair} is not an adjacent matching pair. Check the next position for a pair we can safely remove.`,
            array('Brackets remaining', [...symbols], { window: { start: index, end: index + 1 } }))
        }
        if (!removed) {
          emit('            return False', 'Brackets remain, and no adjacent pair can close. The result is False.', array('Brackets remaining', [...symbols]), vars('Result', { balanced: 'False' }))
          return
        }
      }
      emit('    return True', 'All brackets were removed in matching pairs. The result is True.', vars('Result', { balanced: 'True' }))
    }),
    { kind: 'text', text: 'A stack handles the same nesting in one pass. Save each opener when you meet it. On a closer, use a dictionary to find its required opener. An empty stack or a different opener at the top means the closer can’t be matched.' },
    visual('Match against the top of a stack', `def balanced_brackets(symbols):
    opening_for = {")": "(", "]": "[", "}": "{"}
    stack = []
    for index in range(len(symbols)):
        symbol = symbols[index]
        if symbol in opening_for:
            if len(stack) == 0:
                return False  # No opener is waiting.
            if stack[-1] != opening_for[symbol]:
                return False
            stack.pop()
        else:
            stack.append(symbol)
    return len(stack) == 0`, emit => {
      const stack: string[] = []
      for (const [index, symbol] of [...brackets].entries()) {
        const input = array('Brackets', [...brackets], { pointers: [{ name: 'symbol', index }] })
        const needed = openingFor.get(symbol)
        if (needed === undefined) {
          stack.push(symbol)
          emit('            stack.append(symbol)', `Put ${symbol} on top because it is the newest opener waiting to close.`, input, { kind: 'stack', label: 'Waiting openers', items: [...stack], topTone: 'active' })
        } else if (stack.length === 0) {
          emit('                return False  # No opener is waiting.', `${symbol} has no waiting opener. The result is False.`, input, vars('Result', { balanced: 'False' }))
          return
        } else if (stack.at(-1) !== needed) {
          emit(['            if stack[-1] != opening_for[symbol]:', '                return False'], `${symbol} needs ${needed}, but the top opener is ${stack.at(-1)}. The result is False because the order cannot be repaired later.`, input, { kind: 'stack', label: 'Waiting openers', items: [...stack], topTone: 'bad' }, vars('Result', { balanced: 'False' }))
          return
        } else {
          emit('            if stack[-1] != opening_for[symbol]:', `${symbol} needs ${needed}, and ${needed} is on top. They match.`, input, { kind: 'stack', label: 'Waiting openers', items: [...stack], topTone: 'good' })
          stack.pop()
          emit('            stack.pop()', `The pair is complete, so take ${needed} off the stack.`, input, { kind: 'stack', label: 'Waiting openers', items: [...stack] })
        }
      }
      const balanced = stack.length === 0
      emit('    return len(stack) == 0', balanced ? 'The stack is empty after the scan. Every opener closed in order, so return True.' : 'Some openers are still waiting at the end. Return False.',
        { kind: 'stack', label: 'Waiting openers', items: [...stack] }, vars('Result', { balanced: balanced ? 'True' : 'False' }))
    }),
    {
      kind: 'quiz',
      question: 'After reading `[(`, the next character is `]`. Why does the stack report a problem?',
      options: [
        { text: 'The square bracket isn’t waiting anywhere.', correct: false, why: 'The square opener is waiting lower in the stack. Its position is the reason it can’t be closed yet.' },
        { text: 'The newest waiting opener is round, so it has to close first.', correct: true, why: 'Closing the square bracket first would cross the pairs. Only the opener on top is eligible to close.' },
        { text: 'The stack should read further to find a round closing bracket.', correct: false, why: 'Once a closer crosses an open pair, later characters can’t fix that ordering.' },
      ],
    },
    {
      kind: 'quiz',
      question: 'You reached the end of `(()`. What does the stack tell you?',
      options: [
        { text: 'One round opener remains, so the input is invalid.', correct: true, why: 'The closer matched the newer opener. The first opener is still waiting when the input ends.' },
        { text: 'The input is valid because every closer got a partner.', correct: false, why: 'Every opener also needs a partner. Checking that the stack is empty catches leftover openers.' },
        { text: 'The stack must contain a closing bracket.', correct: false, why: 'This algorithm pushes openers only. A closer either pops a matching opener or causes an early return.' },
      ],
    },
  ],
  exercises: [
    {
      title: 'Undo the last sticker',
      prompt: 'Read a list of `actions`. An action is either the name of a sticker to add or the string `"undo"`, which removes the latest sticker still present. An undo on an empty stack has no effect. Return the remaining sticker names in the order they were added.',
      difficulty: 'warm-up',
      functionName: 'remaining_stickers',
      starterCode: 'def remaining_stickers(actions):\n    pass',
      hints: ['The sticker you remove is the one you added most recently.', 'Keep the remaining stickers in a list. Add new stickers with append.', 'On an undo, pop only if len(stickers) > 0. Return the list after processing all actions.'],
      breakdown: {
        idea: 'Pile the stickers up. Undo takes the top one off.',
        example: 'actions = star, leaf, undo, moon',
        steps: [
          { say: 'Start with an empty pile.', see: 'stickers = []', lines: [2],
            panels: [{ kind: 'stack', label: 'Pile', items: [] }] },
          { say: 'Go through the actions in order.', see: 'star, then leaf, then undo, then moon', lines: [3],
            panels: [array('actions', ['star', 'leaf', 'undo', 'moon'], { pointers: [{ name: 'action', index: 0 }], tones: { 0: 'active' } })] },
          { say: 'Is it undo? Take off the top sticker, if there is one.', see: 'star, leaf becomes star', lines: [4, 5, 6],
            panels: [array('actions', ['star', 'leaf', 'undo', 'moon'], { pointers: [{ name: 'action', index: 2 }], tones: { 0: 'muted', 1: 'muted', 2: 'active' } }), { kind: 'stack', label: 'Pile', items: ['star'] }] },
          { say: 'Anything else? Put it on top.', see: 'star becomes star, moon', lines: [7, 8],
            panels: [array('actions', ['star', 'leaf', 'undo', 'moon'], { pointers: [{ name: 'action', index: 3 }], tones: { 0: 'muted', 1: 'muted', 2: 'muted', 3: 'active' } }), { kind: 'stack', label: 'Pile', items: ['star', 'moon'], topTone: 'good' }] },
          { say: 'After the last action, return the pile.', see: 'star, moon', lines: [9],
            panels: [{ kind: 'stack', label: 'Pile', items: ['star', 'moon'] }] },
        ],
      },
      solution: `def remaining_stickers(actions):
    stickers = []
    for action in actions:
        if action == "undo":
            if len(stickers) > 0:
                stickers.pop()
        else:
            stickers.append(action)
    return stickers`,
      solutionNotes: 'Appending and popping at the same end preserve the order of the remaining stickers.',
      complexity: { time: 'O(n)', space: 'O(n) for the sticker list', why: 'Each action takes constant time on average across the sequence and the list can hold every sticker.' },
      tests: [
        { args: [['star', 'leaf', 'undo', 'moon']], expected: ['star', 'moon'] },
        { args: [[]], expected: [] }, { args: [['undo', 'undo']], expected: [] },
        { args: [['leaf', 'undo', 'undo', 'star']], expected: ['star'] },
        { args: [['star', 'star', 'undo']], expected: ['star'] },
      ],
    },
    {
      title: 'Check the bracket pairs',
      prompt: 'A label is made from the six bracket characters `(`, `)`, `[`, `]`, `{`, and `}`. Return `True` if every opener has a matching closer and the pairs are properly nested. An empty label is valid. For example, `([])` is valid and `([)]` is invalid.',
      difficulty: 'easy',
      leetcodeUrl: 'https://leetcode.com/problems/valid-parentheses/',
      functionName: 'balanced_brackets',
      starterCode: 'def balanced_brackets(symbols):\n    pass',
      hints: ['Which opener must the next closer match?', 'Save each opener on a stack. A dictionary can tell you the opener required for each closer.', 'On a closer, return False if the stack is empty or its top differs from the required opener. Otherwise pop. End by checking that the stack is empty.'],
      breakdown: {
        idea: 'The last bracket opened must be the first one closed.',
        example: 'symbols = ([])',
        steps: [
          { say: 'Write down which opener each closer needs. Start an empty pile.', see: '] needs [', lines: [2, 3],
            panels: [map('Closer, and the opener it needs', new Map<string | number, string | number>([[')', '('], [']', '['], ['}', '{']])), { kind: 'stack', label: 'Pile', items: [] }] },
          { say: 'Go through the brackets in order.', see: '( then [ then ] then )', lines: [4],
            panels: [array('symbols', ['(', '[', ']', ')'], { pointers: [{ name: 'symbol', index: 0 }], tones: { 0: 'active' } })] },
          { say: 'A closer? If the top of the pile is not its opener, return False.', see: '] needs [, and [ is on top. Good.', lines: [5, 6, 7, 8, 9],
            panels: [array('symbols', ['(', '[', ']', ')'], { pointers: [{ name: 'symbol', index: 2 }], tones: { 0: 'muted', 1: 'muted', 2: 'active' } }), { kind: 'stack', label: 'Pile', items: ['(', '['], topTone: 'good' }] },
          { say: 'If it matches, take the opener off the pile.', see: '([ becomes (', lines: [10],
            panels: [array('symbols', ['(', '[', ']', ')'], { pointers: [{ name: 'symbol', index: 2 }], tones: { 0: 'muted', 1: 'muted', 2: 'good' } }), { kind: 'stack', label: 'Pile', items: ['('] }] },
          { say: 'An opener? Put it on top of the pile.', see: '( becomes ([', lines: [11, 12],
            panels: [array('symbols', ['(', '[', ']', ')'], { pointers: [{ name: 'symbol', index: 1 }], tones: { 0: 'muted', 1: 'active' } }), { kind: 'stack', label: 'Pile', items: ['(', '['], topTone: 'active' }] },
          { say: 'At the end, the pile must be empty.', see: 'It is empty, so return True', lines: [13],
            panels: [array('symbols', ['(', '[', ']', ')'], { tones: { 0: 'good', 1: 'good', 2: 'good', 3: 'good' } }), { kind: 'stack', label: 'Pile', items: [] }] },
        ],
      },
      solution: `def balanced_brackets(symbols):
    opening_for = {")": "(", "]": "[", "}": "{"}
    stack = []
    for symbol in symbols:
        if symbol in opening_for:
            if len(stack) == 0:
                return False
            if stack[-1] != opening_for[symbol]:
                return False
            stack.pop()
        else:
            stack.append(symbol)
    return len(stack) == 0`,
      solutionNotes: 'The top of the stack represents the innermost open pair. A closer can finish only that pair. An empty stack at the end confirms that every pair finished.',
      complexity: { time: 'O(n)', space: 'O(n)', why: 'Each character is read once. A string of only openers puts n items on the stack.' },
      tests: [
        { args: [''], expected: true }, { args: ['[({})]()'], expected: true },
        { args: ['([)]'], expected: false }, { args: [']'], expected: false },
        { args: ['(()'], expected: false }, { args: ['{}[]()'], expected: true },
        { args: ['(])'], expected: false }, { args: ['()}'], expected: false },
      ],
    },
  ],
}

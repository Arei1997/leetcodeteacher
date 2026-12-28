import type { Lesson } from '../types'
import { array, map, vars, visual } from './trace'

const scores = [4, -2, 3, 5, 1]
const width = 3
const letters = [...'abbae']

export const slidingWindow: Lesson = {
  id: 'sliding-window',
  title: 'Sliding window',
  tagline: 'Reuse work across overlapping stretches of a list or string.',
  minutes: 21,
  analogy: 'Lay a cardboard frame over three photos in a long strip. When you slide the frame one photo to the right, two photos stay visible. Only one leaves and one arrives, so you can update your notes about the visible photos without starting over.',
  clues: [
    'The answer is about a stretch of neighboring values or characters.',
    'Neighboring stretches overlap enough to reuse work.',
    'You can update the information you need when a value enters or leaves.',
  ],
  blocks: [
    { kind: 'text', text: 'A **window** is the continuous stretch from a left index to a right index, including both ends. A fixed window always has the same length. When you slide forward by one, exactly one item leaves and one arrives.' },
    { kind: 'text', text: 'To compare sums of three neighboring scores, you can add up each window separately. The next window overlaps the last one, so this adds many of the same numbers again.' },
    { kind: 'text', text: '`None` is Python’s value for “nothing here yet,” and `is None` checks for it. The word `or` lets either condition trigger the update. Here we save the sum if there is no best yet or if the new total improves it.' },
    visual('Add each window from scratch', `def best_sum_slow(scores, width):
    best = None
    for left in range(len(scores) - width + 1):
        total = 0
        for index in range(left, left + width):
            total = total + scores[index]
        if best is None or total > best:
            best = total
    return best`, emit => {
      let best: number | null = null
      for (let left = 0; left <= scores.length - width; left += 1) {
        let total = 0
        const end = left + width - 1
        for (let index = left; index <= end; index += 1) {
          total += scores[index]!
          emit('            total = total + scores[index]', `Add ${scores[index]} to this window’s own total. Every new window starts counting from zero.`,
            array('Scores', scores, { window: { start: left, end }, pointers: [{ name: 'index', index }] }), vars('Partial sum', { total }))
        }
        if (best === null || total > best) {
          best = total
          emit('            best = total', `Save ${best} because this is the first complete sum or it improves on the best so far.`, array('Scores', scores, { window: { start: left, end } }), vars('Best sum so far', { best }))
        }
      }
      emit('    return best', `After adding each window from scratch, the best sum is ${best}.`, vars('Result', { best: best ?? 'None' }))
    }),
    visual('Subtract the old score, add the new one', `def best_sum(scores, width):
    total = 0
    for index in range(width):
        total = total + scores[index]
    best = total
    for right in range(width, len(scores)):
        total = total - scores[right - width] + scores[right]
        if total > best:
            best = total
    return best`, emit => {
      let total = 0
      for (let index = 0; index < width; index += 1) {
        total += scores[index]!
        emit('        total = total + scores[index]', `Add ${scores[index]} while preparing the first window. This is the only window built item by item.`,
          array('Scores', scores, { window: { start: 0, end: width - 1 }, pointers: [{ name: 'index', index }] }), vars('Partial sum', { total }))
      }
      let best = total
      emit('    best = total', `The first full window has sum ${best}. Save it as the starting best, even if it is negative.`,
        array('Scores', scores, { window: { start: 0, end: width - 1 } }), vars('Best sum so far', { best }))
      for (let right = width; right < scores.length; right += 1) {
        const outgoing = right - width
        total = total - scores[outgoing]! + scores[right]!
        emit('        total = total - scores[right - width] + scores[right]',
          `Subtract the outgoing ${scores[outgoing]} and add the incoming ${scores[right]}. The shared scores are already included, so the new total is ${total}.`,
          array('Scores', scores, { window: { start: outgoing + 1, end: right }, tones: { [outgoing]: 'muted', [right]: 'active' }, pointers: [{ name: 'outgoing', index: outgoing }, { name: 'right', index: right }] }),
          vars('Window sum', { total }))
        if (total > best) {
          best = total
          emit('            best = total', `Save ${best} because this window beats the best sum so far.`,
            array('Scores', scores, { window: { start: outgoing + 1, end: right } }), vars('Best sum so far', { best }))
        }
      }
      emit('    return best', `Reusing the overlapping sums gives the same best sum of ${best}.`, vars('Result', { best }))
    }),
    {
      kind: 'quiz',
      question: 'A window with scores `[4, -2, 3]` has sum 5. It slides to `[-2, 3, 5]`. How do you get the new sum?',
      options: [
        { text: 'Subtract 4 and add 5 to get 6.', correct: true, why: 'Four leaves, five enters, and the overlapping scores are already included.' },
        { text: 'Just add 5 to get 10.', correct: false, why: 'That keeps the outgoing four in the total, so your sum would cover four scores.' },
        { text: 'Subtract -2 and add 5 to get 12.', correct: false, why: 'Negative two stays in the window. Subtract the score at the old left edge.' },
      ],
    },
    { kind: 'text', text: 'A **variable window** can change length. For a stretch with no repeated characters, add each new character on the right. A dictionary remembers the last index of each character. If a duplicate was inside the window, move the left edge to just after that older copy.' },
    { kind: 'text', text: 'An older copy before the left edge can stay in the dictionary. It is already outside the window. Once the current window has no repeats, its length is `right - left + 1`, where the extra one counts both ends.' },
    visual('Move left only for a repeat inside the window', `def longest_distinct(text):
    left = 0
    best = 0
    last = {}
    for right in range(len(text)):
        letter = text[right]
        earlier = last.get(letter, -1)
        if earlier >= left:
            left = earlier + 1
        last[letter] = right
        length = right - left + 1
        if length > best:
            best = length
    return best`, emit => {
      let left = 0
      let best = 0
      const last = new Map<string, number>()
      letters.forEach((letter, right) => {
        const earlier = last.get(letter) ?? -1
        const repeatedInside = earlier >= left
        if (repeatedInside) left = earlier + 1
        const lines = ['        earlier = last.get(letter, -1)', '        if earlier >= left:']
        if (repeatedInside) lines.push('            left = earlier + 1')
        const reason = repeatedInside ? `The earlier ${letter} is at index ${earlier} inside the window. Move left past it to restore a stretch with no repeats.`
          : earlier < 0 ? `This is the first ${letter}. Keep the left edge so you keep the whole usable stretch.`
            : `The earlier ${letter} is already outside the window. Keep the left edge where it is.`
        emit(lines, reason, array('Characters', letters, { window: { start: left, end: right }, pointers: [{ name: 'right', index: right }] }), map('Previous positions', last))
        last.set(letter, right)
        const length = right - left + 1
        const improved = length > best
        if (improved) best = length
        const updateLines = ['        last[letter] = right', '        length = right - left + 1', '        if length > best:']
        if (improved) updateLines.push('            best = length')
        emit(updateLines, `Record the newest position of ${letter} so the next lookup uses it. The window is ${length} ${length === 1 ? 'character' : 'characters'} long and the best so far is ${best}.`,
          array('Characters', letters, { window: { start: left, end: right } }), map('Latest positions', last), vars('Lengths', { length, best }))
      })
      emit('    return best', `The longest stretch with distinct characters has length ${best}.`, vars('Result', { best }))
    }),
    {
      kind: 'quiz',
      question: 'In `abba`, after reading the second b, the left edge is at index 2. The next a was last seen at index 0. What should happen to left?',
      options: [
        { text: 'Keep it at 2.', correct: true, why: 'The old a is outside the window. Keeping the left edge at two preserves the valid stretch ba.' },
        { text: 'Move it back to 1.', correct: false, why: 'Moving backward would bring the old b into the window again, causing a repeat.' },
        { text: 'Move it to 3.', correct: false, why: 'The b at index two can stay. Removing it would shorten a valid window.' },
      ],
    },
  ],
  exercises: [
    {
      title: 'Find the best average score',
      prompt: 'Find the greatest average across all stretches of exactly `width` neighboring scores in `scores`. Return the average as a number. The average is the sum divided by `width` using `/`, which can return a fractional result. Scores can be negative, and `width` is at least 1 and no larger than the list length.',
      difficulty: 'warm-up',
      leetcodeUrl: 'https://leetcode.com/problems/maximum-average-subarray-i/',
      functionName: 'best_average',
      starterCode: 'def best_average(scores, width):\n    pass',
      hints: ['All the windows have the same width, so the one with the greatest sum also has the greatest average.', 'When right points at the newly included item, right - width points at the item leaving.', 'Subtract the outgoing score and add the incoming score to total. Track the greatest sum as best and finish by returning best / width.'],
      breakdown: {
        idea: 'Slide a window along the scores. One score leaves and one joins.',
        example: 'scores = [4, -2, 3, 5, 1], width = 3',
        steps: [
          { say: 'Add up the first window.', see: '4 + -2 + 3 = 5', lines: [2, 3, 4],
            panels: [array('scores', [4, -2, 3, 5, 1], { window: { start: 0, end: 2 } }), vars('Notes', { total: 5 })] },
          { say: 'Call that the best so far.', see: 'best = 5', lines: [5],
            panels: [array('scores', [4, -2, 3, 5, 1], { window: { start: 0, end: 2 } }), vars('Notes', { total: 5, best: 5 })] },
          { say: 'Slide along. Take off the score leaving, add the one joining.', see: '5 - 4 + 5 = 6', lines: [6, 7],
            panels: [array('scores', [4, -2, 3, 5, 1], { tones: { 0: 'muted', 3: 'good' }, window: { start: 1, end: 3 } }), vars('Notes', { total: 6, best: 5 })] },
          { say: 'Is the new total bigger? Save it.', see: '6 > 5, so best = 6', lines: [8, 9],
            panels: [array('scores', [4, -2, 3, 5, 1], { window: { start: 1, end: 3 } }), vars('Notes', { total: 6, best: 6 })] },
          { say: 'At the end, divide the best total by the width.', see: '9 / 3 = 3', lines: [10],
            panels: [array('scores', [4, -2, 3, 5, 1], { tones: { 2: 'good', 3: 'good', 4: 'good' }, window: { start: 2, end: 4 } }), vars('Notes', { total: 9, best: 9 })] },
        ],
      },
      solution: `def best_average(scores, width):
    total = 0
    for index in range(width):
        total = total + scores[index]
    best = total
    for right in range(width, len(scores)):
        total = total - scores[right - width] + scores[right]
        if total > best:
            best = total
    return best / width`,
      solutionNotes: 'The outgoing and incoming scores are the only changes between neighbors. Every window uses the same positive divisor, so it is enough to track the largest sum and divide at the end.',
      complexity: { time: 'O(n)', space: 'O(1)', why: 'After the first window, each new position takes one subtraction and one addition. Only a few numbers are kept.' },
      tests: [
        { args: [[4, -2, 3, 5, 1], 3], expected: 3 }, { args: [[-5], 1], expected: -5 },
        { args: [[-7, -3, -4], 2], expected: -3.5 }, { args: [[2, 8, 3], 1], expected: 8 },
        { args: [[2, -3, 1], 3], expected: 0 }, { args: [[0, 0, 0], 2], expected: 0 },
        { args: [[10, 8, -5, -5], 2], expected: 9 },
      ],
    },
    {
      title: 'Longest stretch of different characters',
      prompt: 'Read the text `text` in order. Return the length of the longest continuous stretch where every character appears at most once. Count spaces and punctuation like any other character. Empty text gives zero.',
      difficulty: 'medium',
      leetcodeUrl: 'https://leetcode.com/problems/longest-substring-without-repeating-characters/',
      functionName: 'longest_distinct',
      starterCode: 'def longest_distinct(text):\n    pass',
      hints: ['Grow a repeat-free window by reading one new character at a time.', 'Keep a dictionary of last positions. If the new character was last seen at or after left, move left past that position.', 'After moving left if needed, save the new position and compare right - left + 1 with the best length.'],
      breakdown: {
        idea: 'Stretch a window to the right. If a letter repeats, move the left edge past it.',
        example: 'text = abbae',
        steps: [
          { say: 'Start with left and best at 0, and nothing seen.', see: 'left = 0, best = 0, last = {}', lines: [2, 3, 4],
            panels: [array('text', ['a', 'b', 'b', 'a', 'e'], { pointers: [{ name: 'left', index: 0 }] }), map('Letter, and where it was last seen', new Map<string | number, string | number>([]))] },
          { say: 'Go letter by letter. Where did you last see it?', see: 'Second b: last seen in box 1', lines: [5, 6, 7],
            panels: [array('text', ['a', 'b', 'b', 'a', 'e'], { pointers: [{ name: 'left', index: 0 }, { name: 'right', index: 2 }], tones: { 1: 'bad', 2: 'active' }, window: { start: 0, end: 1 } }), map('Letter, and where it was last seen', new Map<string | number, string | number>([['a', 0], ['b', 1]]))] },
          { say: 'Is that inside the window? Move left just past it.', see: '1 >= 0, so left = 2', lines: [8, 9],
            panels: [array('text', ['a', 'b', 'b', 'a', 'e'], { pointers: [{ name: 'left', index: 2 }, { name: 'right', index: 2 }], tones: { 0: 'muted', 1: 'muted', 2: 'active' }, window: { start: 2, end: 2 } }), map('Letter, and where it was last seen', new Map<string | number, string | number>([['a', 0], ['b', 1]]))] },
          { say: 'Save where this letter is now.', see: 'last[b] = 2', lines: [10],
            panels: [array('text', ['a', 'b', 'b', 'a', 'e'], { pointers: [{ name: 'left', index: 2 }, { name: 'right', index: 2 }], tones: { 0: 'muted', 1: 'muted', 2: 'active' }, window: { start: 2, end: 2 } }), map('Letter, and where it was last seen', new Map<string | number, string | number>([['a', 0], ['b', 2]]))] },
          { say: 'Measure the window. Save it if it is the longest.', see: 'At e: 4 - 2 + 1 = 3, so best = 3', lines: [11, 12, 13],
            panels: [array('text', ['a', 'b', 'b', 'a', 'e'], { pointers: [{ name: 'left', index: 2 }, { name: 'right', index: 4 }], tones: { 0: 'muted', 1: 'muted', 2: 'good', 3: 'good', 4: 'good' }, window: { start: 2, end: 4 } }), vars('Notes', { length: 3, best: 3 })] },
          { say: 'After the last letter, return best.', see: '3', lines: [14],
            panels: [vars('Notes', { best: 3 })] },
        ],
      },
      solution: `def longest_distinct(text):
    left = 0
    best = 0
    last = {}
    for right in range(len(text)):
        letter = text[right]
        earlier = last.get(letter, -1)
        if earlier >= left:
            left = earlier + 1
        last[letter] = right
        length = right - left + 1
        if length > best:
            best = length
    return best`,
      solutionNotes: 'The window is always as long as possible for its current right edge. Only a repeat inside the current window forces the left edge forward.',
      complexity: { time: 'O(n) on average', space: 'O(k)', why: 'Each character takes a constant number of dictionary operations. The dictionary stores one entry per distinct character, of which there are k.' },
      tests: [
        { args: ['abbae'], expected: 3 }, { args: [''], expected: 0 },
        { args: ['aaaa'], expected: 1 }, { args: ['a b!'], expected: 4 },
        { args: ['pwwkew'], expected: 3 }, { args: ['dvdf'], expected: 3 },
      ],
    },
  ],
}

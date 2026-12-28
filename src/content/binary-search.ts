import type { Lesson, Tone } from '../types'
import { array, vars, visual } from './trace'

const lockers = [2, 5, 9, 12, 17, 23, 30]
const target = 17

export const binarySearch: Lesson = {
  id: 'binary-search',
  title: 'Binary search',
  tagline: 'Look in the middle and keep only the half that can still match.',
  minutes: 17,
  analogy: 'When you open a printed address book near the middle and see the letter M, you know where to keep looking for Singh. You can ignore the earlier half because the names were sorted before you started.',
  clues: [
    'The values are sorted and you can read the middle item directly.',
    'Each comparison can tell you which side is still possible.',
    'You need a value’s exact location or the point where it belongs.',
  ],
  blocks: [
    { kind: 'text', text: 'A scan checks one position at a time, so a long sorted list can still take a long time to search. **Binary search** keeps a range of possible positions and uses the middle value to rule out about half of that range on each miss.' },
    visual('Check lockers from the start', `def find_locker_slow(lockers, target):
    for index in range(len(lockers)):
        if lockers[index] == target:
            return index
    return -1`, emit => {
      for (const [index, locker] of lockers.entries()) {
        const found = locker === target
        emit('        if lockers[index] == target:',
          found ? `Locker ${locker} matches. Everything earlier has already been checked.` : `Locker ${locker} differs from ${target}. This scan moves forward by one locker.`,
          array('Locker numbers', lockers, { pointers: [{ name: 'index', index }], tones: { [index]: found ? 'good' : 'active' } }))
        if (found) {
          emit('            return index', `The scan found locker ${target} at index ${index} after ${index + 1} checks.`, vars('Result', { index, checks: index + 1 }))
          return
        }
      }
      emit('    return -1', 'No locker matches. Return -1 after checking them all.', vars('Result', { index: -1, checks: lockers.length }))
    }),
    { kind: 'text', text: 'Start with `left = 0` and `right = len(lockers) - 1`, including both ends. `(left + right) // 2` chooses the lower of the two middle indexes when the range has even length.' },
    { kind: 'text', text: 'If the middle value is smaller than the target, every position from the left edge through the middle is too small. Set `left = mid + 1`. If the middle value is larger, set `right = mid - 1`. These moves exclude the middle position because you just checked it.' },
    visual('Check the middle of the possible range', `def find_locker(lockers, target):
    left = 0
    right = len(lockers) - 1
    while left <= right:
        mid = (left + right) // 2
        if lockers[mid] == target:
            return mid
        if lockers[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1`, emit => {
      let left = 0
      let right = lockers.length - 1
      let checks = 0
      const panel = (mid?: number, found = false) => {
        const tones: Record<number, Tone> = {}
        lockers.forEach((_, index) => {
          if (index < left || index > right) tones[index] = 'muted'
        })
        if (mid !== undefined) tones[mid] = found ? 'good' : 'active'
        return array('Locker numbers', lockers, {
          window: left <= right ? { start: left, end: right } : undefined,
          pointers: mid === undefined ? [] : [{ name: 'mid', index: mid }],
          tones,
        })
      }
      while (left <= right) {
        const mid = Math.floor((left + right) / 2)
        const value = lockers[mid]!
        checks += 1
        emit(['        mid = (left + right) // 2', '        if lockers[mid] == target:'], value === target ? `Check the middle locker, ${value}. It is the one we want.` : `Check the middle locker, ${value}, because its order tells us where ${target} could still be.`, panel(mid, value === target), vars('Range and work', { left, right, checks }))
        if (value === target) {
          emit('            return mid', `Binary search found locker ${target} at index ${mid} after ${checks} checks.`, panel(mid, true), vars('Result', { index: mid, checks }))
          return
        }
        if (value < target) {
          left = mid + 1
          emit(['        if lockers[mid] < target:', '            left = mid + 1'], `${value} is too small. Keep only positions to its right, where the larger numbers live.`, panel(), vars('Remaining range', { left, right }))
        } else {
          right = mid - 1
          emit(['        if lockers[mid] < target:', '            right = mid - 1'], `${value} is too large. Keep only positions to its left, where the smaller numbers live.`, panel(), vars('Remaining range', { left, right }))
        }
      }
      emit('    return -1', 'The range is empty. Return -1 because no locker can match.', panel(), vars('Result', { index: -1, checks }))
    }),
    { kind: 'text', text: '`left <= right` includes the case where one possible position remains. If the two ends cross, the range is empty. Each miss shrinks the range by about half, so doubling the list adds at most about one check. This growth is called **logarithmic**, written `O(log n)`.' },
    {
      kind: 'quiz',
      question: 'You are searching for 4 in `[1, 3, 5, 7, 9]`. The middle value is 5. Where can you keep looking?',
      options: [
        { text: 'At indexes 0 and 1.', correct: true, why: 'Five is already too big. Everything after five is at least as big, so only indexes to its left remain.' },
        { text: 'At indexes 0, 1, and 2.', correct: false, why: 'Index two holds five and you just checked it. Leaving it in the range can keep the range from shrinking.' },
        { text: 'At indexes 3 and 4.', correct: false, why: 'The right-hand side holds larger values. It cannot contain four after the middle value is already too large.' },
      ],
    },
    {
      kind: 'quiz',
      question: 'One possible locker remains and `left == right`. Why check it?',
      options: [
        { text: 'That locker could still be the match.', correct: true, why: 'Both bounds are included. Equal bounds describe one possible index.' },
        { text: 'Equal bounds mean the range is empty.', correct: false, why: 'For inclusive bounds, the range becomes empty when left is greater than right.' },
        { text: 'You must start a new search with the full range.', correct: false, why: 'Each earlier comparison ruled out a whole group of lockers, so reopening those groups would repeat work.' },
      ],
    },
  ],
  exercises: [
    {
      title: 'Choose the midpoint',
      prompt: 'Two indexes, `left` and `right`, mark a range including both ends. Both are nonnegative and left is at most right. Return its middle index. If there are two middle indexes, return the smaller one.',
      difficulty: 'warm-up',
      functionName: 'middle_index',
      starterCode: 'def middle_index(left, right):\n    pass',
      hints: ['The middle is halfway between the two ends.', 'Find the average of left and right, then round down.', 'Return (left + right) // 2.'],
      breakdown: {
        idea: 'Halfway is the two ends added together, then halved.',
        example: 'left = 4, right = 9',
        steps: [
          { say: 'Add the two ends.', see: '4 + 9 = 13', lines: [2],
            panels: [array('Boxes 4 to 9', ['·', '·', '·', '·', '·', '·', '·', '·', '·', '·'], { pointers: [{ name: 'left', index: 4 }, { name: 'right', index: 9 }], tones: { 0: 'muted', 1: 'muted', 2: 'muted', 3: 'muted' } })] },
          { say: 'Halve it and round down.', see: '13 // 2 = 6', lines: [2],
            panels: [array('Boxes 4 to 9', ['·', '·', '·', '·', '·', '·', '·', '·', '·', '·'], { pointers: [{ name: 'left', index: 4 }, { name: 'middle', index: 6 }, { name: 'right', index: 9 }], tones: { 0: 'muted', 1: 'muted', 2: 'muted', 3: 'muted', 6: 'good' } })] },
        ],
      },
      solution: 'def middle_index(left, right):\n    return (left + right) // 2',
      solutionNotes: 'A one-item range points to itself. Floor division chooses the lower index when the exact halfway point sits between two indexes.',
      complexity: { time: 'O(1)', space: 'O(1)', why: 'Only one addition and one division are needed.' },
      tests: [
        { args: [0, 0], expected: 0 }, { args: [0, 1], expected: 0 },
        { args: [0, 6], expected: 3 }, { args: [4, 9], expected: 6 }, { args: [17, 17], expected: 17 },
      ],
    },
    {
      title: 'Locate a numbered locker',
      prompt: 'You get a sorted list `lockers` of distinct locker numbers and one `target` number. Return the target’s zero-based index, or `-1` if it is absent. Use binary search to keep the number of comparisons logarithmic.',
      difficulty: 'easy',
      leetcodeUrl: 'https://leetcode.com/problems/binary-search/',
      functionName: 'find_locker',
      starterCode: 'def find_locker(lockers, target):\n    pass',
      hints: ['In a sorted list, comparing the middle value with the target can rule out one whole side.', 'Keep inclusive left and right indexes. While left <= right, check the midpoint.', 'If the middle is too small, move left to mid + 1. If it is too large, move right to mid - 1. Return mid on a match and -1 when the range is empty.'],
      breakdown: {
        idea: 'Look in the middle. Throw away the half it can’t be in.',
        example: 'lockers = [2, 5, 9, 12, 17, 23, 30], target = 17',
        steps: [
          { say: 'Start with the whole row.', see: 'left = 0, right = 6', lines: [2, 3],
            panels: [array('lockers', [2, 5, 9, 12, 17, 23, 30], { pointers: [{ name: 'left', index: 0 }, { name: 'right', index: 6 }] })] },
          { say: 'While boxes are left, find the middle one.', see: '(0 + 6) // 2 = 3', lines: [4, 5],
            panels: [array('lockers', [2, 5, 9, 12, 17, 23, 30], { pointers: [{ name: 'left', index: 0 }, { name: 'mid', index: 3 }, { name: 'right', index: 6 }], tones: { 3: 'active' } })] },
          { say: 'Is it the target? Return its box number.', see: 'Later: box 4 holds 17, so return 4', lines: [6, 7],
            panels: [array('lockers', [2, 5, 9, 12, 17, 23, 30], { pointers: [{ name: 'mid', index: 4 }], tones: { 0: 'muted', 1: 'muted', 2: 'muted', 3: 'muted', 4: 'good', 5: 'muted', 6: 'muted' } })] },
          { say: 'Too small? Keep only the right half.', see: '12 < 17, so left = 4', lines: [8, 9],
            panels: [array('lockers', [2, 5, 9, 12, 17, 23, 30], { pointers: [{ name: 'left', index: 4 }, { name: 'right', index: 6 }], tones: { 0: 'muted', 1: 'muted', 2: 'muted', 3: 'muted' } })] },
          { say: 'Too big? Keep only the left half.', see: '23 > 17, so right = 4', lines: [10, 11],
            panels: [array('lockers', [2, 5, 9, 12, 17, 23, 30], { pointers: [{ name: 'left', index: 4 }, { name: 'right', index: 4 }], tones: { 0: 'muted', 1: 'muted', 2: 'muted', 3: 'muted', 5: 'muted', 6: 'muted' } })] },
          { say: 'If no boxes are left, return -1.', see: 'Not needed here', lines: [12] },
        ],
      },
      solution: `def find_locker(lockers, target):
    left = 0
    right = len(lockers) - 1
    while left <= right:
        mid = (left + right) // 2
        if lockers[mid] == target:
            return mid
        if lockers[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1`,
      solutionNotes: 'The target, if present, stays inside the inclusive bounds. Excluding the already checked midpoint guarantees progress on every miss.',
      complexity: { time: 'O(log n)', space: 'O(1)', why: 'Each miss rules out about half the remaining positions. The function keeps only a few indexes.' },
      tests: [
        { args: [[2, 5, 9, 12, 17, 23, 30], 17], expected: 4 }, { args: [[], 4], expected: -1 },
        { args: [[4], 4], expected: 0 }, { args: [[4], 1], expected: -1 },
        { args: [[-8, -3, 0, 6], -8], expected: 0 }, { args: [[-8, -3, 0, 6], 6], expected: 3 },
        { args: [[1, 3, 5], 4], expected: -1 }, { args: [[1, 3, 5], 8], expected: -1 },
      ],
    },
  ],
}

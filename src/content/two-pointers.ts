import type { Lesson, Tone } from '../types'
import { array, vars, visual } from './trace'

const prices = [1, 2, 4, 5, 7, 9]
const budget = 9

export const twoPointers: Lesson = {
  id: 'two-pointers',
  title: 'Two pointers',
  tagline: 'Use two positions to rule out whole groups of possibilities.',
  minutes: 16,
  analogy: 'Picture a long price shelf, with cheaper items on the left and pricier ones on the right. To make an exact budget for two items, put a finger at each end. If these two cost too much together, even the cheapest item can’t make the priciest item fit.',
  clues: [
    'You work with a sorted list and need a pair.',
    'A comparison tells you which end can be ruled out.',
    'You want to compare items from opposite ends, such as the ends of a word.',
  ],
  blocks: [
    { kind: 'text', text: 'A **pointer** here is a variable holding an index. Our two pointers, `left` and `right`, start at the first and last positions. A `while` loop repeats as long as its condition is true. `while left < right:` keeps the pointers on two different items.' },
    { kind: 'text', text: 'First try checking pairs one at a time. Start each left position with the rightmost possible partner. In Python, `range(start, stop, -1)` counts down by one and stops before `stop`.' },
    visual('Try each pair until one fits', `def pair_slow(prices, budget):
    for left in range(len(prices)):
        for right in range(len(prices) - 1, left, -1):
            total = prices[left] + prices[right]
            if total == budget:
                return [left + 1, right + 1]
    return []`, emit => {
      for (let left = 0; left < prices.length; left += 1) {
        for (let right = prices.length - 1; right > left; right -= 1) {
          const total = prices[left]! + prices[right]!
          const found = total === budget
          emit(['            total = prices[left] + prices[right]', '            if total == budget:'],
            found ? `These prices add up to ${budget}. The search stops because a pair fits.` : `These prices add up to ${total}. Try the next pair because this one misses the budget.`,
            array('Sorted prices', prices, { pointers: [{ name: 'left', index: left }, { name: 'right', index: right }], tones: { [left]: found ? 'good' : 'active', [right]: found ? 'good' : 'active' } }),
            vars('Pair check', { total, budget }))
          if (found) {
            emit('                return [left + 1, right + 1]', `The matching items are at positions ${left + 1} and ${right + 1} when counting from one.`, vars('Result', { positions: `[${left + 1}, ${right + 1}]` }))
            return
          }
        }
      }
      emit('    return []', 'No pair fits. Return an empty list.', vars('Result', { positions: '[]' }))
    }),
    { kind: 'text', text: '**Sorted** means the values are in increasing order, with ties allowed. If the sum is too small, pairing the left item with any smaller right item can only keep the sum as small or make it smaller. Move left inward. If the sum is too large, moving left inward would keep it as large or make it larger. Move right inward instead.' },
    visual('Rule out one end at a time', `def pair_from_ends(prices, budget):
    left = 0
    right = len(prices) - 1
    while left < right:
        total = prices[left] + prices[right]
        if total == budget:
            return [left + 1, right + 1]
        if total < budget:
            left = left + 1
        else:
            right = right - 1
    return []`, emit => {
      let left = 0
      let right = prices.length - 1
      const panel = (tones: Record<number, Tone> = {}) => {
        const pointers = [{ name: 'left', index: left }, { name: 'right', index: right }]
        const ruledOut: Record<number, Tone> = {}
        prices.forEach((_, index) => {
          if (index < left || index > right) ruledOut[index] = 'muted'
        })
        return array('Sorted prices', prices, { pointers, tones: { ...ruledOut, ...tones }, window: { start: left, end: right } })
      }
      emit(['    left = 0', '    right = len(prices) - 1'], 'Start with the cheapest and priciest items so the two pointers mark the full search area.', panel(), vars('Goal', { budget }))
      while (left < right) {
        const total = prices[left]! + prices[right]!
        if (total === budget) {
          emit(['        total = prices[left] + prices[right]', '        if total == budget:', '            return [left + 1, right + 1]'],
            `The sum is ${budget}. The result is positions ${left + 1} and ${right + 1}, counting from one.`, panel({ [left]: 'good', [right]: 'good' }), vars('Result', { positions: `[${left + 1}, ${right + 1}]` }))
          return
        }
        const sum = `${prices[left]} + ${prices[right]} = ${total}`
        emit(['        total = prices[left] + prices[right]', '        if total < budget:'],
          total < budget ? `${sum}, which is below ${budget}. Even the priciest partner left is not enough for ${prices[left]}.`
            : `${sum}, which is above ${budget}. Even the cheapest partner left is too much for ${prices[right]}.`,
          panel({ [left]: 'active', [right]: 'active' }), vars('Pair check', { total, budget }))
        if (total < budget) {
          left += 1
          emit('            left = left + 1', `Rule out ${prices[left - 1]} by moving left one step inward.`, panel(), vars('Goal', { budget }))
        } else {
          right -= 1
          emit('            right = right - 1', `Rule out ${prices[right + 1]} by moving right one step inward.`, panel(), vars('Goal', { budget }))
        }
      }
      emit('    return []', 'Fewer than two items remain. Return an empty list.', vars('Result', { positions: '[]' }))
    }),
    { kind: 'text', text: '`else:` runs when the preceding `if` is false. Here we already returned for an exact match, so the `else` handles totals above the budget. Every unsuccessful turn removes an item, which limits the scan to `O(n)` steps.' },
    {
      kind: 'quiz',
      question: 'In `[1, 3, 6, 9]`, you need 7. Your current sum is `1 + 9 = 10`. Which end can you rule out?',
      options: [
        { text: 'Drop 9.', correct: true, why: 'Even the smallest available partner is too expensive with nine. All the others would keep the total too high.' },
        { text: 'Drop 1.', correct: false, why: 'One might work with a smaller right partner. In fact, it works with six.' },
        { text: 'Drop both ends.', correct: false, why: 'The large sum rules out nine only. Dropping one would throw away a valid pair.' },
      ],
    },
    {
      kind: 'quiz',
      question: 'You used the rule on an unsorted shelf. Why could you miss a pair?',
      options: [
        { text: 'A value outside the ends could be usable as a partner.', correct: false, why: 'The pointers start at the first and last indexes, so all the positions begin between them.' },
        { text: 'The ends might not be the cheapest and priciest available choices.', correct: true, why: 'Ruling out an end depends on knowing you tested it with the smallest or largest available partner.' },
        { text: 'The indexes must be counted from one for the rule to work.', correct: false, why: 'Starting the numbering at zero or one changes the labels. It leaves the order of the values alone.' },
      ],
    },
    { kind: 'tip', title: 'Yes, no and “not equal”', text: 'Python writes yes and no as `True` and `False`, with a capital letter and no quote marks. A function can return either one. `!=` asks whether two values are different, so it is the opposite of `==`.' },
  ],
  exercises: [
    {
      title: 'Read a word from both ends',
      prompt: 'Return `True` if the text `word` reads the same from either end, otherwise return `False`. Use the characters exactly as given, including case and punctuation. An empty word counts as a match. A string’s characters have indexes like list items.',
      difficulty: 'warm-up',
      functionName: 'mirror_word',
      starterCode: 'def mirror_word(word):\n    pass',
      hints: ['Compare the first and last characters before looking farther in.', 'Start left at 0 and right at len(word) - 1. Keep going while left < right.', 'Return False at the first difference (use !=). Move both indexes toward the middle after a match. Return True after the loop.'],
      solution: `def mirror_word(word):
    left = 0
    right = len(word) - 1
    while left < right:
        if word[left] != word[right]:
            return False
        left = left + 1
        right = right - 1
    return True`,
      solutionNotes: 'The first mismatch shows the word reads differently from the two ends. On an odd length, the middle character matches itself automatically.',
      complexity: { time: 'O(n)', space: 'O(1)', why: 'Each turn checks two characters and the only extra storage is two indexes.' },
      tests: [
        { args: [''], expected: true }, { args: ['r'], expected: true }, { args: ['level'], expected: true },
        { args: ['noon'], expected: true }, { args: ['Aa'], expected: false }, { args: ['abca'], expected: false },
      ],
    },
    {
      title: 'Spend the exact budget',
      prompt: 'In a sorted list of `prices`, find two different positions whose prices add to `budget`. Return the two positions in increasing order, counted from one. If several pairs fit, prefer the smallest first position, then the largest second position. Return an empty list when no pair fits. Use constant extra space.',
      difficulty: 'medium',
      leetcodeUrl: 'https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/',
      functionName: 'pair_from_ends',
      starterCode: 'def pair_from_ends(prices, budget):\n    pass',
      hints: ['Compare the cheapest and priciest remaining prices.', 'When the sum is too small, the cheapest cannot work. When it is too large, the priciest cannot work.', 'Loop while left < right. On a match, return [left + 1, right + 1]. Return [] if the loop runs out of pairs.'],
      solution: `def pair_from_ends(prices, budget):
    left = 0
    right = len(prices) - 1
    while left < right:
        total = prices[left] + prices[right]
        if total == budget:
            return [left + 1, right + 1]
        if total < budget:
            left = left + 1
        else:
            right = right - 1
    return []`,
      solutionNotes: 'Each move rules out one end without dropping a possible match. The first match therefore has the earliest eligible left position and the latest matching right position.',
      complexity: { time: 'O(n)', space: 'O(1)', why: 'Each move shortens the search area by one. The function stores only a few numbers.' },
      tests: [
        { args: [[1, 2, 4, 5, 7, 9], 9], expected: [2, 5] }, { args: [[], 0], expected: [] },
        { args: [[4], 8], expected: [] }, { args: [[1, 4, 4, 4], 5], expected: [1, 4] },
        { args: [[-7, -3, 0, 4], -3], expected: [1, 4] }, { args: [[1, 3, 10], 6], expected: [] },
      ],
    },
  ],
}

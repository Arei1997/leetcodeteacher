import type { Lesson, Tone } from '../types'
import { array, map, vars, visual } from './trace'

const letters = ['b', 'a', 'b', 'c', 'a']
const prices = [2, 8, 5, 3, 9]
const budget = 12

export const hashMaps: Lesson = {
  id: 'hash-maps',
  title: 'Hash maps',
  tagline: 'Keep a lookup table for the information you’ll need again.',
  minutes: 21,
  analogy: 'Imagine sorting lost-property tickets. You can flip through the whole pile whenever someone asks about a ticket number. Or you can keep a notebook with a line for each ticket number and add useful facts there as you go.',
  clues: [
    'You keep asking whether a value appeared before or how often it appeared.',
    'You know a label, and you need information associated with it.',
    'You can work out the exact value to look up, such as the amount that would complete a pair.',
  ],
  blocks: [
    { kind: 'text', text: 'A Python dictionary is a kind of **hash map**. A hash is a number Python computes from a key to help find its entry quickly. For these lessons you can usually treat a dictionary lookup, membership check, or update as one step on average.' },
    { kind: 'text', text: 'Start with `counts = {}` for an empty dictionary. `word in counts` asks whether the word is a key, and `word not in counts` asks whether it is missing. `counts.get(word, 0)` retrieves the count, using zero if the word has no entry yet. Assigning to `counts[word]` saves a new count under that key.' },
    { kind: 'text', text: 'Imagine finding the first letter that appears exactly once. You could count the current letter by scanning the entire list, then do it again for the next candidate. A dictionary lets you count every letter in one pass, then find the first single occurrence in a second pass.' },
    visual('Recount for every candidate', `def first_single_slow(letters):
    for index in range(len(letters)):
        candidate = letters[index]
        count = 0
        for other in range(len(letters)):
            if letters[other] == candidate:
                count = count + 1
        if count == 1:
            return index
    return -1`, emit => {
      for (const [index, candidate] of letters.entries()) {
        let count = 0
        for (const [other, letter] of letters.entries()) {
          const match = candidate === letter
          if (match) count += 1
          const lines = ['            if letters[other] == candidate:']
          if (match) lines.push('                count = count + 1')
          emit(lines, match ? `${letter} matches this candidate, so its count rises to ${count}.` : `${letter} differs from ${candidate}, so it adds nothing to this candidate’s count.`,
            array('Letters', letters, { pointers: [{ name: 'candidate', index }, { name: 'other', index: other }], tones: { [other]: match ? 'good' : 'muted' } }),
            vars('This candidate', { candidate, count }))
        }
        if (count === 1) {
          emit('            return index', `${candidate} is the first letter with exactly one appearance. Return index ${index}.`, vars('Result', { index }))
          return
        }
      }
      emit('    return -1', 'Every candidate repeated. Return -1 because there is no single occurrence.', vars('Result', { index: -1 }))
    }),
    visual('Count once, look up each candidate', `def first_single(letters):
    counts = {}
    for letter in letters:
        counts[letter] = counts.get(letter, 0) + 1
    for index in range(len(letters)):
        letter = letters[index]
        if counts[letter] == 1:
            return index
    return -1`, emit => {
      const counts = new Map<string, number>()
      letters.forEach((letter, index) => {
        const count = (counts.get(letter) ?? 0) + 1
        counts.set(letter, count)
        emit('        counts[letter] = counts.get(letter, 0) + 1', `Add this appearance of ${letter} to its saved count. The count so far is ${count}.`,
          array('Letters', letters, { pointers: [{ name: 'letter', index }] }), map('Counts so far', counts))
      })
      for (const [index, letter] of letters.entries()) {
        const single = counts.get(letter) === 1
        emit('        if counts[letter] == 1:', single ? `${letter} has a saved count of one. The left-to-right scan makes this the first such letter.` : `${letter} appears more than once. One lookup is enough to skip this candidate.`,
          array('Letters', letters, { pointers: [{ name: 'letter', index }], tones: { [index]: single ? 'good' : 'muted' } }), map('Complete counts', counts))
        if (single) {
          emit('            return index', `Return index ${index}, the first single occurrence.`, vars('Result', { index }))
          return
        }
      }
      emit('    return -1', 'The saved counts show no single occurrence. Return -1.', vars('Result', { index: -1 }))
    }),
    {
      kind: 'quiz',
      question: 'In `["a", "b", "a"]`, why should you finish the counting pass before choosing a letter?',
      options: [
        { text: 'The first a looks unique until you see the last a.', correct: true, why: 'A count of one in the portion seen so far can still increase. The complete count makes the choice reliable.' },
        { text: 'Because a dictionary can store only one key at a time.', correct: false, why: 'The dictionary can store both a and b at once. Each key gets its own count.' },
        { text: 'Because letters must be put in alphabetical order first.', correct: false, why: 'We want the first letter in the original order. Reading the original list again preserves that order.' },
      ],
    },
    { kind: 'text', text: 'A dictionary can also remember positions. If the goal is 10 and the current value is 7, the only partner that works is 3. Look up 3 among earlier values. Store the current value after the lookup so one entry cannot pair with itself.' },
    visual('Look up the partner you need', `def find_partner(prices, budget):
    positions = {}
    for index in range(len(prices)):
        price = prices[index]
        partner = budget - price
        if partner in positions:
            return [positions[partner], index]
        positions[price] = index
    return []`, emit => {
      const positions = new Map<number, number>()
      for (const [index, price] of prices.entries()) {
        const partner = budget - price
        const earlier = positions.get(partner)
        const found = earlier !== undefined
        const tones: Record<number, Tone> = found ? { [earlier]: 'good', [index]: 'good' } : { [index]: 'active' }
        const row = array('Prices', prices, { pointers: [{ name: 'index', index }], tones })
        emit(['        partner = budget - price', '        if partner in positions:'],
          found ? `${price} needs ${partner} to reach ${budget}. We passed ${partner} at index ${earlier}, so the pair is complete.`
            : `${price} needs ${partner} to reach ${budget}. No earlier price is ${partner}, so keep going.`,
          row, map('Earlier prices and their positions', positions), vars('This price', { price, partner }))
        if (found) {
          emit('            return [positions[partner], index]', `Return both positions, ${earlier} and ${index}. One pass was enough.`, row, vars('Result', { positions: `[${earlier}, ${index}]` }))
          return
        }
        positions.set(price, index)
        emit('        positions[price] = index', `Save ${price} with its position, ${index}, in case a later price needs it.`, row, map('Earlier prices and their positions', positions))
      }
      emit('    return []', 'No two prices reach the budget. Return an empty list.', vars('Result', { positions: '[]' }))
    }),
    { kind: 'tip', title: 'When the same value appears twice', text: 'Saving a value under a key that already exists replaces the old one. To keep the **earliest** position, save it only when the value is `not in` the dictionary yet.' },
    {
      kind: 'quiz',
      question: 'You need a total of 10 and the first number is 5. Why look for an earlier 5 before storing this one?',
      options: [
        { text: 'Saving it first would let the entry pair with itself.', correct: true, why: 'The dictionary needs to represent earlier positions when you check for a partner. A later five can use this entry.' },
        { text: 'A dictionary can’t store the number 5 as a key.', correct: false, why: 'Whole numbers work as keys. It is the order of the lookup and update that matters here.' },
        { text: 'The partner for 5 must be larger than 5.', correct: false, why: 'Two equal numbers can make a pair when they come from different positions.' },
      ],
    },
  ],
  exercises: [
    {
      title: 'Tally the snacks',
      prompt: 'You get a list of snack names, one name per vote. Return a dictionary with each snack name as a key and its vote count as the value. With no votes, return an empty dictionary. Key order does not matter.',
      difficulty: 'warm-up',
      functionName: 'tally_snacks',
      starterCode: 'def tally_snacks(votes):\n    pass',
      hints: ['What should you store under each snack name?', 'Loop through the votes. counts.get(snack, 0) gives the count before this vote.', 'Assign counts[snack] = counts.get(snack, 0) + 1 inside the loop. Return counts afterward.'],
      breakdown: {
        idea: 'Keep one count for each name. Add 1 each time you see it.',
        example: 'votes = plum, pear, plum',
        steps: [
          { say: 'Start with an empty dictionary.', see: 'counts = {}', lines: [2],
            panels: [array('votes', ['plum', 'pear', 'plum']), map('counts', new Map<string | number, string | number>([]))] },
          { say: 'Go vote by vote. Add 1 to that snack’s count.', see: 'Second plum: 1 + 1 = 2', lines: [3, 4],
            panels: [array('votes', ['plum', 'pear', 'plum'], { pointers: [{ name: 'snack', index: 2 }], tones: { 2: 'active' } }), map('counts', new Map<string | number, string | number>([['plum', 2], ['pear', 1]]))] },
          { say: 'After the last vote, return the counts.', see: 'plum: 2, pear: 1', lines: [5],
            panels: [map('counts', new Map<string | number, string | number>([['plum', 2], ['pear', 1]]))] },
        ],
      },
      solution: `def tally_snacks(votes):
    counts = {}
    for snack in votes:
        counts[snack] = counts.get(snack, 0) + 1
    return counts`,
      solutionNotes: 'The dictionary keeps one count per distinct snack, so a new vote can update the right count directly.',
      complexity: { time: 'O(n) on average', space: 'O(k) result, O(1) extra', why: 'There is one update per vote and one result entry per distinct snack, of which there are k.' },
      tests: [
        { args: [['plum', 'pear', 'plum']], expected: { plum: 2, pear: 1 } },
        { args: [[]], expected: {} }, { args: [['popcorn']], expected: { popcorn: 1 } },
        { args: [['nuts', 'nuts', 'nuts']], expected: { nuts: 3 } },
        { args: [['tea', 'Tea', 'tea', '']], expected: { tea: 2, Tea: 1, '': 1 } },
      ],
    },
    {
      title: 'Find the two matching price tags',
      prompt: 'Pick two different positions in `prices` whose values add up to `budget`. Return their zero-based indexes in increasing order. If several pairs work, pick the pair with the earliest second index, then the earliest first index. If none work, return an empty list.',
      difficulty: 'easy',
      leetcodeUrl: 'https://leetcode.com/problems/two-sum/',
      functionName: 'matching_tags',
      starterCode: 'def matching_tags(prices, budget):\n    pass',
      hints: ['For a current price p, the only earlier price that works is budget - p.', 'Keep a dictionary from earlier prices to their first indexes. Check for the partner before adding p.', 'Scan indexes from left to right. If the partner is present, return [first[partner], index]. Otherwise add p only if p has no saved index.'],
      breakdown: {
        idea: 'For each price, work out the partner it needs. Have you already seen it?',
        example: 'prices = [8, 3, 5, 2], budget = 10',
        steps: [
          { say: 'Start an empty dictionary of prices you have seen.', see: 'first = {}', lines: [2],
            panels: [array('prices', [8, 3, 5, 2]), map('Prices seen, and their box', new Map<string | number, string | number>([]))] },
          { say: 'Go through the prices from the left.', see: 'The last price is 2, in box 3', lines: [3, 4],
            panels: [array('prices', [8, 3, 5, 2], { pointers: [{ name: 'index', index: 3 }], tones: { 3: 'active' } }), map('Prices seen, and their box', new Map<string | number, string | number>([[8, 0], [3, 1], [5, 2]]))] },
          { say: 'Take the price from the budget. That is the partner.', see: '10 - 2 = 8', lines: [5],
            panels: [array('prices', [8, 3, 5, 2], { pointers: [{ name: 'index', index: 3 }], tones: { 3: 'active' } }), vars('Notes', { budget: 10, price: 2, partner: 8 })] },
          { say: 'Seen the partner? Return both box numbers.', see: '8 was in box 0, so return [0, 3]', lines: [6, 7],
            panels: [array('prices', [8, 3, 5, 2], { pointers: [{ name: 'partner', index: 0 }, { name: 'index', index: 3 }], tones: { 0: 'good', 3: 'good' } }), map('Prices seen, and their box', new Map<string | number, string | number>([[8, 0], [3, 1], [5, 2]]))] },
          { say: 'If not, save this price and its box number.', see: 'Back at the start: first[8] = 0', lines: [8, 9],
            panels: [array('prices', [8, 3, 5, 2], { pointers: [{ name: 'index', index: 0 }], tones: { 0: 'active' } }), map('Prices seen, and their box', new Map<string | number, string | number>([[8, 0]]))] },
          { say: 'If no pair works, return an empty list.', see: 'Not needed here', lines: [10] },
        ],
      },
      solution: `def matching_tags(prices, budget):
    first = {}
    for index in range(len(prices)):
        price = prices[index]
        partner = budget - price
        if partner in first:
            return [first[partner], index]
        if price not in first:
            first[price] = index
    return []`,
      solutionNotes: 'The scan reaches the earliest possible second index first. Keeping the first position under each price also settles ties for the first index. `not in` asks whether the key is absent.',
      complexity: { time: 'O(n) on average', space: 'O(n)', why: 'Each price takes a constant number of dictionary operations and can add one entry.' },
      tests: [
        { args: [[8, 3, 5, 2], 10], expected: [0, 3] }, { args: [[], 7], expected: [] },
        { args: [[5], 10], expected: [] }, { args: [[5, 5], 10], expected: [0, 1] },
        { args: [[2, 4, 4, 6, 8], 10], expected: [1, 3] }, { args: [[-3, 4, 1], -2], expected: [0, 2] },
      ],
    },
  ],
}

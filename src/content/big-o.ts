import type { Lesson } from '../types'
import { array, map, vars, visual } from './trace'

const badges = ['red', 'blue', 'red', 'red', 'blue']

export const bigO: Lesson = {
  id: 'big-o',
  title: 'How work grows',
  tagline: 'Count the work and see what happens when the input grows.',
  minutes: 17,
  analogy: 'Two volunteers are making name tags. One puts a tag on every chair. The other makes a handshake checklist with a row for every pair of guests. When more guests arrive, making the checklist gets busier much faster.',
  clues: [
    'Compare how two ways of solving the same task behave on a much larger input.',
    'Check whether a loop revisits a growing portion of the input on each turn.',
    'Ask how much information the function keeps as the input grows.',
  ],
  blocks: [
    { kind: 'text', text: 'The **input** is the information a program gets. Call the size of that input `n`. If the input is a list of five badges, `n` is five. If there are a thousand badges, `n` is a thousand.' },
    { kind: 'text', text: 'To compare programs, pick a repeated action and count how many times it runs. We’ll count pairs of badges with the same color.' },
    { kind: 'text', text: 'Each item in a list has a numbered position, starting at zero, so `badges[0]` reads the first badge. `len(badges)` is the number of badges. `range(len(badges))` gives every position in turn: for five badges, that is 0, 1, 2, 3 and 4.' },
    { kind: 'text', text: 'A loop inside another loop is called a **nested loop**. For each first position `i`, the second loop goes through the later positions `j`. Giving `range` two numbers sets where it starts and where it stops, so `range(i + 1, len(badges))` begins just after `i`.' },
    { kind: 'text', text: '`badges[i] == badges[j]` asks whether the colors match. Two equals signs compare, while a single `=` names a value. The indented line after `if` runs only when that check is true.' },
    visual('Check every possible badge pair', `def count_pairs_slow(badges):
    pairs = 0
    for i in range(len(badges)):
        for j in range(i + 1, len(badges)):
            if badges[i] == badges[j]:
                pairs = pairs + 1
    return pairs`, emit => {
      let pairs = 0
      let checks = 0
      for (let i = 0; i < badges.length; i += 1) {
        for (let j = i + 1; j < badges.length; j += 1) {
          checks += 1
          const match = badges[i] === badges[j]
          const lines = ['            if badges[i] == badges[j]:']
          if (match) {
            pairs += 1
            lines.push('                pairs = pairs + 1')
          }
          emit(lines, match ? `The two ${badges[i]} badges make one matching pair. Add it once because the right badge is later in the list.`
            : `${badges[i]} and ${badges[j]} differ. This check does not change the pair count.`,
          array('Badges', badges, { pointers: [{ name: 'i', index: i }, { name: 'j', index: j }], tones: { [i]: match ? 'good' : 'active', [j]: match ? 'good' : 'active' } }), vars('Counts so far', { checks, pairs }))
        }
      }
      emit('    return pairs', `The nested loops found ${pairs} matching pairs after ${checks} color comparisons.`, vars('Result', { pairs, checks }))
    }),
    { kind: 'text', text: 'You can count the pairs without visiting them one by one. If a red badge arrives and you have already seen two red badges, the new badge makes two new pairs.' },
    { kind: 'text', text: 'A dictionary can keep those counts. `counts = {}` makes an empty one. `counts.get(color, 0)` gives the count saved for a color, or zero for a color we haven’t seen. `counts[color] = earlier + 1` saves a new count under that color.' },
    visual('Remember how many badges of each color came first', `def count_pairs(badges):
    pairs = 0
    counts = {}
    for color in badges:
        earlier = counts.get(color, 0)
        pairs = pairs + earlier
        counts[color] = earlier + 1
    return pairs`, emit => {
      let pairs = 0
      let lookups = 0
      const counts = new Map<string, number>()
      badges.forEach((color, index) => {
        const earlier = counts.get(color) ?? 0
        lookups += 1
        pairs += earlier
        emit(['        earlier = counts.get(color, 0)', '        pairs = pairs + earlier'],
          earlier === 0 ? `There are no earlier ${color} badges, so this one makes no pairs yet.`
            : earlier === 1 ? `There is 1 earlier ${color} badge. It can pair with this one, so add 1 to the result.`
              : `There are ${earlier} earlier ${color} badges. Each can pair with this badge, so add ${earlier} to the result at once.`,
          array('Badges', badges, { pointers: [{ name: 'color', index }] }), map('Earlier badge counts', counts), vars('Counts so far', { pairs, lookups }))
        counts.set(color, earlier + 1)
        emit('        counts[color] = earlier + 1', `Save this ${color} badge so future badges of the same color can pair with it.`,
          array('Badges', badges, { pointers: [{ name: 'color', index }] }), map('Updated badge counts', counts))
      })
      emit('    return pairs', `The single scan found the same ${pairs} pairs with ${lookups} lookups and ${lookups} updates.`, vars('Result', { pairs, lookups, updates: lookups }))
    }),
    { kind: 'text', text: '**Big O** describes an upper bound on how work grows. We usually report the tightest simple bound for the **worst case**, the maximum work at size `n`. A fixed amount of work is `O(1)`. A scan with constant work per item is `O(n)`: twice the input means twice the work.' },
    { kind: 'text', text: 'Checking all possible pairs takes `n * (n - 1) / 2` comparisons. Each item has `n - 1` partners, and dividing by two counts each pair once. The comparison count grows like `n * n`, written `O(n²)`. With 10 badges there are 45 pairs. With 100 there are 4,950.' },
    {
      kind: 'quiz',
      question: 'If every badge is red, which scan still visits each badge once and adds many matching pairs in one step?',
      options: [
        { text: 'The dictionary scan.', correct: true, why: 'A single lookup gives the number of earlier reds, so one addition accounts for every pair ending at the current badge.' },
        { text: 'The nested-loop scan.', correct: false, why: 'Even when every comparison matches, this version still visits each pair individually.' },
        { text: 'Both scans have to visit each pair to count it.', correct: false, why: 'A count can represent many pairs at once. You only need separate visits if your result must list the pairs.' },
      ],
    },
    { kind: 'text', text: 'The dictionary scan uses `O(n)` time on average, since a lookup or update usually takes a constant amount of work. **Extra space** measures the working information beyond the input and the returned result. A few counters take `O(1)` space. If every badge has a distinct color, the dictionary may take `O(n)` space to save one count per color.' },
    { kind: 'tip', title: 'Divide to get a whole number', text: '`//` divides and rounds down. The product `n * (n - 1)` is even, so `n * (n - 1) // 2` gives the exact pair count.' },
    {
      kind: 'quiz',
      question: 'You need the number of possible handshakes at a party. Which plan does the least work as the party grows?',
      options: [
        { text: 'Write out all the pairs and count the entries.', correct: false, why: 'This visits every pair and keeps a growing list of entries.' },
        { text: 'Visit every pair, adding one to a single counter.', correct: false, why: 'A counter saves space, but the visits still grow with the number of pairs.' },
        { text: 'Use the guest count in the pair formula.', correct: true, why: 'The formula counts all the pairs with a fixed number of arithmetic operations.' },
      ],
    },
  ],
  exercises: [
    {
      title: 'Count possible handshakes',
      prompt: 'A room holds `guests` people, a whole number zero or larger. Imagine that every pair of different people shakes hands once. Return the number of handshakes. The order within a pair makes no difference.',
      difficulty: 'warm-up',
      functionName: 'handshake_count',
      starterCode: 'def handshake_count(guests):\n    pass',
      hints: ['For each person, how many other people could they greet?', 'Multiplying guests by guests - 1 counts every handshake twice.', 'Return guests * (guests - 1) // 2 to count each pair once.'],
      breakdown: {
        idea: 'Count every greeting, then halve it.',
        example: 'guests = 4',
        steps: [
          { say: 'Each guest can greet everyone but themselves.', see: '4 * 3 = 12', lines: [2],
            panels: [array('Guest A greets everyone else', ['A', 'B', 'C', 'D'], { tones: { 0: 'active', 1: 'good', 2: 'good', 3: 'good' } })] },
          { say: 'That counts every handshake twice, so halve it.', see: '12 // 2 = 6', lines: [2],
            panels: [array('The same handshake, counted twice', ['A to B', 'B to A'], { tones: { 0: 'good', 1: 'muted' } })] },
        ],
      },
      solution: 'def handshake_count(guests):\n    return guests * (guests - 1) // 2',
      solutionNotes: 'The same formula gives zero for an empty room and a room with one person. It uses the guest count directly.',
      complexity: { time: 'O(1)', space: 'O(1)', why: 'The formula performs a fixed number of arithmetic operations on a few numbers.' },
      tests: [
        { args: [0], expected: 0 }, { args: [1], expected: 0 }, { args: [2], expected: 1 },
        { args: [4], expected: 6 }, { args: [100], expected: 4950 },
      ],
    },
    {
      title: 'Count matching badge pairs',
      prompt: 'Each badge in `badges` carries a whole-number code. Return how many pairs of different positions contain the same code. Count each pair once. For `[4, 1, 4, 4]`, the three badges marked 4 make three pairs.',
      difficulty: 'easy',
      leetcodeUrl: 'https://leetcode.com/problems/number-of-good-pairs/',
      functionName: 'count_matching_pairs',
      starterCode: 'def count_matching_pairs(badges):\n    pass',
      hints: ['For each badge, count only partners already seen so every pair is counted once.', 'Use a dictionary of prior badge counts. The new badge makes one pair with each earlier badge carrying its code.', 'Read earlier = counts.get(code, 0), add earlier to pairs, and save earlier + 1 under that code.'],
      breakdown: {
        idea: 'Each new badge pairs up with every matching badge before it.',
        example: 'badges = [4, 1, 4, 4]',
        steps: [
          { say: 'Start with 0 pairs and an empty tally.', see: 'pairs = 0, counts = {}', lines: [2, 3],
            panels: [array('badges', [4, 1, 4, 4]), map('Tally', new Map<string | number, string | number>([]))] },
          { say: 'Go badge by badge. How many like it came before?', see: 'Last badge: two 4s came before', lines: [4, 5],
            panels: [array('badges', [4, 1, 4, 4], { pointers: [{ name: 'code', index: 3 }], tones: { 0: 'good', 2: 'good', 3: 'active' } }), map('Tally', new Map<string | number, string | number>([[4, 2], [1, 1]]))] },
          { say: 'Add that many pairs.', see: '1 + 2 = 3', lines: [6],
            panels: [array('badges', [4, 1, 4, 4], { pointers: [{ name: 'code', index: 3 }], tones: { 0: 'good', 2: 'good', 3: 'active' } }), vars('Notes', { pairs: 3 })] },
          { say: 'Add this badge to the tally.', see: 'counts[4] = 3', lines: [7],
            panels: [array('badges', [4, 1, 4, 4], { pointers: [{ name: 'code', index: 3 }], tones: { 3: 'active' } }), map('Tally', new Map<string | number, string | number>([[4, 3], [1, 1]]))] },
          { say: 'After the last badge, return the pairs.', see: '3', lines: [8],
            panels: [vars('Notes', { pairs: 3 })] },
        ],
      },
      solution: `def count_matching_pairs(badges):
    pairs = 0
    counts = {}
    for code in badges:
        earlier = counts.get(code, 0)
        pairs = pairs + earlier
        counts[code] = earlier + 1
    return pairs`,
      solutionNotes: 'Each pair is counted when its second badge arrives. Updating the tally afterward keeps the arriving badge from partnering with itself.',
      complexity: { time: 'O(n) on average', space: 'O(k)', why: 'Each badge takes one lookup and one update. If there are k distinct codes, the dictionary has k entries.' },
      tests: [
        { args: [[4, 1, 4, 4]], expected: 3 }, { args: [[]], expected: 0 },
        { args: [[1]], expected: 0 }, { args: [[1, 2, 3]], expected: 0 },
        { args: [[5, 5, 5, 5]], expected: 6 }, { args: [[9, 0, 9, 0, 9]], expected: 4 },
      ],
    },
  ],
}

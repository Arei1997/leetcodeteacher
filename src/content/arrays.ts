import type { Lesson, Tone } from '../types'
import { arrayTaps } from './arrays-taps'
import { array, vars, visual } from './trace'

const prices = [7, 2, 4, 1, 6]

export const arrays: Lesson = {
  id: 'arrays',
  title: 'Arrays and scanning',
  tagline: 'Walk through a row of values and carry forward what you learn.',
  minutes: 16,
  analogy: 'Think of a row of mailboxes. The mailbox number tells you where to look, and the envelope inside tells you what’s there. To find the first envelope that needs a stamp, you can start at one end and look at each mailbox in turn.',
  clues: [
    'Each item has a position and the order matters.',
    'You need the first match, the best value so far, or a running count.',
    'A single scan can carry forward information from earlier positions.',
  ],
  taps: arrayTaps,
  blocks: [
    { kind: 'text', text: 'In these lessons, an **array** is a row of values we can get by position. We use Python lists for it. A position is called an **index**, and counting starts at zero. In `[7, 2, 4]`, index 1 holds the number 2.' },
    { kind: 'text', text: '`range(len(values))` produces the valid indexes from zero up to the list length, leaving out the length itself. If the list is empty, the loop has no turns. `values[i]` reads the item at the current index `i`.' },
    {
      kind: 'quiz',
      question: 'A list is `[5, 2, 5]`. You return as soon as a value reaches 5. Which index should you return?',
      options: [
        { text: '0', correct: true, why: 'The scan begins at zero and the very first value already reaches five.' },
        { text: '1', correct: false, why: 'One is the second index. Python starts the scan at zero.' },
        { text: '2', correct: false, why: 'The last value also matches, but the early return takes the first match.' },
      ],
    },
    { kind: 'text', text: 'Suppose prices are listed in day order. The gain from buying on one day and selling on a later day is the selling price minus the buying price. Try every pair for a first solution. `range(buy + 1, len(prices))` begins at the day after buying.' },
    { kind: 'text', text: '`gain > best` asks whether the gain is greater than the best so far, and `price < cheapest` asks whether a price is less than the cheapest. Add an equals sign to allow a tie: `count >= goal` is true when the count is greater than or equal to the goal, which is what “at least” means.' },
    visual('Try every buy and sell day', `def best_gain_slow(prices):
    best = 0
    for buy in range(len(prices)):
        for sell in range(buy + 1, len(prices)):
            gain = prices[sell] - prices[buy]
            if gain > best:
                best = gain
    return best`, emit => {
      let best = 0
      for (let buy = 0; buy < prices.length; buy += 1) {
        for (let sell = buy + 1; sell < prices.length; sell += 1) {
          const gain = prices[sell]! - prices[buy]!
          const improved = gain > best
          if (improved) best = gain
          const lines = ['            gain = prices[sell] - prices[buy]', '            if gain > best:']
          if (improved) lines.push('                best = gain')
          emit(lines, `Buying at ${prices[buy]} and selling at ${prices[sell]} gives a gain of ${gain}. ${improved ? 'Save it because it beats the previous best.' : 'Keep the best gain already found.'}`,
            array('Daily prices', prices, { pointers: [{ name: 'buy', index: buy }, { name: 'sell', index: sell }], tones: { [sell]: improved ? 'good' : 'active' } }),
            vars('Gains', { gain, best }))
        }
      }
      emit('    return best', `After trying every pair in day order, the best gain is ${best}.`, vars('Result', { best }))
    }),
    { kind: 'text', text: 'Now fix the selling day. Which earlier buying day helps most? The cheapest one. Carry its price with you as you scan, so every day you can check one candidate gain. Update the cheapest price afterward so it can help a future sale.' },
    visual('Carry the cheapest earlier price', `def best_gain(prices):
    if len(prices) == 0:
        return 0
    cheapest = prices[0]
    best = 0
    for day in range(1, len(prices)):
        price = prices[day]
        gain = price - cheapest
        if gain > best:
            best = gain
        if price < cheapest:
            cheapest = price
    return best`, emit => {
      let cheapest = prices[0]!
      let best = 0
      let buyDay = 0
      emit(['    cheapest = prices[0]', '    best = 0'], 'The first price can be used for a future sale. Begin with zero gain because no sale has happened.', array('Daily prices', prices, { pointers: [{ name: 'cheapest day', index: buyDay }] }), vars('What we remember', { cheapest, best }))
      for (let day = 1; day < prices.length; day += 1) {
        const price = prices[day]!
        const gain = price - cheapest
        const improved = gain > best
        if (improved) best = gain
        const lines = ['        gain = price - cheapest', '        if gain > best:']
        if (improved) lines.push('            best = gain')
        const tones: Record<number, Tone> = { [day]: improved ? 'good' : 'active' }
        emit(lines, `At price ${price}, the cheapest earlier buy was ${cheapest}, giving a gain of ${gain}. ${improved ? 'That raises the best gain.' : 'The best gain stays where it is.'}`,
          array('Daily prices', prices, { pointers: [{ name: 'cheapest earlier day', index: buyDay }, { name: 'day', index: day }], tones }), vars('What we remember', { cheapest, gain, best }))
        if (price < cheapest) {
          cheapest = price
          buyDay = day
          emit(['        if price < cheapest:', '            cheapest = price'], `Save ${price} as the new cheapest price. Later days can sell after this purchase.`,
            array('Daily prices', prices, { pointers: [{ name: 'cheapest day', index: buyDay }] }), vars('What we remember', { cheapest, best }))
        }
      }
      emit('    return best', `One scan found the same best gain of ${best}.`, vars('Result', { best }))
    }),
    {
      kind: 'quiz',
      question: 'On a day with price 8, earlier prices were 6, 2, then 4. Which one number do you need to compute the best gain from selling today?',
      options: [
        { text: '6, the first price', correct: false, why: 'The first day is only a starting point. A later day may let you buy for less.' },
        { text: '2, the lowest earlier price', correct: true, why: 'Subtracting the lowest earlier price gives the largest possible gain for today.' },
        { text: '4, yesterday’s price', correct: false, why: 'You can hold a purchase across more than one day. A cheaper day may be further back.' },
      ],
    },
  ],
  exercises: [
    {
      title: 'Find the first full bin',
      prompt: 'Find the first number in `counts` that is `goal` or more.\n\nReturn its box number, counting from 0.\n\nIf there isn’t one, return `-1`.',
      difficulty: 'warm-up',
      functionName: 'first_full_bin',
      starterCode: 'def first_full_bin(counts, goal):\n    pass',
      hints: ['Walk from left to right so the first qualifying bin comes first.', 'Loop over range(len(counts)) and use >= to ask whether counts[index] reaches goal.', 'Return index as soon as the condition is true. Return -1 after the loop.'],
      breakdown: {
        idea: 'Look from left to right. Stop at the first number that is big enough.',
        example: 'counts = [1, 4, 6], goal = 4',
        steps: [
          { say: 'Go through the boxes from the left.', see: 'Box 0, then box 1, then box 2', lines: [2],
            panels: [array('counts', [1, 4, 6], { pointers: [{ name: 'index', index: 0 }] })] },
          { say: 'Ask: is this number goal or more?', see: '1 >= 4? No. 4 >= 4? Yes.', lines: [3],
            panels: [array('counts', [1, 4, 6], { pointers: [{ name: 'index', index: 1 }], tones: { 0: 'bad', 1: 'active' } })] },
          { say: 'If yes, return its box number and stop.', see: 'return 1', lines: [4],
            panels: [array('counts', [1, 4, 6], { pointers: [{ name: 'index', index: 1 }], tones: { 0: 'bad', 1: 'good' } })] },
          { say: 'If you run out of boxes, return -1.', see: 'Not needed here', lines: [5] },
        ],
      },
      solution: `def first_full_bin(counts, goal):
    for index in range(len(counts)):
        if counts[index] >= goal:
            return index
    return -1`,
      solutionNotes: 'Each earlier position has been ruled out by the time you return a match. The return after the loop handles empty lists and lists with no match.',
      complexity: { time: 'O(n)', space: 'O(1)', why: 'The scan can visit every bin once. It only needs the current index.' },
      tests: [
        { args: [[1, 4, 6], 4], expected: 1 }, { args: [[], 1], expected: -1 },
        { args: [[2], 3], expected: -1 }, { args: [[5, 5], 5], expected: 0 },
        { args: [[1, 2, 7], 6], expected: 2 },
      ],
    },
    {
      title: 'Buy once and sell later',
      prompt: '`prices` holds one price for each day.\n\nBuy once, then sell on a later day. Return the most you can make.\n\nIf you can’t make anything, return `0`.',
      difficulty: 'easy',
      leetcodeUrl: 'https://leetcode.com/problems/best-time-to-buy-and-sell-stock/',
      functionName: 'best_gain',
      starterCode: 'def best_gain(prices):\n    pass',
      hints: ['For a fixed selling day, ask which earlier price makes the most profitable purchase.', 'Carry the cheapest price as you scan. Start with the first price if the list has any days.', 'Check today’s gain using the earlier cheapest price. Then update cheapest for future days.'],
      breakdown: {
        idea: 'Remember the cheapest price so far. Check what selling today would make.',
        example: 'prices = [7, 2, 4, 1, 6]',
        steps: [
          { say: 'No prices? Return 0.', see: 'There are 5 prices, so carry on', lines: [2, 3],
            panels: [array('prices', [7, 2, 4, 1, 6])] },
          { say: 'Call the first price the cheapest. Set best to 0.', see: 'cheapest = 7, best = 0', lines: [4, 5],
            panels: [array('prices', [7, 2, 4, 1, 6], { pointers: [{ name: 'cheapest', index: 0 }], tones: { 0: 'active' } }), vars('Notes', { best: 0 })] },
          { say: 'Go day by day. Take the cheapest away from today’s price.', see: 'Last day: 6 - 1 = 5', lines: [6, 7, 8],
            panels: [array('prices', [7, 2, 4, 1, 6], { pointers: [{ name: 'cheapest', index: 3 }, { name: 'today', index: 4 }], tones: { 3: 'active', 4: 'active' } })] },
          { say: 'Is that more than best? Save it.', see: '5 > 2, so best = 5', lines: [9, 10],
            panels: [array('prices', [7, 2, 4, 1, 6], { pointers: [{ name: 'cheapest', index: 3 }, { name: 'today', index: 4 }], tones: { 3: 'good', 4: 'good' } }), vars('Notes', { best: 5 })] },
          { say: 'Is today’s price the new cheapest? Save it.', see: 'At price 1: 1 < 2, so cheapest = 1', lines: [11, 12],
            panels: [array('prices', [7, 2, 4, 1, 6], { pointers: [{ name: 'cheapest', index: 3 }], tones: { 3: 'active' } })] },
          { say: 'After the last day, return best.', see: '5', lines: [13],
            panels: [vars('Notes', { best: 5 })] },
        ],
      },
      solution: `def best_gain(prices):
    if len(prices) == 0:
        return 0
    cheapest = prices[0]
    best = 0
    for day in range(1, len(prices)):
        price = prices[day]
        gain = price - cheapest
        if gain > best:
            best = gain
        if price < cheapest:
            cheapest = price
    return best`,
      solutionNotes: 'The scan keeps two useful facts. `cheapest` is the lowest price before today and `best` records the greatest gain seen so far.',
      complexity: { time: 'O(n)', space: 'O(1)', why: 'The scan visits each day once and keeps a few numbers.' },
      tests: [
        { args: [[7, 2, 4, 1, 6]], expected: 5 }, { args: [[]], expected: 0 },
        { args: [[8]], expected: 0 }, { args: [[9, 5, 1]], expected: 0 },
        { args: [[2, 2, 4]], expected: 2 }, { args: [[2, 8, 1, 3]], expected: 6 },
        { args: [[6, 2, 4, 8]], expected: 6 },
      ],
    },
  ],
}

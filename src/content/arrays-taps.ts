import type { TapPart } from '../types'

const nums = [3, 7, 4, 9]
const prices = [7, 2, 4, 1, 6]

/** Part 1 leads to problem 1, part 2 to problem 2. */
export const arrayTaps: TapPart[] = [
  {
    title: 'Find the first match',
    code: `for i in range(len(nums)):
    if nums[i] >= 5:
        return i
return -1`,
    steps: [
      { kind: 'boxes', ask: 'Tap the 7.', values: nums, numbered: false, answer: 1, yes: 'Yes. This row of boxes is called an array.', no: 'Not that one. Look for the 7.', help: 'It is the second box.' },
      { kind: 'boxes', ask: 'Boxes count from 0. Tap box 0.', values: nums, answer: 0, yes: 'Yes. The first box is always 0.', no: 'Look at the small number under it.', help: 'Box 0 is the one on the far left.' },
      { kind: 'choice', ask: 'What is inside box 2?', values: nums, options: ['7', '4', '9'], answer: 1, yes: 'Yes. In Python, that is nums[2].', no: 'Find the small 2 under the boxes.', help: 'Count along the bottom: 0, 1, 2. Then look up.' },
      { kind: 'search', ask: 'Find the first number that is 5 or more.', values: nums, answer: 1, yes: '7 is big enough. Found it in box 1.', no: '', help: 'Open the boxes from left to right.' },
      { kind: 'choice', ask: 'You found one. Keep looking?', values: nums, mark: 1, options: ['Stop', 'Keep looking'], answer: 0, yes: 'Right. We only wanted the first one.', no: 'We only need the first one.', help: 'You already have the answer.' },
      { kind: 'line', ask: 'This code does what you just did. Tap the line that checks for 5 or more.', answer: 1, yes: 'Yes. >= means “this big or bigger”.', no: 'Look for the 5.', help: 'It is the line that starts with if.' },
      { kind: 'line', ask: 'Tap the line that stops at the first match.', answer: 2, yes: 'Yes. return hands back the box number and stops.', no: 'Look just under the check.', help: 'It says return i. The i is the box number.' },
      { kind: 'choice', ask: 'New boxes. Which box number does the code give back?', values: [2, 4, 6, 8], options: ['1', '2', '3'], answer: 1, yes: 'Yes. 6 is the first big enough number, in box 2.', no: 'Go left to right. Stop at 5 or more.', help: '2 is too small. 4 is too small. 6 is big enough. Which box is it in?' },
      { kind: 'line', ask: 'What if no number is big enough? Tap the line that runs at the end.', answer: 3, yes: 'Yes. Here, -1 means “not found”.', no: 'Look below the loop.', help: 'It is the very last line.' },
      { kind: 'line', ask: 'Now the target is called goal, not 5. Which line changes?', answer: 1, yes: 'Yes. It becomes if nums[i] >= goal.', no: 'Which line has the 5 in it?', help: 'It is the line that checks each number.' },
    ],
  },
  {
    title: 'Buy low, sell later',
    code: `cheapest = prices[0]
best = 0
for price in prices:
    if price - cheapest > best:
        best = price - cheapest
    if price < cheapest:
        cheapest = price
return best`,
    steps: [
      { kind: 'boxes', ask: 'Each box is one day’s price. Tap the cheapest.', values: prices, answer: 3, yes: 'Yes, 1. Cheap days are good for buying.', no: 'There is a lower one.', help: 'Look for the 1.' },
      { kind: 'choice', ask: 'You buy at 2 and sell the next day at 4. What do you make?', values: prices, mark: 1, options: ['2', '4', '6'], answer: 0, yes: 'Yes. Take the buying price away from the selling price.', no: 'You paid 2 to get 4.', help: 'Work out 4 - 2.' },
      { kind: 'choice', ask: 'Can you buy at 1 and sell at 7?', values: prices, mark: 3, options: ['Yes', 'No'], answer: 1, yes: 'Right. The 7 came first, and you can’t go back.', no: 'Days go left to right. Where is the 7?', help: 'You have to buy before you sell.' },
      { kind: 'boxes', ask: 'You sell on the last day, at 6. Tap the best day to buy.', values: prices, answer: 3, yes: 'Yes. Buy at 1, sell at 6, make 5.', no: 'An even cheaper day came before it.', help: 'Find the lowest price before the 6.' },
      { kind: 'choice', ask: 'So as you go along, what should you remember?', options: ['The cheapest price so far', 'The first price', 'Yesterday’s price'], answer: 0, yes: 'Yes. That is the whole trick.', no: 'Which earlier price makes you the most?', help: 'The lower you buy, the more you make.' },
      { kind: 'line', ask: 'Tap the line that saves a new cheapest price.', answer: 6, yes: 'Yes. It runs only when today is cheaper.', no: 'Look near the bottom of the loop.', help: 'It says cheapest = price.' },
      { kind: 'line', ask: 'Tap the line that saves a better result.', answer: 4, yes: 'Yes. best only changes when you beat it.', no: 'Look inside the loop for best =', help: 'It is just under the first if.' },
      { kind: 'choice', ask: 'Today is 4. cheapest is 2 and best is 0. What is best now?', options: ['0', '2', '4'], answer: 1, yes: 'Yes. 4 - 2 is 2, and 2 beats 0.', no: 'Take cheapest away from today’s price.', help: 'Work out 4 - 2. Is it more than 0?' },
      { kind: 'choice', ask: 'Prices only fall. What is the most you can make?', values: [9, 5, 1], options: ['0', '4', '8'], answer: 0, yes: 'Yes. You just don’t buy.', no: 'You can’t sell before you buy.', help: 'Every later day is cheaper, so skip it.' },
      { kind: 'choice', ask: 'The list is empty. No days at all. What do you return?', options: ['0', 'prices[0]'], answer: 0, yes: 'Yes. Check this first, or prices[0] will crash.', no: 'There is no box 0 in an empty list.', help: 'No days means nothing to make.' },
    ],
  },
]

import type { Lesson } from '../types'
import { array, map, vars, visual } from './trace'

export const pythonWarmUp: Lesson = {
  id: 'python-warm-up',
  title: 'Your first steps in Python',
  tagline: 'Give things names, repeat a step, and hand back an answer.',
  minutes: 18,
  analogy: 'Imagine a recipe card for making snack bags. You can label a bowl “crackers,” follow the same step for each bag, and hand someone the finished batch. A program is a set of instructions written precisely enough for a computer to follow.',
  clues: [
    'Name a number or piece of information you will need again.',
    'Use a list when you have several items in order.',
    'Use a dictionary when you want to find a value by its label.',
  ],
  blocks: [
    { kind: 'text', text: 'Python reads these first instructions from top to bottom. In `total = 0`, the variable name `total` refers to the number zero. The single `=` tells Python to give a name a value.' },
    { kind: 'text', text: 'In `total = total + 3`, Python works out the value on the right of `=` first. It looks up the old total, adds three, then gives `total` the new value.' },
    { kind: 'text', text: 'A **list** keeps several values in order. Square brackets hold the list and commas separate the items. In `[2, 4, 1]`, Python sees three numbers.' },
    { kind: 'text', text: 'A **loop** repeats an instruction. After `for bags in counts:`, the indented line runs once per item. Indentation means the spaces at the start of the line. They tell Python which instructions belong to the loop.' },
    { kind: 'text', text: 'On each turn, `bags` receives the next item from `counts`. The final `print(total)` displays the total after the loop.' },
    visual('Add the bags from each table', `counts = [2, 4, 1]
total = 0
for bags in counts:
    total = total + bags
print(total)`, emit => {
      const counts = [2, 4, 1]
      let total = 0
      emit('counts = [2, 4, 1]', 'Make a list with the number of bags from each of the three tables.', array('Bags at each table', counts))
      emit('total = 0', 'Start at zero because no table has been counted yet.', array('Bags at each table', counts), vars('Running total', { total }))
      counts.forEach((bags, index) => {
        const before = total
        total += bags
        emit(['for bags in counts:', '    total = total + bags'], `Add this table’s ${bags} ${bags === 1 ? 'bag' : 'bags'} to the previous total of ${before}. The new total includes every table visited so far.`,
          array('Bags at each table', counts, { pointers: [{ name: 'bags', index }] }), vars('This turn', { bags, total }))
      })
      emit('print(total)', `All the tables have been counted. Python displays ${total}.`, vars('Result', { total }))
    }),
    {
      kind: 'quiz',
      question: 'If `total` starts at 10 and the loop adds the items in `[2, 4]`, what will the final total be?',
      options: [
        { text: '6', correct: false, why: 'Six is what the loop adds. Starting at ten means the count already includes ten.' },
        { text: '16', correct: true, why: 'The first turn makes it twelve and the second makes it sixteen. Each turn starts with the value left by the previous one.' },
        { text: '14', correct: false, why: 'That would use ten again on the second turn. Giving the name a new value keeps the two from the first turn.' },
      ],
    },
    { kind: 'text', text: 'A **function** gives instructions a name so you can run them whenever you need them. `def add_bags(left, right):` defines a function with two input names. The indented body runs when you call `add_bags(2, 4)`, with `left` set to two and `right` to four.' },
    { kind: 'code', code: 'def add_bags(left, right):\n    return left + right\n\nprint(add_bags(2, 4))', caption: 'return hands six back to the caller. print displays it on the screen. The practice tests check what your function returns.' },
    { kind: 'text', text: 'A **dictionary**, written with braces, stores a value under a label called a **key**. In `{"apple": 3}`, the text `"apple"` is a key and `3` is its value. Quote marks turn a word into text, which Python calls a **string**.' },
    { kind: 'text', text: 'Square brackets after a dictionary’s name look up a key. If `orders` is `{"Maya": 2}`, then `orders["Maya"]` gives `2`.' },
    visual('Pick up an order by name', `orders = {"Maya": 2, "Sam": 5}
name = "Sam"
bags = orders[name]
print(bags)`, emit => {
      const orders = new Map([['Maya', 2], ['Sam', 5]])
      emit('orders = {"Maya": 2, "Sam": 5}', 'Put each count under its name so it can be retrieved using the name later.', map('Orders', orders))
      const name = 'Sam'
      emit('name = "Sam"', 'Save the name from the pickup slip so Python knows which key to use.', map('Orders', orders), vars('Pickup slip', { name }))
      const bags = orders.get(name)!
      emit('bags = orders[name]', `Open the entry under ${name}. Its value is ${bags} bags.`, map('Orders', orders), vars('Pickup slip', { name, bags }))
      emit('print(bags)', `Python displays ${bags}, the number of bags to hand over.`, vars('Result', { bags }))
    }),
    {
      kind: 'quiz',
      question: 'The orders are `{"Maya": 2, "Sam": 5}`. You have Maya’s name and need her count. What do you look up?',
      options: [
        { text: 'orders["Maya"]', correct: true, why: 'The key is the label you already have. Looking under it gives the value you need.' },
        { text: 'orders[2]', correct: false, why: 'Two is a value stored inside this dictionary. Square brackets ask Python to find a key.' },
        { text: 'orders[Maya]', correct: false, why: 'Without quotes, Python looks for a variable called Maya. Use quotes when you mean the name itself.' },
      ],
    },
    { kind: 'tip', title: 'Make a list as you go', text: 'Start with `totals = []` to make an empty list. `totals.append(total)` puts the current total at the end of the list. Use this when you want to return every subtotal.' },
    { kind: 'tip', title: 'Write your first function', text: 'The exercises start with a function that contains `pass`, an instruction that does nothing. Replace it with your own instructions. Leave the spaces before each line inside the function so Python knows where it belongs.' },
  ],
  exercises: [
    {
      title: 'Count the two tables',
      prompt: 'Two tables packed snack bags. Write `add_bags(left, right)` to return the total number of bags. Both inputs are whole numbers and either table can have zero bags.',
      difficulty: 'warm-up',
      functionName: 'add_bags',
      starterCode: 'def add_bags(left, right):\n    pass',
      hints: ['What would you do on paper with the two counts?', 'Python adds two numbers with +.', 'Put left + right after return inside the function.'],
      breakdown: {
        idea: 'Put the two numbers together.',
        example: 'left = 2, right = 4',
        steps: [
          { say: 'Add the two numbers and return the answer.', see: '2 + 4 = 6', lines: [2] },
        ],
      },
      solution: 'def add_bags(left, right):\n    return left + right',
      solutionNotes: 'The caller gives each input name a number. The function adds the numbers and gives back the sum.',
      complexity: { time: 'O(1)', space: 'O(1)', why: 'There is one addition and no growing collection of values. The next lesson explains this shorthand.' },
      tests: [
        { args: [2, 4], expected: 6 },
        { args: [0, 5], expected: 5 },
        { args: [7, 0], expected: 7 },
        { args: [0, 0], expected: 0 },
        { args: [100, 27], expected: 127 },
      ],
    },
    {
      title: 'Save each running total',
      prompt: 'A volunteer writes down the number of bags from each table. Return a new list with the total after each table, in the same order. For `[2, 4, 1]`, return `[2, 6, 7]`. An empty list of tables gives an empty list of totals.',
      difficulty: 'easy',
      leetcodeUrl: 'https://leetcode.com/problems/running-sum-of-1d-array/',
      functionName: 'running_totals',
      starterCode: 'def running_totals(counts):\n    pass',
      hints: ['You need to remember both the latest total and the list of totals already written down.', 'Start total at zero and totals as an empty list. Loop through counts in order.', 'Add the current count to total, append total to totals, then return totals after the loop.'],
      breakdown: {
        idea: 'Keep one total. Write it down after every table.',
        example: 'counts = [2, 4, 1]',
        steps: [
          { say: 'Start the total at 0, with an empty list.', see: 'total = 0, totals = []', lines: [2, 3],
            panels: [array('counts', [2, 4, 1]), array('totals', [])] },
          { say: 'Go through the counts. Add each one to the total.', see: 'First count: 0 + 2 = 2', lines: [4, 5],
            panels: [array('counts', [2, 4, 1], { pointers: [{ name: 'count', index: 0 }] }), vars('Notes', { total: 2 })] },
          { say: 'Write the new total at the end of the list.', see: 'totals = [2]', lines: [6],
            panels: [array('counts', [2, 4, 1], { pointers: [{ name: 'count', index: 0 }] }), array('totals', [2], { tones: { 0: 'good' } })] },
          { say: 'After the last count, return the list.', see: '[2, 6, 7]', lines: [7],
            panels: [array('counts', [2, 4, 1]), array('totals', [2, 6, 7], { tones: { 0: 'good', 1: 'good', 2: 'good' } })] },
        ],
      },
      solution: `def running_totals(counts):
    total = 0
    totals = []
    for count in counts:
        total = total + count
        totals.append(total)
    return totals`,
      solutionNotes: 'Add before appending so each subtotal includes the current table. `return` lines up with `for` so the function hands back the complete list.',
      complexity: { time: 'O(n)', space: 'O(n) result, O(1) extra', why: 'There is one turn and one saved subtotal for each of the n counts.' },
      tests: [
        { args: [[2, 4, 1]], expected: [2, 6, 7] },
        { args: [[]], expected: [] },
        { args: [[8]], expected: [8] },
        { args: [[0, 0, 0]], expected: [0, 0, 0] },
        { args: [[3, 0, 3, 1]], expected: [3, 3, 6, 7] },
      ],
    },
  ],
}

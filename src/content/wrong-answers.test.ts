import { spawnSync } from 'node:child_process'
import { expect, it } from 'vitest'
import { lessons } from './index'

/** Mistakes a learner could plausibly submit. Each must fail at least one test. */
const wrongAnswers: Record<string, string> = {
  'best_gain: only compares neighbouring days': `def best_gain(prices):
    best = 0
    for day in range(1, len(prices)):
        best = max(best, prices[day] - prices[day - 1])
    return best`,
  'matching_tags: overwrites the earliest position': `def matching_tags(prices, budget):
    seen = {}
    for index in range(len(prices)):
        if budget - prices[index] in seen:
            return [seen[budget - prices[index]], index]
        seen[prices[index]] = index
    return []`,
  'best_average: ignores the first window': `def best_average(scores, width):
    total = sum(scores[:width])
    best = total if len(scores) == width else None
    for right in range(width, len(scores)):
        total = total - scores[right - width] + scores[right]
        if best is None or total > best:
            best = total
    return best / width`,
  'balanced_brackets: skips a mismatched closer': `def balanced_brackets(symbols):
    opening_for = {")": "(", "]": "[", "}": "{"}
    stack = []
    for symbol in symbols:
        if symbol in opening_for:
            if len(stack) == 0:
                return False
            if stack[-1] == opening_for[symbol]:
                stack.pop()
        else:
            stack.append(symbol)
    return len(stack) == 0`,
  'balanced_brackets: ignores a closer when nothing is waiting': `def balanced_brackets(symbols):
    opening_for = {")": "(", "]": "[", "}": "{"}
    stack = []
    for index in range(len(symbols)):
        symbol = symbols[index]
        if symbol in opening_for:
            if len(stack) == 0:
                if index == 0:
                    return False
                continue
            if stack.pop() != opening_for[symbol]:
                return False
        else:
            stack.append(symbol)
    return len(stack) == 0`,
  'reverse_chain: swaps only the end values': `def reverse_chain(head):
    if head is None:
        return None
    last = head
    while last["next"] is not None:
        last = last["next"]
    head["value"], last["value"] = last["value"], head["value"]
    return head`,
  'max_depth: follows only the outer edges': `def max_depth(root):
    best = 0
    for side in ["left", "right"]:
        node = root
        count = 0
        while node is not None:
            count = count + 1
            node = node[side]
        best = max(best, count)
    return best`,
}

const check = `
import json, sys
payload = json.load(sys.stdin)
namespace = {}
exec(payload["code"], namespace)
function = namespace[payload["name"]]
print(all(function(*test["args"]) == test["expected"] for test in payload["tests"]))
`

const exercises = lessons.flatMap(lesson => lesson.exercises)

it.each(Object.entries(wrongAnswers))('rejects %s', (label, code) => {
  const name = label.split(':')[0]!
  const tests = exercises.find(exercise => exercise.functionName === name)!.tests
  const result = spawnSync('python', ['-X', 'utf8', '-c', check], {
    encoding: 'utf8',
    input: JSON.stringify({ code, name, tests }),
    timeout: 5_000,
  })
  expect(result.stderr).toBe('')
  expect(result.stdout.trim()).toBe('False')
})

import { spawnSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { lessons } from './index'
import type { Json, Panel, Tone } from '../types'

const order = [
  'python-warm-up', 'big-o', 'arrays', 'hash-maps', 'two-pointers',
  'sliding-window', 'stacks', 'binary-search', 'linked-lists', 'trees',
]

const featured = [
  'running-sum-of-1d-array', 'number-of-good-pairs', 'best-time-to-buy-and-sell-stock',
  'two-sum', 'two-sum-ii-input-array-is-sorted', 'longest-substring-without-repeating-characters',
  'valid-parentheses', 'binary-search', 'reverse-linked-list', 'maximum-depth-of-binary-tree',
]

const tones: Tone[] = ['active', 'good', 'bad', 'muted']

function checkIndex(index: number, length: number) {
  expect(Number.isInteger(index)).toBe(true)
  expect(index).toBeGreaterThanOrEqual(0)
  expect(index).toBeLessThan(length)
}

function checkPanel(panel: Panel) {
  if (panel.kind === 'array') {
    for (const pointer of panel.pointers ?? []) checkIndex(pointer.index, panel.values.length)
    for (const [index, tone] of Object.entries(panel.tones ?? {})) {
      checkIndex(Number(index), panel.values.length)
      expect(tones).toContain(tone)
    }
    if (panel.window) {
      checkIndex(panel.window.start, panel.values.length)
      checkIndex(panel.window.end, panel.values.length)
      expect(panel.window.start).toBeLessThanOrEqual(panel.window.end)
    }
  }

  if (panel.kind === 'linked-list' || panel.kind === 'tree') {
    const ids = panel.nodes.map(node => node.id)
    expect(new Set(ids).size).toBe(ids.length)
    const checkRef = (id: string | null) => {
      if (id !== null) expect(ids).toContain(id)
    }
    for (const node of panel.nodes) {
      if (node.tone !== undefined) expect(tones).toContain(node.tone)
    }
    if (panel.kind === 'linked-list') {
      for (const node of panel.nodes) checkRef(node.next)
      for (const pointer of panel.pointers ?? []) checkRef(pointer.nodeId)
    } else {
      checkRef(panel.rootId)
      for (const node of panel.nodes) {
        checkRef(node.left)
        checkRef(node.right)
      }
    }
  }

  if (panel.kind === 'map') {
    expect(new Set(panel.entries.map(entry => entry.key)).size).toBe(panel.entries.length)
    for (const entry of panel.entries) {
      if (entry.tone !== undefined) expect(tones).toContain(entry.tone)
    }
  }
  if (panel.kind === 'stack' && panel.topTone !== undefined) {
    expect(tones).toContain(panel.topTone)
    expect(panel.items.length).toBeGreaterThan(0)
  }
  if (panel.kind === 'queue' && panel.frontTone !== undefined) {
    expect(tones).toContain(panel.frontTone)
    expect(panel.items.length).toBeGreaterThan(0)
  }
}

type VisualExample = {
  functionName?: string
  args?: Json[]
  expected: Json
  resultKey: string
}

const badges = ['red', 'blue', 'red', 'red', 'blue']
const prices = [7, 2, 4, 1, 6]
const letters = ['b', 'a', 'b', 'c', 'a']
const shelf = [1, 2, 4, 5, 7, 9]
const scores = [4, -2, 3, 5, 1]
const lockers = [2, 5, 9, 12, 17, 23, 30]
const chain = { value: 4, next: { value: 6, next: { value: 9, next: null } } }
const tree = {
  value: 1,
  left: { value: 2, left: { value: 3, left: { value: 4, left: null, right: null }, right: null }, right: null },
  right: { value: 5, left: null, right: null },
}

const examples: Record<string, VisualExample[]> = {
  'python-warm-up': [
    { expected: 7, resultKey: 'total' },
    { expected: 5, resultKey: 'bags' },
  ],
  'big-o': [
    { functionName: 'count_pairs_slow', args: [badges], expected: 4, resultKey: 'pairs' },
    { functionName: 'count_pairs', args: [badges], expected: 4, resultKey: 'pairs' },
  ],
  arrays: [
    { functionName: 'best_gain_slow', args: [prices], expected: 5, resultKey: 'best' },
    { functionName: 'best_gain', args: [prices], expected: 5, resultKey: 'best' },
  ],
  'hash-maps': [
    { functionName: 'first_single_slow', args: [letters], expected: 3, resultKey: 'index' },
    { functionName: 'first_single', args: [letters], expected: 3, resultKey: 'index' },
    { functionName: 'find_partner', args: [[2, 8, 5, 3, 9], 12], expected: [3, 4], resultKey: 'positions' },
  ],
  'two-pointers': [
    { functionName: 'pair_slow', args: [shelf, 9], expected: [2, 5], resultKey: 'positions' },
    { functionName: 'pair_from_ends', args: [shelf, 9], expected: [2, 5], resultKey: 'positions' },
  ],
  'sliding-window': [
    { functionName: 'best_sum_slow', args: [scores, 3], expected: 9, resultKey: 'best' },
    { functionName: 'best_sum', args: [scores, 3], expected: 9, resultKey: 'best' },
    { functionName: 'longest_distinct', args: ['abbae'], expected: 3, resultKey: 'best' },
  ],
  stacks: [
    { functionName: 'balanced_by_removal', args: ['[({})]()'], expected: true, resultKey: 'balanced' },
    { functionName: 'balanced_brackets', args: ['[({})]()'], expected: true, resultKey: 'balanced' },
  ],
  'binary-search': [
    { functionName: 'find_locker_slow', args: [lockers, 17], expected: 4, resultKey: 'index' },
    { functionName: 'find_locker', args: [lockers, 17], expected: 4, resultKey: 'index' },
  ],
  'linked-lists': [
    { functionName: 'reverse_with_notes', args: [chain], expected: [9, 6, 4], resultKey: 'values' },
    { functionName: 'reverse_chain', args: [chain], expected: [9, 6, 4], resultKey: 'values' },
  ],
  trees: [
    { functionName: 'depth', args: [tree], expected: 4, resultKey: 'depth' },
    { functionName: 'depth_by_queue', args: [tree], expected: 4, resultKey: 'depth' },
  ],
}

const pythonCheck = `
import contextlib
import copy
import io
import json
import sys

payload = json.load(sys.stdin)

for example in payload["visuals"]:
    filename = example["title"]
    namespace = {}
    source = compile(example["code"], filename, "exec")
    executed = set()

    def trace(frame, event, _arg):
        if event == "line" and frame.f_code.co_filename == filename:
            executed.add(frame.f_lineno)
        return trace

    sys.settrace(trace)
    try:
        if "functionName" in example:
            exec(source, namespace)
            result = namespace[example["functionName"]](*example["args"])
        else:
            with contextlib.redirect_stdout(io.StringIO()) as written:
                exec(source, namespace)
            result = int(written.getvalue().strip())
    finally:
        sys.settrace(None)

    if example["resultKey"] == "values":
        values = []
        while result is not None:
            assert len(values) < len(example["expected"]), f"{filename}: unexpected link or cycle"
            values.append(result["value"])
            result = result["next"]
        result = values

    assert result == example["expected"], f"{filename}: expected {example['expected']!r}, got {result!r}"
    missing = set(example["lines"]) - executed
    assert not missing, f"{filename}: highlighted but never executed lines {sorted(missing)}"

for exercise in payload["exercises"]:
    def build_function(code_key):
        name = exercise["functionName"]
        label = f"{exercise['title']} ({code_key})"
        namespace = {}
        exec(compile(exercise[code_key], label, "exec"), namespace)
        function = namespace.get(name)
        assert callable(function), f"{label}: expected a function named {name}"
        return function

    solution = build_function("solution")
    starter = build_function("starterCode")
    starter_matches = []
    for index, case in enumerate(exercise["tests"], 1):
        args = case["args"]
        expected = case["expected"]
        actual = solution(*copy.deepcopy(args))
        assert actual == expected, f"{exercise['title']}, case {index}: expected {expected!r}, got {actual!r}"
        json.dumps(actual, allow_nan=False)
        starter_matches.append(starter(*copy.deepcopy(args)) == expected)

    assert not all(starter_matches), f"{exercise['title']}: starter passes the whole exercise"
`

it('exports unique IDs in the documented lesson order', () => {
  const ids = lessons.map(lesson => lesson.id)
  expect(ids).toEqual(order)
  expect(new Set(ids).size).toBe(ids.length)
  lessons.forEach((lesson, index) => {
    expect(lesson.exercises.at(-1)?.leetcodeUrl).toBe(`https://leetcode.com/problems/${featured[index]}/`)
  })
})

describe.each(lessons)('$id', lesson => {
  const visuals = lesson.blocks.flatMap(block => block.kind === 'visual' ? [block.visual] : [])

  it('offers quizzes with one correct answer and feedback for every option', () => {
    const quizzes = lesson.blocks.filter(block => block.kind === 'quiz')
    expect(quizzes.length).toBeGreaterThanOrEqual(2)
    for (const quiz of quizzes) {
      expect(quiz.options.filter(option => option.correct)).toHaveLength(1)
      expect(quiz.options.every(option => option.why.trim().length > 0)).toBe(true)
    }
  })

  it('keeps tap screens short and answerable', () => {
    if (!lesson.taps) return
    expect(lesson.taps).toHaveLength(lesson.exercises.length)
    for (const part of lesson.taps) {
      for (const step of part.steps) {
        const targets =
          step.kind === 'line' ? part.code.split('\n') : step.kind === 'choice' ? step.options : step.values
        checkIndex(step.answer, targets.length)
        expect(step.ask.length).toBeLessThanOrEqual(80)
        for (const reply of [step.yes, step.help]) {
          expect(reply.trim()).toBeTruthy()
          expect(reply.length).toBeLessThanOrEqual(80)
        }
        if (step.kind !== 'search') expect(step.no.trim()).toBeTruthy()
      }
    }
  })

  it('breaks every problem into short steps that cover the whole solution', () => {
    for (const { title, breakdown, solution } of lesson.exercises) {
      const covered = new Set(breakdown.steps.flatMap(step => step.lines))
      // Line 1 is the def line, which the starter code already has.
      expect([...covered].sort((a, b) => a - b), title).toEqual(solution.split('\n').slice(1).map((_, i) => i + 2))
      expect(breakdown.idea.length, title).toBeLessThanOrEqual(90)
      expect(breakdown.example.trim()).toBeTruthy()
      for (const step of breakdown.steps) {
        expect(step.say.length, step.say).toBeLessThanOrEqual(70)
        expect(step.see.trim()).toBeTruthy()
        step.panels?.forEach(checkPanel)
      }
    }
  })

  it('keeps frame highlights and panel references within bounds', () => {
    expect(visuals.length).toBeGreaterThanOrEqual(2)
    for (const { code, frames } of visuals) {
      const source = code.split('\n')
      expect(frames.length).toBeGreaterThan(1)
      for (const frame of frames) {
        expect(frame.lines.length).toBeGreaterThan(0)
        expect(new Set(frame.lines).size).toBe(frame.lines.length)
        for (const line of frame.lines) {
          checkIndex(line - 1, source.length)
          expect(source[line - 1]?.trim()).toBeTruthy()
        }
        expect(frame.caption.trim()).toBeTruthy()
        expect(frame.panels.length).toBeGreaterThan(0)
        frame.panels.forEach(checkPanel)
      }
    }
  })

  it('runs the example Python and all reference solutions locally', () => {
    const lessonExamples = examples[lesson.id]!
    expect(lessonExamples).toHaveLength(visuals.length)
    expect(lesson.exercises.length).toBeGreaterThanOrEqual(2)
    expect(lesson.exercises.length).toBeLessThanOrEqual(3)
    for (const exercise of lesson.exercises) {
      expect(exercise.hints).toHaveLength(3)
      expect(exercise.tests.length).toBeGreaterThanOrEqual(5)
    }

    const visualInputs = visuals.map((visual, index) => {
      const example = lessonExamples[index]!
      const result = visual.frames.at(-1)?.panels
        .flatMap(panel => panel.kind === 'vars' ? panel.vars : [])
        .find(variable => variable.name === example.resultKey)
      const rendered = typeof example.expected === 'boolean'
        ? example.expected ? 'True' : 'False'
        : typeof example.expected === 'number' ? String(example.expected) : JSON.stringify(example.expected)
      expect(result?.value.replaceAll(' ', ''), visual.title).toBe(rendered)
      return { ...example, title: visual.title, code: visual.code, lines: visual.frames.flatMap(frame => frame.lines) }
    })

    const result = spawnSync('python', ['-X', 'utf8', '-c', pythonCheck], {
      encoding: 'utf8',
      input: JSON.stringify({ visuals: visualInputs, exercises: lesson.exercises }),
      timeout: 5_000,
    })
    expect(result.error).toBeUndefined()
    expect(result.status, result.stderr).toBe(0)
  })
})

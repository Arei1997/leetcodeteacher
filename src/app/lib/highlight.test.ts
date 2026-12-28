import { expect, test } from 'vitest'
import { highlightPython } from './highlight'

test('keeps every line and character while marking keywords', () => {
  const code = 'def f(x):\n\n    return x + 1'
  const lines = highlightPython(code)
  expect(lines.map((line) => line.map((t) => t.text).join('')).join('\n')).toBe(code)
  expect(lines[0]![0]).toEqual({ text: 'def', className: 'tok-keyword' })
})

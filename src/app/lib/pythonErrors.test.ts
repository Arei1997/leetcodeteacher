import { describe, expect, it } from 'vitest'
import { explainPythonError, extractLineNumber } from './pythonErrors'

describe('extractLineNumber', () => {
  it('picks the innermost line number from <solution.py> in a traceback', () => {
    const tb = [
      'Traceback (most recent call last):',
      '  File "<harness>", line 42, in run',
      '  File "<solution.py>", line 3, in outer',
      '  File "<solution.py>", line 7, in helper',
      'IndexError: list index out of range',
    ].join('\n')
    expect(extractLineNumber(tb)).toBe(7)
  })

  it('prefers explicit line when valid', () => {
    expect(extractLineNumber('File "<solution.py>", line 9', 4)).toBe(4)
    expect(extractLineNumber(undefined, null)).toBeNull()
  })
})

describe('explainPythonError', () => {
  it('explains SyntaxError with line number and original message', () => {
    const result = explainPythonError({
      type: 'SyntaxError',
      message: "expected ':'",
      line: 2,
    })
    expect(result.title).toContain('line 2')
    expect(result.line).toBe(2)
    expect(result.explanation).toContain('colon')
    expect(result.original).toBe("SyntaxError: expected ':'")
  })

  it('explains NameError and highlights the missing variable name', () => {
    const result = explainPythonError({
      type: 'NameError',
      message: "name 'totl' is not defined",
      line: 5,
    })
    expect(result.title).toBe('Unknown name on line 5')
    expect(result.explanation).toContain('`totl`')
    expect(result.original).toBe("NameError: name 'totl' is not defined")
  })

  it('explains IndexError and KeyError clearly for beginners', () => {
    const idx = explainPythonError({ type: 'IndexError', message: 'list index out of range', line: 4 })
    expect(idx.explanation).toContain('len(items) - 1')

    const key = explainPythonError({ type: 'KeyError', message: "'a'", line: 6 })
    expect(key.explanation).toContain('.get(')
  })

  it('explains AttributeError on NoneType with the common .append()/.sort() pitfall', () => {
    const err = explainPythonError({
      type: 'AttributeError',
      message: "'NoneType' object has no attribute 'append'",
      line: 8,
    })
    expect(err.explanation).toContain('None')
    expect(err.explanation).toContain('in place')
  })

  it('explains TimeoutError kindly without a line number', () => {
    const err = explainPythonError({ type: 'TimeoutError', message: 'Timed out' })
    expect(err.line).toBeNull()
    expect(err.title).toContain('10 seconds')
    expect(err.explanation).toContain('`while`')
  })
})

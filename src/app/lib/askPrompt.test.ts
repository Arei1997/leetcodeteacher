import { describe, expect, it } from 'vitest'
import { isOwnPage, readClaudeLine } from '../../../server/askClaude'
import { lessons } from '../../content'
import { buildPrompt, claudeLink, splitReply, type AskContext } from './askPrompt'

const lesson = lessons[0]!
const context: AskContext = {
  lesson,
  exercise: lesson.exercises[0],
  readingLesson: false,
  code: 'def add_bags(left, right):\n    return counts',
  run: {
    code: 'def add_bags(left, right):\n    return counts',
    result: {
      kind: 'completed',
      passedCount: 0,
      totalCount: 1,
      allPassed: false,
      results: [
        {
          index: 0,
          args: [2, 4],
          expected: 6,
          passed: false,
          actualDisplay: '',
          stdout: '',
          error: { title: '', explanation: '', line: 2, original: "NameError: name 'counts' is not defined" },
        },
      ],
    },
  },
}

describe('asking Claude', () => {
  it('sends the code, the error and the question', () => {
    const prompt = buildPrompt(context, [{ from: 'you', text: 'Why does it crash?' }])
    expect(prompt).toContain('return counts')
    expect(prompt).toContain("NameError: name 'counts' is not defined on line 2")
    expect(prompt).toContain('Learner: Why does it crash?')
    expect(prompt).not.toContain('edited since')
  })

  it('says when the result is from older code', () => {
    expect(buildPrompt({ ...context, code: 'x' }, [])).toContain('edited since')
  })

  it('puts the question in the website link', () => {
    const url = new URL(claudeLink(context, 'Why & how?'))
    expect(url.origin).toBe('https://claude.ai')
    expect(url.searchParams.get('q')).toMatch(/^Why & how\?/)
  })

  it('splits code out of a reply, even before the block is finished', () => {
    expect(splitReply('Try this:\n```python\nx = 1\n```\nDone.')).toEqual([
      { kind: 'text', text: 'Try this:' },
      { kind: 'code', text: 'x = 1' },
      { kind: 'text', text: 'Done.' },
    ])
    expect(splitReply('Hi\n```python\nx = 1')).toEqual([
      { kind: 'text', text: 'Hi' },
      { kind: 'code', text: 'x = 1' },
    ])
  })

  it('drops bold around code, which would show as asterisks', () => {
    expect(splitReply('**`return`** is **not** `2 ** 3`')).toEqual([
      { kind: 'text', text: '`return` is **not** `2 ** 3`' },
    ])
  })

  it('reads text, errors and the end from Claude Code', () => {
    const delta = { type: 'stream_event', event: { delta: { type: 'text_delta', text: 'Hi' } } }
    expect(readClaudeLine(JSON.stringify(delta))).toEqual({ text: 'Hi' })
    expect(readClaudeLine('{"type":"result","is_error":false}')).toEqual({ done: true })
    expect(readClaudeLine('{"type":"result","is_error":true,"result":"Limit"}')).toEqual({ error: 'Limit' })
    expect(readClaudeLine('not json')).toBeNull()
  })

  it('only answers its own page', () => {
    const own = { host: 'localhost:5173', origin: 'http://localhost:5173', 'content-type': 'application/json' }
    expect(isOwnPage(own)).toBe(true)
    expect(isOwnPage({ ...own, origin: 'https://evil.example' })).toBe(false)
    expect(isOwnPage({ ...own, origin: undefined })).toBe(false)
    expect(isOwnPage({ ...own, host: 'evil.example', origin: 'http://evil.example' })).toBe(false)
    expect(isOwnPage({ ...own, 'content-type': 'text/plain' })).toBe(false)
  })
})

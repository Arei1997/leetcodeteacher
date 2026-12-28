import { describe, expect, it } from 'vitest'
import { parseRichText, splitParagraphs } from './richText'

describe('parseRichText', () => {
  it('parses plain text with no markup', () => {
    expect(parseRichText('Hello beginner!')).toEqual([{ kind: 'text', text: 'Hello beginner!' }])
  })

  it('parses **bold** and `code` segments in order', () => {
    expect(parseRichText('Use a **hash map** (`dict`) for **O(1)** lookup.')).toEqual([
      { kind: 'text', text: 'Use a ' },
      { kind: 'bold', text: 'hash map' },
      { kind: 'text', text: ' (' },
      { kind: 'code', text: 'dict' },
      { kind: 'text', text: ') for ' },
      { kind: 'bold', text: 'O(1)' },
      { kind: 'text', text: ' lookup.' },
    ])
  })

  it('keeps ** literal inside inline code (e.g. Python exponentiation)', () => {
    expect(parseRichText('Compute `2 ** 3` and **done**.')).toEqual([
      { kind: 'text', text: 'Compute ' },
      { kind: 'code', text: '2 ** 3' },
      { kind: 'text', text: ' and ' },
      { kind: 'bold', text: 'done' },
      { kind: 'text', text: '.' },
    ])
  })

  it('preserves unclosed markers and empty markers as literal text', () => {
    expect(parseRichText('Unclosed **bold and `code')).toEqual([
      { kind: 'text', text: 'Unclosed **bold and `code' },
    ])
    expect(parseRichText('Empty **** and `` stay literal')).toEqual([
      { kind: 'text', text: 'Empty **** and `` stay literal' },
    ])
  })

  it('does not treat HTML tags as markup', () => {
    expect(parseRichText('<script>alert(1)</script> **safe**')).toEqual([
      { kind: 'text', text: '<script>alert(1)</script> ' },
      { kind: 'bold', text: 'safe' },
    ])
  })

  it('splits paragraphs on blank lines', () => {
    expect(splitParagraphs('First paragraph.\n\nSecond paragraph.\r\n\r\nThird.')).toEqual([
      'First paragraph.',
      'Second paragraph.',
      'Third.',
    ])
  })
})

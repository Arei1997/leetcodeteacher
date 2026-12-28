import { expect, it } from 'vitest'
import { splitSentences } from './sentences'

it('puts each sentence on its own', () => {
  expect(splitSentences('One thing. Is it two? `x` is three.')).toEqual(['One thing.', 'Is it two?', '`x` is three.'])
})

it('leaves code, bold and decimals whole', () => {
  for (const text of ['Use `a. B` here.', 'A **bold. Run** stays.', 'About 1.5 times.']) {
    expect(splitSentences(text)).toEqual([text])
  }
})

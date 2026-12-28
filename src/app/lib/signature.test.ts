import { expect, test } from 'vitest'
import { parameterNames } from './signature'

test('reads parameter names in order', () => {
  expect(parameterNames('def pair(prices, budget):\n    pass', 'pair')).toEqual(['prices', 'budget'])
  expect(parameterNames('def nothing():\n    pass', 'nothing')).toEqual([])
})

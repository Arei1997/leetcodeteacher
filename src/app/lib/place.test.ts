import { expect, it } from 'vitest'
import { parsePlace } from './place'

const start = { view: 'tap', part: 0, tap: 0, step: 0 }

it('starts at the beginning when nothing usable is saved', () => {
  for (const raw of [null, '', 'oops', 'null', '3', '{"view":"x","part":-1,"tap":1.5,"step":"2"}']) {
    expect(parsePlace(raw)).toEqual(start)
  }
})

it('restores a saved place', () => {
  const place = { view: 'steps', part: 1, tap: 4, step: 7 }
  expect(parsePlace(JSON.stringify(place))).toEqual(place)
})

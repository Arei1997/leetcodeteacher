import { describe, expect, it } from 'vitest'
import { loadAskPanel, placeAt } from './askPlace'

describe('moving the Ask Claude panel', () => {
  const read = { start: 0.45, end: 1 }

  it('docks at the edges, below the lesson, or into the tabs', () => {
    expect(placeAt(0.05, 0.5, read)).toBe('left')
    expect(placeAt(0.95, 0.5, read)).toBe('right')
    expect(placeAt(0.7, 0.8, read)).toBe('bottom')
    expect(placeAt(0.7, 0.2, read)).toBe('tabs')
  })

  it('stays put over the code or outside the workspace', () => {
    expect(placeAt(0.3, 0.5, read)).toBeNull()
    expect(placeAt(0.7, -0.1, read)).toBeNull()
  })

  it('treats a panel already on the right as the right side', () => {
    expect(placeAt(0.8, 0.5, { start: 0.35, end: 0.74 })).toBe('right')
  })

  it('starts in the tabs when nothing is saved', () => {
    expect(loadAskPanel()).toEqual({ place: 'tabs', open: false })
  })
})

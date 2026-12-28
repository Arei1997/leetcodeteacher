import { describe, expect, it } from 'vitest'
import { homeHref, lessonHref, parseHashRoute } from './router'

describe('hash router', () => {
  it('parses home routes', () => {
    expect(parseHashRoute('')).toEqual({ kind: 'home' })
    expect(parseHashRoute('#')).toEqual({ kind: 'home' })
    expect(parseHashRoute('#/')).toEqual({ kind: 'home' })
    expect(parseHashRoute('#/unknown/path')).toEqual({ kind: 'home' })
  })

  it('parses and formats lesson routes cleanly', () => {
    const href = lessonHref('two-pointers')
    expect(href).toBe('#/lesson/two-pointers')
    expect(parseHashRoute(href)).toEqual({ kind: 'lesson', lessonId: 'two-pointers' })
    expect(homeHref()).toBe('#/')
  })

  it('parses the open problem and ignores nonsense', () => {
    expect(lessonHref('stacks', 2)).toBe('#/lesson/stacks/2')
    expect(parseHashRoute('#/lesson/stacks/2')).toEqual({ kind: 'lesson', lessonId: 'stacks', problem: 2 })
    expect(parseHashRoute('#/lesson/stacks/abc')).toEqual({ kind: 'lesson', lessonId: 'stacks' })
  })

  it('parses dev fixture routes', () => {
    expect(parseHashRoute('#/dev')).toEqual({ kind: 'dev-fixture', lessonId: undefined })
    expect(parseHashRoute('#/dev/fixture-panels-showcase')).toEqual({
      kind: 'dev-fixture',
      lessonId: 'fixture-panels-showcase',
    })
  })
})

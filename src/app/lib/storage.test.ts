import { describe, expect, it } from 'vitest'
import {
  clearDraft,
  createEmptyProgress,
  exerciseKey,
  loadProgress,
  markExerciseSolved,
  markLessonCompleted,
  markLessonVisited,
  markQuizSolved,
  saveProgress,
  setDraft,
  STORAGE_KEY,
  type StorageLike,
} from './storage'

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike {
  const store = new Map<string, string>(Object.entries(initial))
  return {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v)
    },
    removeItem: (k) => {
      store.delete(k)
    },
  }
}

describe('progress storage', () => {
  it('returns clean empty progress when storage is null or missing key', () => {
    expect(loadProgress(null)).toEqual(createEmptyProgress())
    expect(loadProgress(createMemoryStorage())).toEqual(createEmptyProgress())
  })

  it('survives corrupt JSON, non-object JSON, and invalid field types', () => {
    expect(loadProgress(createMemoryStorage({ [STORAGE_KEY]: '{not json' }))).toEqual(createEmptyProgress())
    expect(loadProgress(createMemoryStorage({ [STORAGE_KEY]: '42' }))).toEqual(createEmptyProgress())
    expect(loadProgress(createMemoryStorage({ [STORAGE_KEY]: '[]' }))).toEqual(createEmptyProgress())

    const partiallyCorrupt = JSON.stringify({
      version: 99,
      visitedLessons: ['arrays', 123, '', 'arrays'],
      completedLessons: 'wrong',
      solvedExercises: { arrays: ['k1', null, 'k1'], bad: 42 },
      solvedQuizzes: { arrays: [0, -1, 1.5, 2, 0] },
      drafts: { good: 'def f(): pass', bad: 123 },
      lastLessonId: '',
    })

    const loaded = loadProgress(createMemoryStorage({ [STORAGE_KEY]: partiallyCorrupt }))
    expect(loaded).toEqual({
      version: 1,
      visitedLessons: ['arrays'],
      completedLessons: [],
      solvedExercises: { arrays: ['k1'] },
      solvedQuizzes: { arrays: [0, 2] },
      drafts: { good: 'def f(): pass' },
      lastLessonId: null,
    })
  })

  it('survives storage errors (SecurityError / QuotaExceededError)', () => {
    const brokenStorage: StorageLike = {
      getItem: () => {
        throw new Error('SecurityError')
      },
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }
    expect(loadProgress(brokenStorage)).toEqual(createEmptyProgress())
    expect(saveProgress(createEmptyProgress(), brokenStorage)).toBe(false)
  })

  it('round-trips visits, solved quizzes, solved exercises, completion, and drafts', () => {
    const mem = createMemoryStorage()
    let state = createEmptyProgress()
    const key = exerciseKey('two-pointers', 0, 'two_sum')

    state = markLessonVisited(state, 'two-pointers')
    state = markQuizSolved(state, 'two-pointers', 3)
    state = setDraft(state, key, 'def two_sum(a, t):\n    return [0, 1]')
    state = markExerciseSolved(state, 'two-pointers', key, 1)

    expect(saveProgress(state, mem)).toBe(true)

    const reloaded = loadProgress(mem)
    expect(reloaded.visitedLessons).toEqual(['two-pointers'])
    expect(reloaded.completedLessons).toEqual(['two-pointers'])
    expect(reloaded.solvedExercises['two-pointers']).toEqual([key])
    expect(reloaded.solvedQuizzes['two-pointers']).toEqual([3])
    expect(reloaded.drafts[key]).toContain('return [0, 1]')
    expect(reloaded.lastLessonId).toBe('two-pointers')

    const afterClear = clearDraft(markLessonCompleted(reloaded, 'two-pointers', false), key)
    expect(afterClear.completedLessons).toEqual([])
    expect(afterClear.drafts[key]).toBeUndefined()
  })
})

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem?(key: string): void
}

export interface ProgressState {
  version: 1
  visitedLessons: string[]
  completedLessons: string[]
  /** Map of lessonId -> list of solved exercise keys */
  solvedExercises: Record<string, string[]>
  /** Map of lessonId -> list of correctly answered quiz block indices */
  solvedQuizzes: Record<string, number[]>
  /** Map of draftKey -> saved Python code */
  drafts: Record<string, string>
  lastLessonId: string | null
}

export const STORAGE_KEY = 'leetcode-teacher:v1'

export function createEmptyProgress(): ProgressState {
  return {
    version: 1,
    visitedLessons: [],
    completedLessons: [],
    solvedExercises: {},
    solvedQuizzes: {},
    drafts: {},
    lastLessonId: null,
  }
}

export function exerciseKey(lessonId: string, index: number, functionName: string): string {
  return `${lessonId}::${index}::${functionName}`
}

function isStringArray(val: unknown): val is string[] {
  return Array.isArray(val) && val.every((item) => typeof item === 'string')
}

function sanitizeStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const item of val) {
    if (typeof item === 'string' && item.length > 0 && !seen.has(item)) {
      seen.add(item)
      out.push(item)
    }
  }
  return out
}

function sanitizeStringListRecord(val: unknown): Record<string, string[]> {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return {}
  const out: Record<string, string[]> = {}
  for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
    if (typeof k === 'string' && Array.isArray(v)) {
      const cleaned = sanitizeStringArray(v)
      if (cleaned.length > 0) out[k] = cleaned
    }
  }
  return out
}

function sanitizeNumberListRecord(val: unknown): Record<string, number[]> {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return {}
  const out: Record<string, number[]> = {}
  for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
    if (typeof k === 'string' && Array.isArray(v)) {
      const seen = new Set<number>()
      const nums: number[] = []
      for (const item of v) {
        if (typeof item === 'number' && Number.isInteger(item) && item >= 0 && !seen.has(item)) {
          seen.add(item)
          nums.push(item)
        }
      }
      if (nums.length > 0) out[k] = nums
    }
  }
  return out
}

function sanitizeStringRecord(val: unknown): Record<string, string> {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return {}
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
    if (typeof k === 'string' && typeof v === 'string') {
      out[k] = v
    }
  }
  return out
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage
    }
  } catch {
    return null
  }
  return null
}

/**
 * Loads progress from storage. Survives missing localStorage, SecurityError,
 * invalid JSON, or partially corrupt fields.
 */
export function loadProgress(storage: StorageLike | null = getDefaultStorage()): ProgressState {
  if (!storage) return createEmptyProgress()
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (!raw) return createEmptyProgress()
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return createEmptyProgress()
    }
    const obj = parsed as Record<string, unknown>
    return {
      version: 1,
      visitedLessons: isStringArray(obj.visitedLessons)
        ? sanitizeStringArray(obj.visitedLessons)
        : sanitizeStringArray(obj.visitedLessons),
      completedLessons: sanitizeStringArray(obj.completedLessons),
      solvedExercises: sanitizeStringListRecord(obj.solvedExercises),
      solvedQuizzes: sanitizeNumberListRecord(obj.solvedQuizzes),
      drafts: sanitizeStringRecord(obj.drafts),
      lastLessonId: typeof obj.lastLessonId === 'string' && obj.lastLessonId.length > 0 ? obj.lastLessonId : null,
    }
  } catch {
    return createEmptyProgress()
  }
}

/** Saves progress safely. Returns true on success, false if storage is unavailable or full. */
export function saveProgress(
  state: ProgressState,
  storage: StorageLike | null = getDefaultStorage(),
): boolean {
  if (!storage) return false
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

export function markLessonVisited(state: ProgressState, lessonId: string): ProgressState {
  const visitedLessons = state.visitedLessons.includes(lessonId)
    ? state.visitedLessons
    : [...state.visitedLessons, lessonId]
  return {
    ...state,
    visitedLessons,
    lastLessonId: lessonId,
  }
}

export function markLessonCompleted(state: ProgressState, lessonId: string, done = true): ProgressState {
  const exists = state.completedLessons.includes(lessonId)
  if (done && exists) return state
  if (!done && !exists) return state
  return {
    ...state,
    completedLessons: done
      ? [...state.completedLessons, lessonId]
      : state.completedLessons.filter((id) => id !== lessonId),
  }
}

export function markExerciseSolved(
  state: ProgressState,
  lessonId: string,
  exKey: string,
  totalExercisesInLesson?: number,
): ProgressState {
  const prev = state.solvedExercises[lessonId] ?? []
  const nextList = prev.includes(exKey) ? prev : [...prev, exKey]
  const nextSolved = { ...state.solvedExercises, [lessonId]: nextList }
  let nextState: ProgressState = {
    ...state,
    solvedExercises: nextSolved,
  }
  if (totalExercisesInLesson !== undefined && totalExercisesInLesson > 0 && nextList.length >= totalExercisesInLesson) {
    nextState = markLessonCompleted(nextState, lessonId, true)
  }
  return nextState
}

export function markQuizSolved(state: ProgressState, lessonId: string, blockIndex: number): ProgressState {
  const prev = state.solvedQuizzes[lessonId] ?? []
  if (prev.includes(blockIndex)) return state
  return {
    ...state,
    solvedQuizzes: {
      ...state.solvedQuizzes,
      [lessonId]: [...prev, blockIndex],
    },
  }
}

export function setDraft(state: ProgressState, key: string, code: string): ProgressState {
  if (state.drafts[key] === code) return state
  return {
    ...state,
    drafts: {
      ...state.drafts,
      [key]: code,
    },
  }
}

export function clearDraft(state: ProgressState, key: string): ProgressState {
  if (!(key in state.drafts)) return state
  const nextDrafts = { ...state.drafts }
  delete nextDrafts[key]
  return {
    ...state,
    drafts: nextDrafts,
  }
}

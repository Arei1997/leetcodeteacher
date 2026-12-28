/** Where you are in a lesson, so opening it again carries on from there. */
export interface Place {
  /** tap: tap screens. steps: one part at a time. all: the whole lesson. */
  view: 'tap' | 'steps' | 'all'
  part: number
  tap: number
  step: number
}

const key = (lessonId: string) => `leetcode-teacher:place:${lessonId}`
const START: Place = { view: 'tap', part: 0, tap: 0, step: 0 }

const count = (value: unknown) => (typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : 0)

export function parsePlace(raw: string | null): Place {
  if (!raw) return START
  try {
    const saved = JSON.parse(raw) as Partial<Place> | null
    if (!saved || typeof saved !== 'object') return START
    const view = saved.view === 'steps' || saved.view === 'all' ? saved.view : 'tap'
    return { view, part: count(saved.part), tap: count(saved.tap), step: count(saved.step) }
  } catch {
    return START
  }
}

export function loadPlace(lessonId: string): Place {
  try {
    return parsePlace(localStorage.getItem(key(lessonId)))
  } catch {
    return START
  }
}

export function savePlace(lessonId: string, place: Place) {
  try {
    localStorage.setItem(key(lessonId), JSON.stringify(place))
  } catch {
    // The place still holds until the page closes.
  }
}

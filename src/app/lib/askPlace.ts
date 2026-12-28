/** Where the Ask Claude panel sits: with the lesson tabs, or docked on its own. */
export type AskPlace = 'tabs' | 'left' | 'right' | 'bottom'

export const ASK_PLACES: { place: AskPlace; label: string }[] = [
  { place: 'left', label: 'Move to the left' },
  { place: 'bottom', label: 'Move below the lesson' },
  { place: 'right', label: 'Move to the right' },
  { place: 'tabs', label: 'Move into the tabs' },
]

const KEY = 'leetcode-teacher:ask-panel'

export interface AskPanel {
  place: AskPlace
  open: boolean
}

export function loadAskPanel(): AskPanel {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<AskPanel> | null
    const place = ASK_PLACES.find((p) => p.place === saved?.place)?.place ?? 'tabs'
    // As a tab it would cover the lesson, so it only reopens by itself when docked.
    return { place, open: place !== 'tabs' && saved?.open === true }
  } catch {
    return { place: 'tabs', open: false }
  }
}

export function saveAskPanel(panel: AskPanel) {
  try {
    localStorage.setItem(KEY, JSON.stringify(panel))
  } catch {
    // The panel still moves, it just is not remembered.
  }
}

/** Left and right edges of the lesson column, as fractions of the workspace width. */
export interface ReadEdges {
  start: number
  end: number
}

/** Where the panel would land if dropped at `x`, `y` (fractions of the workspace), or null for nowhere. */
export function placeAt(x: number, y: number, read: ReadEdges): AskPlace | null {
  if (x < 0 || x > 1 || y < 0 || y > 1) return null
  if (x < 0.12) return 'left'
  if (x > Math.min(0.88, read.end)) return 'right'
  if (x < read.start) return null
  return y > 0.6 ? 'bottom' : 'tabs'
}

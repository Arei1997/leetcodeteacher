import { useSyncExternalStore } from 'react'

const KEY = 'leetcode-teacher:walkthrough-code'
const listeners = new Set<() => void>()

function load(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'hidden'
  } catch {
    return true
  }
}

let visible = load()

function setVisible(next: boolean) {
  visible = next
  try {
    localStorage.setItem(KEY, next ? 'shown' : 'hidden')
  } catch {
    // The choice still holds until the page closes.
  }
  listeners.forEach((notify) => notify())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** One choice shared by every walkthrough and remembered between visits. */
export function useCodeVisible() {
  return [useSyncExternalStore(subscribe, () => visible), setVisible] as const
}

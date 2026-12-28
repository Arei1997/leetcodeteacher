import { useEffect, useRef, useState, type MouseEvent, type PointerEvent, type RefObject } from 'react'
import { placeAt, type AskPlace, type ReadEdges } from '../lib/askPlace'

const START_DISTANCE = 6

export interface AskDrag {
  place: AskPlace | null
  read: ReadEdges
}

/** Drags the Ask Claude panel by its tab or title. Escape cancels. */
export function useAskDrag(
  workspace: RefObject<HTMLElement | null>,
  readColumn: RefObject<HTMLElement | null>,
  onDrop: (place: AskPlace) => void,
) {
  const [drag, setDrag] = useState<AskDrag | null>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  const justDragged = useRef(false)
  const dragging = drag !== null

  const cancel = () => {
    start.current = null
    setDrag(null)
  }

  useEffect(() => {
    if (!dragging) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dragging])

  const handleProps = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return
      // Capture now: a quick drag leaves the small handle before the first move arrives.
      e.currentTarget.setPointerCapture(e.pointerId)
      start.current = { x: e.clientX, y: e.clientY }
      justDragged.current = false
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const from = start.current
      if (!from || !workspace.current || !readColumn.current) return
      if (!dragging) {
        if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < START_DISTANCE) return
        justDragged.current = true
      }
      const box = workspace.current.getBoundingClientRect()
      const column = readColumn.current.getBoundingClientRect()
      const read = { start: (column.left - box.left) / box.width, end: (column.right - box.left) / box.width }
      setDrag({ read, place: placeAt((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height, read) })
    },
    onPointerUp: () => {
      if (drag?.place) onDrop(drag.place)
      cancel()
    },
    onPointerCancel: cancel,
    // Letting go of a drag also clicks the tab; ignore that click.
    onClickCapture: (e: MouseEvent) => {
      if (!justDragged.current) return
      justDragged.current = false
      e.preventDefault()
      e.stopPropagation()
    },
  }

  return { drag, handleProps }
}

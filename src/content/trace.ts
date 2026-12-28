import type { Block, Frame, Panel } from '../types'

type EmitFrame = (statement: string | string[], caption: string, ...panels: Panel[]) => void
type ArrayState = Pick<Extract<Panel, { kind: 'array' }>, 'pointers' | 'tones' | 'window'>

export function visual(title: string, code: string, run: (emit: EmitFrame) => void): Block {
  const frames: Frame[] = []
  const source = code.split('\n')
  run((statement, caption, ...panels) => {
    const statements = typeof statement === 'string' ? [statement] : statement
    const lines = statements.map(line => {
      const index = source.indexOf(line)
      if (index < 0 || index !== source.lastIndexOf(line)) {
        throw new Error(`Expected exactly one line for ${JSON.stringify(line)} in ${title}`)
      }
      return index + 1
    })
    frames.push({ caption, lines, panels })
  })
  return { kind: 'visual', visual: { title, code, frames } }
}

export function array(label: string, values: readonly (string | number)[], state: ArrayState = {}): Panel {
  return { kind: 'array', label, values: [...values], ...state }
}

export function vars(label: string, values: Record<string, string | number>): Panel {
  return {
    kind: 'vars',
    label,
    vars: Object.entries(values).map(([name, value]) => ({ name, value: String(value) })),
  }
}

export function map(label: string, values: ReadonlyMap<string | number, string | number>): Panel {
  return {
    kind: 'map',
    label,
    entries: Array.from(values, ([key, value]) => ({ key: String(key), value: String(value) })),
  }
}

/**
 * The contract between lesson content (src/content) and the app (src/app).
 * Content is plain data; the app renders any valid Lesson without special cases.
 */

/** JSON values only, so tests can cross into the Python runner. */
export type Json = null | boolean | number | string | Json[] | { [key: string]: Json }

/** active: being looked at. good: match/answer. bad: rejected. muted: ruled out. */
export type Tone = 'active' | 'good' | 'bad' | 'muted'

export type Panel =
  | {
      kind: 'array'
      label: string
      values: (string | number)[]
      tones?: Record<number, Tone>
      pointers?: { name: string; index: number }[]
      /** Inclusive index range drawn as a bracket around the cells. */
      window?: { start: number; end: number }
    }
  | { kind: 'map'; label: string; entries: { key: string; value: string; tone?: Tone }[] }
  /** Last item is the top of the stack. */
  | { kind: 'stack'; label: string; items: string[]; topTone?: Tone }
  /** First item is the front of the queue. */
  | { kind: 'queue'; label: string; items: string[]; frontTone?: Tone }
  | {
      kind: 'linked-list'
      label: string
      /** Drawn left to right in this order. next is a node id, or null. */
      nodes: { id: string; value: string; next: string | null; tone?: Tone }[]
      pointers?: { name: string; nodeId: string | null }[]
    }
  | {
      kind: 'tree'
      label: string
      rootId: string | null
      nodes: { id: string; value: string; left: string | null; right: string | null; tone?: Tone }[]
    }
  | { kind: 'vars'; label: string; vars: { name: string; value: string }[] }

/** One step of an animation. */
export interface Frame {
  /** One or two friendly sentences saying what happens and why. */
  caption: string
  /** 1-based lines of Visual.code being executed. */
  lines: number[]
  panels: Panel[]
}

export interface Visual {
  title: string
  /** Python shown beside the animation. */
  code: string
  frames: Frame[]
}

/** Text fields marked "rich" support only **bold** and `code`. */
export type Block =
  | { kind: 'text'; text: string } // rich
  | { kind: 'tip'; title: string; text: string } // rich
  | { kind: 'code'; code: string; caption?: string }
  | { kind: 'visual'; visual: Visual }
  | {
      kind: 'quiz'
      question: string // rich
      options: { text: string; correct: boolean; why: string }[] // exactly one correct
    }

export interface Exercise {
  title: string
  /** Original wording, rich. Never copy LeetCode's text. */
  prompt: string
  difficulty: 'warm-up' | 'easy' | 'medium'
  leetcodeUrl?: string
  /** Name of the top-level Python function the tests call. */
  functionName: string
  starterCode: string
  /** Revealed one at a time, from nudge to near-answer. */
  hints: string[]
  /** The logic in plain words, worked through on one example. */
  breakdown: {
    /** The whole trick in a sentence or two. */
    idea: string
    example: string
    /** `see` is what the step does to the example. `lines` are 1-based lines of `solution`. */
    steps: { say: string; see: string; lines: number[]; panels?: Panel[] }[]
  }
  solution: string
  solutionNotes: string // rich
  complexity: { time: string; space: string; why: string }
  tests: { args: Json[]; expected: Json }[]
}

/** One tap screen. `answer` is the index of the right box, option or code line. */
export type TapStep = {
  /** One short instruction. */
  ask: string
  answer: number
  yes: string
  /** Nudge after a wrong tap. */
  no: string
  /** Shown for "I'm lost". */
  help: string
} & (
  | { kind: 'boxes'; values: number[]; numbered?: boolean }
  /** Boxes start closed and open left to right. */
  | { kind: 'search'; values: number[] }
  | { kind: 'choice'; options: string[]; values?: number[]; mark?: number }
  | { kind: 'line' }
)

export interface TapPart {
  title: string
  /** Code shown by `line` steps. */
  code: string
  steps: TapStep[]
}

export interface Lesson {
  /** kebab-case, stable: used in URLs and saved progress. */
  id: string
  title: string
  tagline: string
  minutes: number
  /** An everyday comparison introducing the idea. Rich. */
  analogy: string
  /** How to recognise a problem that wants this pattern. */
  clues: string[]
  /** A tap-through version, one part per exercise. Shown first when present. */
  taps?: TapPart[]
  blocks: Block[]
  exercises: Exercise[]
}

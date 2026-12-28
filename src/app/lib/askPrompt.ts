import type { Exercise, Lesson } from '../../types'
import type { RunResult } from '../runner/types'

export const ASK_PATH = '/api/ask'

/** One line of the helper's reply. */
export type AskEvent = { text: string } | { error: string } | { done: true }

export interface ChatMessage {
  from: 'you' | 'claude'
  text: string
}

export const TUTOR_INSTRUCTIONS = `You are a friendly tutor inside LeetCode Teacher, an app for complete beginners learning LeetCode patterns in Python.
You are given the lesson, the problem, the learner's code and their last test run.
- Answer the question they asked, in plain English and in a few short sentences. Explain any new term.
- When they are stuck on a problem, give one hint that moves them a step forward and point at the exact line. Do not write the full solution unless they clearly ask for the answer.
- Start by saying what is right in their code when something is.
- Format with short paragraphs, "- " lists, **bold**, \`code\` and fenced python blocks only. No headings, tables or links.`

export interface AskContext {
  lesson: Lesson
  /** The problem in the editor. */
  exercise?: Exercise
  /** Whether the learner has the lesson text open rather than a problem. */
  readingLesson: boolean
  code: string
  run?: { result: RunResult; code: string }
}

function describeRun(result: RunResult): string {
  switch (result.kind) {
    case 'completed': {
      const failed = result.results.find((r) => !r.passed)
      const summary = `${result.passedCount} of ${result.totalCount} tests passed.`
      if (!failed) return summary
      const outcome = failed.error
        ? `raised ${failed.error.original}${failed.error.line ? ` on line ${failed.error.line}` : ''}`
        : `returned ${failed.actualDisplay}`
      return `${summary} First failure: arguments ${JSON.stringify(failed.args)} should give ${JSON.stringify(failed.expected)}, but the code ${outcome}.`
    }
    case 'compile-error':
      return `The code could not run: ${result.error.original}${result.error.line ? ` on line ${result.error.line}` : ''}.`
    case 'timeout':
      return 'The code ran for more than 10 seconds and was stopped.'
    case 'offline':
      return 'Python did not load, so the code has not run.'
    case 'cancelled':
      return 'The learner stopped the run.'
  }
}

function describeWork({ lesson, exercise, readingLesson, code, run }: AskContext): string {
  const parts = [
    `Lesson: ${lesson.title}. ${lesson.tagline}`,
    `The learner has the ${readingLesson ? 'lesson text' : 'problem'} open.`,
  ]
  if (exercise) {
    parts.push(
      `Problem in the editor: ${exercise.title}\n${exercise.prompt}`,
      `Learner's code:\n\`\`\`python\n${code.slice(0, 6000)}\n\`\`\``,
      run
        ? `Last run${run.code === code ? '' : ' (the code has been edited since)'}: ${describeRun(run.result)}`
        : 'They have not run this code yet.',
    )
  }
  return parts.join('\n\n')
}

function describeLesson(lesson: Lesson): string {
  return lesson.blocks
    .map((block) => {
      switch (block.kind) {
        case 'text':
          return block.text
        case 'tip':
          return `${block.title}: ${block.text}`
        case 'code':
          return `\`\`\`python\n${block.code}\n\`\`\``
        case 'visual':
          return `Diagram "${block.visual.title}" steps through:\n\`\`\`python\n${block.visual.code}\n\`\`\``
        case 'quiz':
          return `Quick check: ${block.question} Options: ${block.options.map((o) => o.text).join(' | ')}`
      }
    })
    .join('\n\n')
}

/** The full request for one reply. `messages` ends with the learner's newest question. */
export function buildPrompt(context: AskContext, messages: readonly ChatMessage[]): string {
  const talk = messages
    .slice(-12)
    .map((m) => `${m.from === 'you' ? 'Learner' : 'Tutor'}: ${m.text}`)
    .join('\n\n')
  return `<lesson>\n${describeLesson(context.lesson)}\n</lesson>\n\n<work>\n${describeWork(context)}\n</work>\n\n<conversation>\n${talk}\n</conversation>\n\nReply to the learner's last message.`
}

/** Opens Claude's website with the question filled in, for when the local helper is not there. */
export function claudeLink(context: AskContext, question: string): string {
  const text = `${question}\n\n${describeWork({ ...context, code: context.code.slice(0, 2500) })}\n\nI'm a complete beginner. Explain in plain English, and give me a hint before the full answer.`
  return `https://claude.ai/new?q=${encodeURIComponent(text)}`
}

export type ReplyPart = { kind: 'text' | 'code'; text: string }

/** RichText cannot show bold around code, and Claude writes it often. */
function tidyProse(text: string): string {
  return text.trim().replace(/\*\*(`[^`\n]+`)\*\*/g, '$1')
}

/** Splits a reply into prose and fenced code. An unfinished block still shows as code. */
export function splitReply(reply: string): ReplyPart[] {
  return reply
    .split(/^[ \t]*```[^\n]*(?:\n|$)/m)
    .map((text, i): ReplyPart => ({ kind: i % 2 ? 'code' : 'text', text: i % 2 ? text.trimEnd() : tidyProse(text) }))
    .filter((part) => part.text !== '')
}

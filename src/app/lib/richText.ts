export type RichSegment =
  | { kind: 'text'; text: string }
  | { kind: 'bold'; text: string }
  | { kind: 'code'; text: string }

/**
 * Parses rich text supporting ONLY **bold** and `code`.
 * Backticks take precedence so Python operators like `2 ** 3` stay inside code.
 * Unclosed delimiters or empty markers (`**` / ``) are preserved as literal text.
 */
export function parseRichText(input: string): RichSegment[] {
  const segments: RichSegment[] = []
  let buffer = ''
  let i = 0

  const flushBuffer = () => {
    if (buffer.length > 0) {
      const prev = segments[segments.length - 1]
      if (prev && prev.kind === 'text') {
        prev.text += buffer
      } else {
        segments.push({ kind: 'text', text: buffer })
      }
      buffer = ''
    }
  }

  while (i < input.length) {
    const ch = input[i]

    // Inline code: `...` (cannot span newlines)
    if (ch === '`') {
      const closeIdx = input.indexOf('`', i + 1)
      if (closeIdx > i + 1) {
        const inner = input.slice(i + 1, closeIdx)
        if (!inner.includes('\n')) {
          flushBuffer()
          segments.push({ kind: 'code', text: inner })
          i = closeIdx + 1
          continue
        }
      }
      buffer += ch
      i += 1
      continue
    }

    // Bold: **...** (cannot span blank lines; non-empty)
    if (ch === '*' && input[i + 1] === '*') {
      const closeIdx = input.indexOf('**', i + 2)
      if (closeIdx > i + 2) {
        const inner = input.slice(i + 2, closeIdx)
        if (!inner.includes('\n\n') && !inner.includes('`')) {
          flushBuffer()
          segments.push({ kind: 'bold', text: inner })
          i = closeIdx + 2
          continue
        }
      }
      buffer += '*'
      i += 1
      continue
    }

    buffer += ch
    i += 1
  }

  flushBuffer()
  return segments
}

/** Splits text on blank lines into non-empty paragraphs. */
export function splitParagraphs(input: string): string[] {
  return input
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
}

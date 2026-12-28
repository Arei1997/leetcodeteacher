/** Splits text into sentences, so each can sit on its own line. Never splits inside `code` or **bold**. */
export function splitSentences(text: string): string[] {
  const out: string[] = []
  let start = 0
  let inCode = false
  let inBold = false
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === '`') inCode = !inCode
    else if (!inCode && text.startsWith('**', i)) {
      inBold = !inBold
      i += 1
    }
    if (inCode || inBold) continue
    const end = /^[.?!][”"')]?\s+(?=[A-Z`“*])/.exec(text.slice(i))
    if (end) {
      out.push(text.slice(start, i + end[0].length).trim())
      start = i + end[0].length
      i = start - 1
    }
  }
  const rest = text.slice(start).trim()
  if (rest) out.push(rest)
  return out
}

import { pythonLanguage } from '@codemirror/lang-python'
import { classHighlighter, highlightCode } from '@lezer/highlight'

export interface CodeToken {
  text: string
  className: string
}

/** Splits Python source into lines of tokens carrying the same classes the editor uses. */
export function highlightPython(source: string): CodeToken[][] {
  const code = source.replace(/\r\n/g, '\n')
  const lines: CodeToken[][] = [[]]
  highlightCode(
    code,
    pythonLanguage.parser.parse(code),
    classHighlighter,
    (text, className) => lines[lines.length - 1]!.push({ text, className }),
    () => lines.push([]),
  )
  return lines
}

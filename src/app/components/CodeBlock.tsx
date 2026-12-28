import { useMemo } from 'react'
import { highlightPython } from '../lib/highlight'
import { CodeTokens } from './CodeTokens'

interface CodeBlockProps {
  code: string
  caption?: string
}

export function CodeBlock({ code, caption }: CodeBlockProps) {
  const lines = useMemo(() => highlightPython(code), [code])

  return (
    <figure className="code-block">
      <div className="code-block-scroll">
        <pre className="code-block-pre">
          <code>
            {lines.map((tokens, idx) => (
              <span key={idx} className="code-line">
                <span className="code-line-num" aria-hidden="true">
                  {idx + 1}
                </span>
                <span className="code-line-text">
                  <CodeTokens tokens={tokens} />
                </span>
              </span>
            ))}
          </code>
        </pre>
      </div>
      {caption && <figcaption className="code-block-caption">{caption}</figcaption>}
    </figure>
  )
}

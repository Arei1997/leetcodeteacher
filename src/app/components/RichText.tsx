import { Fragment } from 'react'
import { parseRichText, splitParagraphs } from '../lib/richText'

interface RichTextProps {
  text: string
  /** When true, splits on blank lines into <p> elements. */
  paragraphs?: boolean
  className?: string
}

function renderInline(text: string) {
  const segments = parseRichText(text)
  return segments.map((seg, idx) => {
    if (seg.kind === 'bold') {
      return <strong key={idx}>{seg.text}</strong>
    }
    if (seg.kind === 'code') {
      return (
        <code key={idx} className="inline-code">
          {seg.text}
        </code>
      )
    }
    return <Fragment key={idx}>{seg.text}</Fragment>
  })
}

export function RichText({ text, paragraphs = false, className }: RichTextProps) {
  if (!paragraphs) {
    return <span className={className}>{renderInline(text)}</span>
  }

  const parts = splitParagraphs(text)
  if (parts.length === 0) return null

  return (
    <div className={className ? `rich-paragraphs ${className}` : 'rich-paragraphs'}>
      {parts.map((para, idx) => (
        <p key={idx}>{renderInline(para)}</p>
      ))}
    </div>
  )
}

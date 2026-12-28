import { useEffect, useId, useMemo, useState, type KeyboardEvent } from 'react'
import type { Frame, Panel, Tone, Visual } from '../../types'
import { computeVisualMetrics, panelMetricKey } from '../lib/visualMetrics'
import { useCodeVisible } from '../lib/codeVisibility'
import { highlightPython } from '../lib/highlight'
import { CodeTokens } from './CodeTokens'
import { RichText } from './RichText'
import { TONE_INFO } from './ToneBadge'
import { PanelView } from './panels/PanelView'

interface VisualPlayerProps {
  visual: Visual
}

/** Long enough to read a caption while it plays. */
const STEP_MS = 3500

function collectUsedTones(frames: readonly Frame[]): Tone[] {
  const found = new Set<Tone>()
  for (const frame of frames) {
    for (const panel of frame.panels) {
      if (panel.kind === 'array' && panel.tones) {
        for (const t of Object.values(panel.tones)) found.add(t)
      } else if (panel.kind === 'map') {
        for (const e of panel.entries) if (e.tone) found.add(e.tone)
      } else if (panel.kind === 'stack' && panel.topTone) {
        found.add(panel.topTone)
      } else if (panel.kind === 'queue' && panel.frontTone) {
        found.add(panel.frontTone)
      } else if (panel.kind === 'linked-list') {
        for (const n of panel.nodes) if (n.tone) found.add(n.tone)
      } else if (panel.kind === 'tree') {
        for (const n of panel.nodes) if (n.tone) found.add(n.tone)
      }
    }
  }
  const order: Tone[] = ['active', 'good', 'bad', 'muted']
  return order.filter((t) => found.has(t))
}

export function VisualPlayer({ visual }: VisualPlayerProps) {
  const scrubberId = useId()
  const codeId = useId()
  const [codeVisible, setCodeVisible] = useCodeVisible()
  const frames = visual.frames
  const total = frames.length

  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)

  // Reset if the visual itself changes (e.g. navigating between lessons)
  useEffect(() => {
    setStep(0)
    setPlaying(false)
  }, [visual])

  const safeStep = total > 0 ? Math.min(step, total - 1) : 0
  const frame = frames[safeStep]
  const prevFrame = safeStep > 0 ? frames[safeStep - 1] : undefined

  const metrics = useMemo(() => computeVisualMetrics(frames), [frames])
  const usedTones = useMemo(() => collectUsedTones(frames), [frames])
  const codeLines = useMemo(() => highlightPython(visual.code), [visual.code])

  // Every step, laid out invisibly behind the current one, so the tallest step sets the
  // height at any screen width and the controls never move.
  const captionSizers = useMemo(
    () =>
      frames.map((f, i) => (
        <div key={i} className="visual-caption-text visual-sizer" aria-hidden="true">
          <RichText text={f.caption} />
        </div>
      )),
    [frames],
  )
  const panelSizers = useMemo(
    () =>
      frames.map((f, i) => (
        <div key={i} className="visual-panel-stack visual-sizer" aria-hidden="true">
          {f.panels.map((panel, idx) => (
            <PanelView key={idx} panel={panel} metrics={metrics} />
          ))}
        </div>
      )),
    [frames, metrics],
  )

  // Playback timer
  useEffect(() => {
    if (!playing || total <= 1) return
    const id = window.setTimeout(() => {
      setStep((curr) => {
        if (curr >= total - 1) {
          setPlaying(false)
          return curr
        }
        const next = curr + 1
        if (next >= total - 1) {
          setPlaying(false)
        }
        return next
      })
    }, STEP_MS)
    return () => window.clearTimeout(id)
  }, [playing, safeStep, total])

  const goPrev = () => {
    setPlaying(false)
    setStep((s) => Math.max(0, s - 1))
  }

  const goNext = () => {
    setPlaying(false)
    setStep((s) => Math.min(total - 1, s + 1))
  }

  const restart = () => {
    setPlaying(false)
    setStep(0)
  }

  const togglePlay = () => {
    if (total <= 1) return
    if (playing) {
      setPlaying(false)
    } else {
      if (safeStep >= total - 1) {
        setStep(0)
      }
      setPlaying(true)
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const target = e.target as HTMLElement | null
    const tag = target?.tagName
    // Arrow keys scroll a wide diagram or code pane that has focus.
    if (target?.closest('.panel-scroll, .visual-code-scroll')) return
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') {
      return
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      goPrev()
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      goNext()
    } else if (e.key === 'Home') {
      e.preventDefault()
      restart()
    } else if (e.key === 'End' && total > 0) {
      e.preventDefault()
      setPlaying(false)
      setStep(total - 1)
    } else if (e.key === ' ' && tag !== 'BUTTON') {
      e.preventDefault()
      togglePlay()
    }
  }

  if (!frame) {
    return (
      <section className="visual-player" aria-label={visual.title}>
        <div className="visual-header">
          <h3 className="visual-title">{visual.title}</h3>
        </div>
        <p className="visual-empty">No animation steps available for this walkthrough.</p>
      </section>
    )
  }

  const activeLineSet = new Set(frame.lines)
  const prevPanelMap = new Map<string, Panel>()
  if (prevFrame) {
    for (const p of prevFrame.panels) {
      prevPanelMap.set(panelMetricKey(p), p)
    }
  }

  return (
    <section
      className="visual-player"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label={`Interactive walkthrough: ${visual.title}`}
    >
      <div className="visual-header">
        <div className="visual-title-group">
          <h3 className="visual-title">{visual.title}</h3>
        </div>
        <div className="visual-header-end">
          <button
            type="button"
            className="quiet-btn"
            aria-expanded={codeVisible}
            aria-controls={codeId}
            onClick={() => setCodeVisible(!codeVisible)}
          >
            {codeVisible ? 'Hide code' : 'Show code'}
          </button>
          <span className="visual-step-counter" aria-live="off">
            Step {safeStep + 1} of {total}
          </span>
        </div>
      </div>

      {/* Caption synced with current frame */}
      <div className="visual-caption">
        <div className="visual-layers">
          {captionSizers}
          <div className="visual-caption-text" aria-live="polite">
            <RichText text={frame.caption} />
          </div>
        </div>
      </div>

      {/* Main workspace: diagram panels + synced Python code */}
      <div className={`visual-body${codeVisible ? '' : ' visual-body--diagram-only'}`}>
        <div className="visual-panels">
          <div className="visual-layers">
            {panelSizers}
            <div className="visual-panel-stack">
              {frame.panels.map((panel, idx) => {
                const key = panelMetricKey(panel)
                return (
                  <PanelView
                    key={`${key}-${idx}`}
                    panel={panel}
                    metrics={metrics}
                    prevPanel={prevPanelMap.get(key)}
                  />
                )
              })}
            </div>
          </div>

          {usedTones.length > 0 && (
            <div className="tone-legend" aria-label="Diagram state legend">
              {usedTones.map((tone) => (
                <span key={tone} className={`tone-legend-item tone-legend-item--${tone}`}>
                  <span className="tone-legend-symbol" aria-hidden="true">
                    {TONE_INFO[tone].symbol}
                  </span>
                  {TONE_INFO[tone].label}
                </span>
              ))}
            </div>
          )}
        </div>

        <div
          id={codeId}
          className="visual-code-pane"
          aria-label="Python code for this walkthrough"
          hidden={!codeVisible}
        >
          <div className="visual-code-header">
            <span>Python</span>
            {frame.lines.length > 0 && (
              <span className="visual-code-lines-meta">
                {frame.lines.length === 1
                  ? `Line ${frame.lines[0]}`
                  : `Lines ${frame.lines.join(', ')}`}
              </span>
            )}
          </div>
          <div className="visual-code-scroll">
            <pre className="visual-code-pre">
              <code>
                {codeLines.map((tokens, idx) => {
                  const lineNo = idx + 1
                  const isActive = activeLineSet.has(lineNo)
                  return (
                    <span
                      key={lineNo}
                      className={`code-line${isActive ? ' code-line--active' : ''}`}
                    >
                      <span className="code-line-marker" aria-hidden="true">
                        {isActive ? '▸' : ''}
                      </span>
                      <span className="code-line-num" aria-hidden="true">
                        {lineNo}
                      </span>
                      <span className="code-line-text">
                        <CodeTokens tokens={tokens} />
                      </span>
                      {isActive && <span className="sr-only"> (current line)</span>}
                    </span>
                  )
                })}
              </code>
            </pre>
          </div>
        </div>
      </div>

      {/* Transport controls + scrubber */}
      <div className="visual-controls">
        <div className="visual-buttons">
          <button type="button" className="btn btn--primary" onClick={goNext} disabled={safeStep >= total - 1} title="Next step (→)">
            Next step
          </button>
          <button type="button" className="btn btn--secondary" onClick={goPrev} disabled={safeStep === 0} title="Previous step (←)">
            Back a step
          </button>
          <button type="button" className="quiet-btn" onClick={togglePlay} disabled={total <= 1} title={playing ? 'Pause (Space)' : 'Play (Space)'}>
            {playing ? 'Pause' : safeStep >= total - 1 ? 'Play again' : 'Play it for me'}
          </button>
        </div>

        <div className="visual-scrubber-wrap">
          <label className="sr-only" htmlFor={scrubberId}>
            Walkthrough step
          </label>
          <input
            id={scrubberId}
            type="range"
            className="visual-scrubber"
            min={0}
            max={Math.max(0, total - 1)}
            value={safeStep}
            onChange={(e) => {
              setPlaying(false)
              setStep(Number(e.target.value))
            }}
            aria-valuetext={`Step ${safeStep + 1} of ${total}`}
          />
        </div>

      </div>

    </section>
  )
}

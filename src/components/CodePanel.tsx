import { useEffect, useRef } from 'react'

interface CodePanelProps {
  code: string[]
  /** 0-based line to highlight, or -1 for none. */
  activeLine: number
  syntax?: boolean
  /**
   * Names the panel as a focusable scroll region and keeps the active line in
   * view, for code that is longer than the panel.
   */
  label?: string
}

/** Shows the algorithm source with the currently executing line highlighted. */
export function CodePanel({ code, activeLine, syntax = false, label }: CodePanelProps) {
  const panel = useRef<HTMLPreElement>(null)

  useEffect(() => {
    const element = panel.current
    const line = element?.querySelector('[aria-current="step"]')
    if (!label || !element || !line) return
    // Scroll only this panel. scrollIntoView would move the page as well.
    const top = line.getBoundingClientRect().top - element.getBoundingClientRect().top
    if (top < 32 || top > element.clientHeight - 56) {
      element.scrollTop += top - element.clientHeight / 2
    }
  }, [activeLine, label])

  return (
    <pre
      ref={panel}
      {...(label ? { role: 'region', 'aria-label': label, tabIndex: 0, 'data-scroll-region': true } : {})}
      className="h-full overflow-auto rounded-xl border border-border bg-surface p-4 font-mono text-[13px] leading-relaxed"
    >
      <code>
        {code.map((line, i) => (
          <div
            key={i}
            aria-current={i === activeLine ? 'step' : undefined}
            className={`-mx-2 flex gap-3 rounded px-2 ${
              i === activeLine ? 'bg-accent/20' : ''
            }${label ? ' w-max min-w-[calc(100%+1rem)]' : ''}`}
          >
            <span className="w-5 shrink-0 select-none text-right text-text-muted">
              {i + 1}
            </span>
            <span
              className={`${i === activeLine ? 'text-text' : 'text-text-muted'}${syntax ? ' min-w-0 whitespace-pre-wrap break-words' : ''}`}
            >
              {syntax ? highlight(line) : line || ' '}
            </span>
          </div>
        ))}
      </code>
    </pre>
  )
}

function highlight(line: string) {
  const keywords = /\b(while|for|if|else|return|continue|in|not|exists)\b/
  const values = /\b(\d+|start|goal|noPath)\b/
  return line.split(/(\b(?:while|for|if|else|return|continue|in|not|exists|\d+|start|goal|noPath)\b)/)
    .map((token, index) => {
      const color = keywords.test(token) ? 'text-accent-soft' : values.test(token) ? 'text-pivot' : null
      return color ? <span key={index} className={color}>{token}</span> : token
    })
}

interface CodePanelProps {
  code: string[]
  /** 0-based line to highlight, or -1 for none. */
  activeLine: number
  syntax?: boolean
}

/** Shows the algorithm source with the currently executing line highlighted. */
export function CodePanel({ code, activeLine, syntax = false }: CodePanelProps) {
  return (
    <pre className="h-full overflow-auto rounded-xl border border-border bg-surface p-4 font-mono text-[13px] leading-relaxed">
      <code>
        {code.map((line, i) => (
          <div
            key={i}
            aria-current={i === activeLine ? 'step' : undefined}
            className={`-mx-2 flex gap-3 rounded px-2 ${
              i === activeLine ? 'bg-accent/20' : ''
            }`}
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

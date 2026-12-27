interface CodePanelProps {
  code: string[]
  /** 0-based line to highlight, or -1 for none. */
  activeLine: number
}

/** Shows the algorithm source with the currently executing line highlighted. */
export function CodePanel({ code, activeLine }: CodePanelProps) {
  return (
    <pre className="h-full overflow-auto rounded-xl border border-border bg-surface p-4 font-mono text-[13px] leading-relaxed">
      <code>
        {code.map((line, i) => (
          <div
            key={i}
            className={`-mx-2 flex gap-3 rounded px-2 ${
              i === activeLine ? 'bg-accent/20' : ''
            }`}
          >
            <span className="w-5 shrink-0 select-none text-right text-text-muted">
              {i + 1}
            </span>
            <span
              className={
                i === activeLine ? 'text-text' : 'text-text-muted'
              }
            >
              {line || ' '}
            </span>
          </div>
        ))}
      </code>
    </pre>
  )
}

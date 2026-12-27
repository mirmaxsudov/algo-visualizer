import type { QuickSortStep } from './types'

interface QuickSortStackProps {
  step: QuickSortStep
}

/**
 * Visualizes the recursion as a call stack: one row per active
 * `quickSort(lo, hi)` frame, indented by depth. The deepest (last) frame is the
 * one currently being partitioned. Makes the divide-and-conquer split explicit
 * alongside the canvas.
 */
export function QuickSortStack({ step }: QuickSortStackProps) {
  const frames = step.callStack

  return (
    <div className="flex h-full flex-col rounded-xl border border-border bg-surface p-3 sm:p-4">
      <div className="mb-2 text-xs font-semibold tracking-wide text-text-muted uppercase">
        Call stack
      </div>
      {frames.length === 0 ? (
        <p className="text-sm text-text-muted">No active recursive calls.</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {frames.map((f, idx) => {
            const active = idx === frames.length - 1
            const count = f.hi - f.lo + 1
            return (
              <li
                key={`${f.lo}-${f.hi}-${f.depth}`}
                style={{ marginLeft: `${f.depth * 14}px` }}
                className={`flex items-center justify-between rounded-lg border px-3 py-1.5 font-mono text-xs ${
                  active
                    ? 'border-accent bg-accent/15 text-text'
                    : 'border-border text-text-muted'
                }`}
              >
                <span>
                  quickSort(
                  <span className="text-accent-soft">
                    {f.lo}, {f.hi}
                  </span>
                  )
                </span>
                <span className="tabular-nums">
                  {count} {count === 1 ? 'el' : 'els'}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

/**
 * A single value cell, reused by the recursion tree, the bar chart overlays,
 * and the merge buffer. `role` maps to a design-token colour so the whole
 * merge view shares one visual language.
 */
export type CellRole =
  | 'default' // untouched value
  | 'left' // belongs to the left sorted run feeding a merge
  | 'right' // belongs to the right sorted run
  | 'compare' // the element currently under comparison
  | 'write' // the slot being written this step
  | 'placed' // already merged into its sorted position
  | 'empty' // an as-yet-unfilled output slot

const ROLE_BG: Record<CellRole, string> = {
  default: 'var(--color-bar)',
  left: 'var(--color-pivot)',
  right: 'var(--color-accent)',
  compare: 'var(--color-compare)',
  write: 'var(--color-swap)',
  placed: 'var(--color-sorted)',
  empty: 'transparent',
}

interface CellProps {
  value: number | null
  role?: CellRole
  /** Size in px (square-ish); defaults to a comfortable medium cell. */
  size?: number
}

export function Cell({value, role = 'default', size = 28}: CellProps) {
  const empty = role === 'empty' || value === null
  const dark = role === 'compare' // amber needs dark text for contrast
  return (
    <div
      className="flex items-center justify-center rounded-md border text-center font-mono text-xs font-semibold tabular-nums transition-colors duration-200"
      style={{
        width: size,
        height: size,
        minWidth: size,
        backgroundColor: empty ? 'transparent' : ROLE_BG[role],
        borderColor: empty ? 'var(--color-border)' : 'transparent',
        borderStyle: empty ? 'dashed' : 'solid',
        color: empty ? 'var(--color-text-muted)' : dark ? '#1b1205' : '#fff',
      }}
    >
      {value ?? ''}
    </div>
  )
}

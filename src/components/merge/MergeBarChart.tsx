import type {CellRole} from './Cell'
import type {MergeStep} from '../../algorithms/sorting/mergeSortViz'

const ROLE_COLOR: Record<CellRole, string> = {
  default: 'var(--color-bar)',
  left: 'var(--color-pivot)',
  right: 'var(--color-accent)',
  compare: 'var(--color-compare)',
  write: 'var(--color-swap)',
  placed: 'var(--color-sorted)',
  empty: 'var(--color-bar)',
}

/** Classify a bar by its role in the current step. */
function roleFor(index: number, step: MergeStep): CellRole {
  if (step.phase === 'done') return 'placed'
  if (step.phase === 'intro') return 'default'

  const inRange = index >= step.lo && index < step.hi
  if (!inRange) return 'default'

  // Split: just show the two halves that are about to be sorted separately.
  if (step.phase === 'split') {
    return index < step.mid ? 'left' : 'right'
  }

  // Merge phases: [lo, k) is already merged; k is the write head; the rest of
  // the active range is the still-unmerged left/right tail.
  const head = step.k >= 0 ? step.k : step.hi
  if (index < head) return 'placed'
  if (index === step.k) return 'write'
  return index < step.mid ? 'left' : 'right'
}

/** Bar chart of the whole array, coloured by each bar's role this step. */
export function MergeBarChart({
  step,
  maxValue,
}: {
  step: MergeStep
  maxValue: number
}) {
  const n = step.array.length
  const showValues = n <= 32

  return (
    <div className="flex h-full w-full items-end justify-center gap-0.5 px-2">
      {step.array.map((value, index) => {
        const role = roleFor(index, step)
        const isWriteHead = index === step.k && step.k >= 0
        return (
          <div key={index} className="flex h-full flex-1 flex-col justify-end">
            {showValues && (
              <span className="mb-1 text-center text-[10px] leading-none text-text-muted tabular-nums">
                {value}
              </span>
            )}
            <div
              className="rounded-t-sm transition-[height,background-color] duration-200 ease-out"
              style={{
                height: `${(value / maxValue) * 100}%`,
                backgroundColor: ROLE_COLOR[role],
              }}
              title={String(value)}
            />
            <span
              className="mt-1 h-3.5 text-center text-[10px] font-semibold leading-none text-accent-soft"
              aria-hidden={!isWriteHead}
            >
              {isWriteHead ? 'k' : ''}
            </span>
          </div>
        )
      })}
    </div>
  )
}

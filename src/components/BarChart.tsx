import type { SortStep } from '../algorithms/sorting/types'

interface BarChartProps {
  step: SortStep
  /** Largest value in the dataset, used to scale bar heights. */
  maxValue: number
}

function barColor(index: number, step: SortStep): string {
  if (step.sorted.includes(index)) return 'var(--color-sorted)'
  switch (step.highlights[index]) {
    case 'swap':
      return 'var(--color-swap)'
    case 'compare':
      return 'var(--color-compare)'
    case 'pivot':
      return 'var(--color-pivot)'
    default:
      return 'var(--color-bar)'
  }
}

/** Renders the array as a row of height-scaled bars with value + pointer labels. */
export function BarChart({ step, maxValue }: BarChartProps) {
  const n = step.array.length
  // Keep the chart legible: hide per-bar numbers once bars get too thin.
  const showValues = n <= 32
  const pointers = step.pointers ?? {}

  return (
    <div className="flex h-full w-full items-end justify-center gap-0.5 px-2">
      {step.array.map((value, index) => {
        const pointer = pointers[index]
        return (
          <div
            // Index is a stable identity here: the array never reorders, values
            // swap in place, so keying by position is correct and smooth.
            key={index}
            className="flex h-full flex-1 flex-col justify-end"
          >
            {showValues && (
              <span className="mb-1 text-center text-[10px] leading-none text-text-muted tabular-nums">
                {value}
              </span>
            )}
            <div
              className="rounded-t-sm transition-[height,background-color] duration-200 ease-out"
              style={{
                height: `${(value / maxValue) * 100}%`,
                backgroundColor: barColor(index, step),
              }}
              title={String(value)}
            />
            {/* Pointer rail: fixed height so bars don't jump when labels appear. */}
            <span
              className="mt-1 h-3.5 text-center text-[10px] font-semibold leading-none text-accent-soft"
              aria-hidden={!pointer}
            >
              {pointer ?? ''}
            </span>
          </div>
        )
      })}
    </div>
  )
}

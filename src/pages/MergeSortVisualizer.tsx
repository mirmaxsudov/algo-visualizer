import {useMemo, useState} from 'react'
import {randomArray} from '../algorithms/sorting'
import {
  generateMergeSortViz,
  mergeSortCode,
  mergeSortMeta,
} from '../algorithms/sorting/mergeSortViz'
import {AlgorithmSwitcher} from '../components/AlgorithmSwitcher'
import {CodePanel} from '../components/CodePanel'
import {Controls} from '../components/Controls'
import {CustomArrayInput} from '../components/CustomArrayInput'
import {MergeBarChart} from '../components/merge/MergeBarChart'
import {MergeBuffer} from '../components/merge/MergeBuffer'
import {MergeTree} from '../components/merge/MergeTree'
import {usePlayer} from '../engine/usePlayer'
import {usePlayerHotkeys} from '../engine/usePlayerHotkeys'

const LEGEND: {label: string; color: string}[] = [
  {label: 'Unsorted', color: 'var(--color-bar)'},
  {label: 'Left run', color: 'var(--color-pivot)'},
  {label: 'Right run', color: 'var(--color-accent)'},
  {label: 'Comparing', color: 'var(--color-compare)'},
  {label: 'Writing (k)', color: 'var(--color-swap)'},
  {label: 'Sorted', color: 'var(--color-sorted)'},
]

// Smaller default + ceiling than the generic visualizer: the recursion tree
// gets hard to read much beyond this.
const MIN_SIZE = 4
const MAX_SIZE = 24
const MIN_VALUE = 1
const MAX_VALUE = 100

/** Dedicated Merge Sort view: recursion tree + bar chart + merge buffer. */
export function MergeSortVisualizer() {
  const [size, setSize] = useState(12)
  const [input, setInput] = useState(() => randomArray(size))

  const {tree, steps} = useMemo(() => generateMergeSortViz(input), [input])
  const player = usePlayer(steps)

  // Space = play/pause, arrows = step, R = reset.
  usePlayerHotkeys(player)

  const current = player.current
  const maxValue = Math.max(...input)

  const regenerate = (nextSize: number) => {
    setSize(nextSize)
    setInput(randomArray(nextSize))
  }

  const applyCustom = (values: number[]) => {
    setSize(values.length)
    setInput(values)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <AlgorithmSwitcher activeSlug={mergeSortMeta.slug} />

      {/* Title + complexity */}
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold sm:text-2xl">
            {mergeSortMeta.name}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-text-muted">
            {mergeSortMeta.description}
          </p>
        </div>
        <div className="flex gap-2 text-xs">
          <span className="rounded-md border border-border bg-surface px-2.5 py-1">
            Time{' '}
            <span className="font-mono text-accent-soft">
              {mergeSortMeta.timeComplexity}
            </span>
          </span>
          <span className="rounded-md border border-border bg-surface px-2.5 py-1">
            Space{' '}
            <span className="font-mono text-accent-soft">
              {mergeSortMeta.spaceComplexity}
            </span>
          </span>
        </div>
      </div>

      {/* Live metrics */}
      <div className="mb-4 grid grid-cols-3 gap-3">
        <Stat label="Comparisons" value={current?.comparisons ?? 0} />
        <Stat label="Array writes" value={current?.writes ?? 0} />
        <Stat label="Elements" value={input.length} />
      </div>

      {/* Recursion tree: the split/merge structure. */}
      <div className="mb-4 flex h-64 flex-col rounded-xl border border-border bg-surface p-3 sm:h-72 sm:p-4">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-muted">
          Recursion tree — divide down, merge up
        </div>
        <div className="min-h-0 flex-1">
          {current && (
            <MergeTree tree={tree} step={current} index={player.index} />
          )}
        </div>
      </div>

      {/* Bar chart + code */}
      <div className="grid gap-4 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_440px]">
        <div className="flex h-[260px] flex-col rounded-xl border border-border bg-surface p-3 sm:h-[300px] sm:p-4">
          <div className="min-h-0 flex-1">
            {current && <MergeBarChart step={current} maxValue={maxValue} />}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 border-t border-border pt-3 text-xs text-text-muted">
            {LEGEND.map((l) => (
              <span key={l.label} className="flex items-center gap-1.5">
                <span
                  className="inline-block h-3 w-3 rounded-sm"
                  style={{backgroundColor: l.color}}
                />
                {l.label}
              </span>
            ))}
          </div>
        </div>
        <div className="h-75 lg:h-auto">
          <CodePanel code={mergeSortCode} activeLine={current?.codeLine ?? -1} />
        </div>
      </div>

      {/* Merge buffer: why each element is picked. */}
      <div className="mt-4 h-72">
        {current && <MergeBuffer step={current} />}
      </div>

      {/* Narration */}
      <div className="my-4 min-h-12 rounded-xl border border-border bg-surface-2 px-4 py-3 text-sm">
        {current?.note ?? 'Press play to start.'}
      </div>

      {/* Array size control */}
      <div className="mb-4 flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-sm">
        <label htmlFor="size" className="shrink-0 text-text-muted">
          Array size
        </label>
        <input
          id="size"
          type="range"
          min={MIN_SIZE}
          max={MAX_SIZE}
          value={size}
          onChange={(e) => regenerate(Number(e.target.value))}
          className="w-full accent-accent"
        />
        <span className="w-8 shrink-0 text-right font-mono tabular-nums text-accent-soft">
          {size}
        </span>
      </div>

      <CustomArrayInput
        minValue={MIN_VALUE}
        maxValue={MAX_VALUE}
        minCount={2}
        maxCount={MAX_SIZE}
        onApply={applyCustom}
      />

      <Controls player={player} onShuffle={() => setInput(randomArray(size))} />

      <p className="mt-3 text-center text-xs text-text-muted">
        Shortcuts: <kbd className="font-mono">Space</kbd> play/pause ·{' '}
        <kbd className="font-mono">←</kbd> / <kbd className="font-mono">→</kbd>{' '}
        step · <kbd className="font-mono">R</kbd> reset
      </p>
    </div>
  )
}

/** A single live-metric tile. */
function Stat({label, value}: {label: string; value: number}) {
  return (
    <div className="rounded-xl border border-border bg-surface px-4 py-3">
      <div className="text-xs text-text-muted">{label}</div>
      <div className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-text">
        {value.toLocaleString()}
      </div>
    </div>
  )
}

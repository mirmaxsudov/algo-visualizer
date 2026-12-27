import {Link} from '@tanstack/react-router'
import {useMemo, useState} from 'react'
import {quickSort} from '../../algorithms/sorting/quickSort'
import {randomArray, sortingAlgorithms} from '../../algorithms/sorting'
import {CodePanel} from '../CodePanel'
import {Controls} from '../Controls'
import {CustomArrayInput} from '../CustomArrayInput'
import {usePlayer} from '../../engine/usePlayer'
import {usePlayerHotkeys} from '../../engine/usePlayerHotkeys'
import {generate} from './generate'
import {buildTree} from './tree'
import {QuickSortCanvas} from './QuickSortCanvas'
import {QuickSortStack} from './QuickSortStack'
import {QuickSortTree} from './QuickSortTree'

const LEGEND: { label: string; color: string }[] = [
  {label: 'Unscanned', color: 'var(--color-bar)'},
  {label: 'Comparing (j)', color: 'var(--color-compare)'},
  {label: '< pivot', color: '#22d3ee'},
  {label: '≥ pivot', color: '#7c8aa5'},
  {label: 'Pivot', color: 'var(--color-pivot)'},
  {label: 'Sorted', color: 'var(--color-sorted)'},
]

const MIN_SIZE = 8
const MAX_SIZE = 50
const MIN_VALUE = 1
const MAX_VALUE = 100

/**
 * Dedicated Quick Sort visualizer. Unlike the generic `Visualizer`, it renders
 * on a canvas and surfaces the pivot, i/j pointers, partition regions, the
 * active sub-array bracket, and the recursion call stack. Reuses the shared
 * player engine and control/code/input components.
 */
export function QuickSortVisualizer() {
  const {meta, code} = quickSort

  const [size, setSize] = useState(24)
  const [input, setInput] = useState(() => randomArray(size))
  const steps = useMemo(() => generate(input), [input])
  const tree = useMemo(() => buildTree(input), [input])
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
      {/* Algorithm switcher */}
      <div className="mb-6 flex flex-wrap gap-2">
        {sortingAlgorithms.map((a) => (
          <Link
            key={a.meta.slug}
            to={`/sorting/${a.meta.slug}` as '/sorting/bubble-sort'}
            className={`rounded-lg border px-3 py-1.5 text-sm ${
              a.meta.slug === meta.slug
                ? 'border-accent bg-accent/15 text-text'
                : 'border-border text-text-muted hover:bg-surface-2'
            }`}
          >
            {a.meta.name}
          </Link>
        ))}
      </div>

      {/* Title + complexity */}
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold sm:text-2xl">{meta.name}</h1>
          <p className="mt-1 max-w-2xl text-sm text-text-muted">
            {meta.description}
          </p>
        </div>
        <div className="flex gap-2 text-xs">
          <span className="rounded-md border border-border bg-surface px-2.5 py-1">
            Time{' '}
            <span className="font-mono text-accent-soft">
              {meta.timeComplexity}
            </span>
          </span>
          <span className="rounded-md border border-border bg-surface px-2.5 py-1">
            Space{' '}
            <span className="font-mono text-accent-soft">
              {meta.spaceComplexity}
            </span>
          </span>
        </div>
      </div>

      {/* Live metrics */}
      <div className="mb-4 grid grid-cols-3 gap-3">
        <Stat label="Comparisons" value={current?.comparisons ?? 0}/>
        <Stat label="Array writes" value={current?.writes ?? 0}/>
        <Stat label="Elements" value={input.length}/>
      </div>

      {/* Main stage: canvas + code/stack */}
      <div className="grid gap-4 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_440px]">
        <div className="flex h-[320px] flex-col rounded-xl border border-border bg-surface p-3 sm:h-[420px] sm:p-4">
          <div className="min-h-0 flex-1">
            {current && <QuickSortCanvas step={current} maxValue={maxValue}/>}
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
        <div className="flex flex-col gap-4">
          <div className="h-56 lg:h-64">
            <CodePanel code={code} activeLine={current?.codeLine ?? -1}/>
          </div>
          {current && <QuickSortStack step={current}/>}
        </div>
      </div>

      {/* Recursion tree: the divide-and-conquer structure, live. */}
      {current && (
        <div className="mt-4">
          <QuickSortTree root={tree} step={current}/>
        </div>
      )}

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

      {/* Custom array entry */}
      <CustomArrayInput
        minValue={MIN_VALUE}
        maxValue={MAX_VALUE}
        minCount={2}
        maxCount={MAX_SIZE}
        onApply={applyCustom}
      />

      <Controls player={player} onShuffle={() => setInput(randomArray(size))}/>

      <p className="mt-3 text-center text-xs text-text-muted">
        Shortcuts: <kbd className="font-mono">Space</kbd> play/pause ·{' '}
        <kbd className="font-mono">←</kbd> / <kbd className="font-mono">→</kbd>{' '}
        step · <kbd className="font-mono">R</kbd> reset
      </p>
    </div>
  )
}

/** A single live-metric tile. */
function Stat({label, value}: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-surface px-4 py-3">
      <div className="text-xs text-text-muted">{label}</div>
      <div className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-text">
        {value.toLocaleString()}
      </div>
    </div>
  )
}

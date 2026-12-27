import {useMemo, useState} from 'react'
import {getSortAlgorithm, randomArray} from '../algorithms/sorting'
import {AlgorithmSwitcher} from '../components/AlgorithmSwitcher'
import {BarChart} from '../components/BarChart'
import {CodePanel} from '../components/CodePanel'
import {Controls} from '../components/Controls'
import {CustomArrayInput} from '../components/CustomArrayInput'
import {usePlayer} from '../engine/usePlayer'
import {usePlayerHotkeys} from '../engine/usePlayerHotkeys'

const LEGEND: { label: string; color: string }[] = [
  {label: 'Unsorted', color: 'var(--color-bar)'},
  {label: 'Comparing', color: 'var(--color-compare)'},
  {label: 'Swapping / writing', color: 'var(--color-swap)'},
  {label: 'Pivot / key', color: 'var(--color-pivot)'},
  {label: 'Sorted', color: 'var(--color-sorted)'},
]

const MIN_SIZE = 8
const MAX_SIZE = 50
const MIN_VALUE = 1
const MAX_VALUE = 100

export function Visualizer({slug}: { slug: string }) {
  const algorithm = getSortAlgorithm(slug)

  // Array size is user-controllable; changing it reseeds the input.
  const [size, setSize] = useState(24)
  // Seed the input array once; "Shuffle" / size changes bump this to regenerate.
  const [input, setInput] = useState(() => randomArray(size))
  const steps = useMemo(
    () => (algorithm ? algorithm.generate(input) : []),
    [algorithm, input],
  )
  const player = usePlayer(steps)

  // Space = play/pause, arrows = step, R = reset.
  usePlayerHotkeys(player)

  // Routes are generated only for registered slugs, so this never renders in
  // practice — it's just a type guard.
  if (!algorithm) return null

  const {meta, code} = algorithm
  const current = player.current
  const maxValue = Math.max(...input)

  const regenerate = (nextSize: number) => {
    setSize(nextSize)
    setInput(randomArray(nextSize))
  }

  // Apply a user-entered array; keep the size slider in sync with its length.
  const applyCustom = (values: number[]) => {
    setSize(values.length)
    setInput(values)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Algorithm switcher */}
      <AlgorithmSwitcher activeSlug={meta.slug} />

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
            Time <span className="font-mono text-accent-soft">{meta.timeComplexity}</span>
          </span>
          <span className="rounded-md border border-border bg-surface px-2.5 py-1">
            Space <span className="font-mono text-accent-soft">{meta.spaceComplexity}</span>
          </span>
        </div>
      </div>

      {/* Live metrics: concrete feel for the algorithm's cost. */}
      <div className="mb-4 grid grid-cols-3 gap-3">
        <Stat label="Comparisons" value={current?.comparisons ?? 0}/>
        <Stat label="Array writes" value={current?.writes ?? 0}/>
        <Stat label="Elements" value={input.length}/>
      </div>

      {/* Main stage: chart + code */}
      <div className="grid gap-4 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_440px]">
        <div className="flex h-[300px] flex-col rounded-xl border border-border bg-surface p-3 sm:h-[400px] sm:p-4">
          <div className="min-h-0 flex-1">
            {current && <BarChart step={current} maxValue={maxValue}/>}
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
        <div className="h-75 lg:h-100">
          <CodePanel code={code} activeLine={current?.codeLine ?? -1}/>
        </div>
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

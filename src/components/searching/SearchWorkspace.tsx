import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { SearchAlgorithm, SearchFrame } from '../../algorithms/searching/types'
import { usePlayer } from '../../engine/usePlayer'
import { usePlayerHotkeys } from '../../engine/usePlayerHotkeys'
import { CodePanel } from '../CodePanel'
import { Controls } from '../Controls'
import { SearchSwitcher } from './SearchSwitcher'
import './searching.css'

/** Raw text of every input field, by field key. */
export type Draft<K extends string> = Record<K, string>

export type ParsedDraft<K extends string, I> =
  | { input: I }
  | { errors: Partial<Record<K, string>> }

export interface SearchField<K extends string> {
  key: K
  label: string
  hint: string
  /** Short fields share a row with the field before them. */
  short?: boolean
}

interface SearchWorkspaceProps<K extends string, I, F extends SearchFrame<R>, R> {
  algorithm: SearchAlgorithm<I, F, R>
  fields: SearchField<K>[]
  toDraft: (input: I) => Draft<K>
  parse: (draft: Draft<K>) => ParsedDraft<K, I>
  /** An optional extra action that rewrites the input fields. */
  action?: { label: string; hint: string; apply: (draft: Draft<K>) => Draft<K> }
  legend: { state: string; symbol: string; label: string }[]
  stats: (frame: F, input: I) => { label: string; value: string | number }[]
  formatResult: (value: R) => string
  children: (frame: F, input: I, frames: F[]) => ReactNode
}

/** Explanations take longer to read than a sorting swap, so steps last longer. */
const STEP_DELAY_MS = 1400

/** Page layout, inputs, and playback shared by every searching visualizer. */
export function SearchWorkspace<K extends string, I, F extends SearchFrame<R>, R>({
  algorithm, fields, toDraft, parse, action, legend, stats, formatResult, children,
}: SearchWorkspaceProps<K, I, F, R>) {
  const { meta, code, presets } = algorithm
  const [draft, setDraft] = useState(() => toDraft(presets[0].input))
  // The last valid input. A new object here always rebuilds the trace, which
  // makes the player stop and return to the first frame.
  const [input, setInput] = useState(presets[0].input)
  const frames = useMemo(() => algorithm.generate(input), [algorithm, input])
  const player = usePlayer(frames, STEP_DELAY_MS)
  usePlayerHotkeys(player, true)

  const parsed = parse(draft)
  const errors: Partial<Record<K, string>> = 'errors' in parsed ? parsed.errors : {}
  const invalid = 'errors' in parsed
  const frame = player.current ?? frames[0]
  const { outcome } = frame

  function change(next: Draft<K>) {
    setDraft(next)
    player.reset()
    const result = parse(next)
    if ('input' in result) setInput(result.input)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <SearchSwitcher activeSlug={meta.slug} />

      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold sm:text-2xl">{meta.name}</h1>
          <p className="mt-1 max-w-2xl text-sm text-text-muted">{meta.description}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-md border border-border bg-surface px-2.5 py-1">
            Time <span className="font-mono text-accent-soft">{meta.timeComplexity}</span>
          </span>
          <span className="rounded-md border border-border bg-surface px-2.5 py-1">
            Space <span className="font-mono text-accent-soft">{meta.spaceComplexity}</span>
          </span>
        </div>
      </div>

      <section aria-label="Search input" className="mb-4 rounded-xl border border-border bg-surface p-4">
        <div role="group" aria-label="Presets" className="mb-4 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm text-text-muted">Presets</span>
          {presets.map((preset) => {
            const values = toDraft(preset.input)
            const active = fields.every(({ key }) => values[key] === draft[key])
            return (
              <button
                key={preset.label}
                type="button"
                aria-pressed={active}
                onClick={() => change(values)}
                className={`rounded-lg border px-3 py-1.5 text-xs ${active
                  ? 'border-accent bg-accent/15 text-text'
                  : 'border-border text-text-muted hover:bg-surface-2 hover:text-text'}`}
              >{preset.label}</button>
            )
          })}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-3">
          {fields.map(({ key, label, hint, short }) => {
            const id = `search-${key}`
            const error = errors[key]
            return (
              <div key={key} className={short ? 'w-full sm:w-44' : 'min-w-0 flex-1 basis-full sm:basis-64'}>
                <label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
                <input
                  id={id}
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  value={draft[key]}
                  onChange={(event) => change({ ...draft, [key]: event.target.value })}
                  aria-invalid={error !== undefined}
                  aria-describedby={`${id}-hint ${id}-error`}
                  className={`w-full rounded-lg border bg-surface-2 px-3 py-2 font-mono text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent ${error ? 'border-swap' : 'border-border'}`}
                />
                <p id={`${id}-hint`} className="mt-1 text-xs text-text-muted">{hint}</p>
                <p id={`${id}-error`} aria-live="polite" className="text-xs text-[#fda4af]">
                  {error && <><span aria-hidden="true">⚠ </span>{error}</>}
                </p>
              </div>
            )
          })}
        </div>
        {action && (
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-muted">
            <button
              type="button"
              onClick={() => change(action.apply(draft))}
              className="rounded-lg border border-border px-3 py-1.5 text-text hover:bg-surface-2"
            >{action.label}</button>
            {action.hint}
          </div>
        )}
        {invalid && (
          <p className="mt-3 border-t border-border pt-3 text-xs text-compare">
            The visualization below still shows the last valid input.
          </p>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_440px]">
        <div className="flex min-w-0 flex-col gap-4">
          <section aria-label="Visualization" className="rounded-xl border border-border bg-surface p-3 sm:p-4">
            <dl className="mb-4 flex flex-wrap gap-x-6 gap-y-2 border-b border-border pb-3 text-xs">
              {stats(frame, input).map(({ label, value }) => (
                <div key={label}>
                  <dt className="text-text-muted">{label}</dt>
                  <dd className="mt-0.5 h-6 font-mono text-base/6 font-semibold tabular-nums">{value}</dd>
                </div>
              ))}
              <div className="min-w-0 basis-full sm:basis-auto">
                <dt className="text-text-muted">Result</dt>
                <dd className={`mt-0.5 min-h-6 text-base/6 font-semibold ${outcome ? outcome.found ? 'text-sorted' : 'text-compare' : 'text-text-muted'}`}>
                  {outcome ? (
                    <>
                      <span aria-hidden="true">{outcome.found ? '✓ ' : '∅ '}</span>
                      <span className="font-mono leading-5">{formatResult(outcome.value)}</span>
                      <span className="ml-2 text-xs font-normal">{outcome.label}</span>
                    </>
                  ) : '–'}
                </dd>
              </div>
            </dl>
            {children(frame, input, frames)}
            <ul aria-label="Legend" className="mt-3 flex flex-wrap gap-x-4 gap-y-2 border-t border-border pt-3 text-xs text-text-muted">
              {legend.map(({ state, symbol, label }) => (
                <li key={label} className="flex items-center gap-1.5">
                  <span aria-hidden="true" data-state={state} className="search-legend">{symbol}</span>{label}
                </li>
              ))}
            </ul>
          </section>

          <p
            aria-live={player.isPlaying ? 'off' : 'polite'}
            className="min-h-16 rounded-xl border border-border bg-surface-2 px-4 py-3 text-sm leading-relaxed"
          >{frame.note}</p>

          <div>
            <Controls player={player} />
            <p className="mt-3 text-center text-xs text-text-muted">
              Shortcuts: <kbd className="font-mono">Space</kbd> play/pause ·{' '}
              <kbd className="font-mono">←</kbd> / <kbd className="font-mono">→</kbd> step ·{' '}
              <kbd className="font-mono">R</kbd> reset
            </p>
          </div>
        </div>
        {/* On wide screens the code matches the left column's height and scrolls inside it. */}
        <div className="relative h-80 min-w-0 lg:h-auto">
          <div className="h-full lg:absolute lg:inset-0">
            <CodePanel code={code} activeLine={frame.codeLine} label={`${meta.name} code`} />
          </div>
        </div>
      </div>
    </div>
  )
}

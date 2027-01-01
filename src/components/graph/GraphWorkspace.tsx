import { useMemo } from 'react'
import { describeEdge, formatSet, resultName, withWeights } from '../../algorithms/graph/graph'
import { graphPresets } from '../../algorithms/graph/presets'
import type { GraphAlgorithm } from '../../algorithms/graph/types'
import { usePlayer } from '../../engine/usePlayer'
import { usePlayerHotkeys } from '../../engine/usePlayerHotkeys'
import { CodePanel } from '../CodePanel'
import { Controls } from '../Controls'
import '../searching/searching.css'
import { EdgeList } from './EdgeList'
import { GraphCanvas } from './GraphCanvas'
import { GraphInputs } from './GraphInputs'
import { useGraphSession } from './graphSession'
import { GraphSwitcher } from './GraphSwitcher'
import './graph.css'

/** Matches the Searching pages: explanations need time to read. */
const STEP_DELAY_MS = 1400

const SET_LEGEND = [
  { kind: 'active', label: '▸ Considering' },
  { kind: 'accepted', label: '✓ Accepted' },
  { kind: 'path', label: '✓ Path that already connects the endpoints' },
  { kind: 'rejected', label: '✕ Skipped' },
]
const VISIT_LEGEND = [
  { kind: 'candidate', label: '? Candidate' },
  { kind: 'active', label: '▸ Selected minimum' },
  { kind: 'accepted', label: '✓ Accepted' },
  { kind: 'idle', label: 'Not a candidate' },
]

/** Inputs, drawing, and playback shared by every spanning tree visualizer. */
export function GraphWorkspace({ algorithm }: { algorithm: GraphAlgorithm }) {
  const { meta, code, usesStart } = algorithm
  const { session, setSession } = useGraphSession()
  // Any change to the session makes a new trace, which stops the player and
  // returns it to the first frame.
  const { graph, frames } = useMemo(() => {
    const preset = graphPresets.find(({ id }) => id === session.presetId)!
    const edited = withWeights(preset.graph, session.weights)
    return { graph: edited, frames: algorithm.generate(edited, session.start) }
  }, [algorithm, session])
  const player = usePlayer(frames, STEP_DELAY_MS)
  usePlayerHotkeys(player, true)

  const frame = player.current ?? frames[0]
  const { result } = frame
  const labels = usesStart ? 'visited' : 'sets'
  const acceptedEdges = frame.accepted.map((id) => graph.edges.find((edge) => edge.id === id)!)

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <GraphSwitcher activeSlug={meta.slug} />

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

      <GraphInputs
        session={session}
        graph={graph}
        usesStart={usesStart}
        onChange={setSession}
        onInvalid={player.reset}
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_420px]">
        <section aria-label="Visualization" className="min-w-0 rounded-xl border border-border bg-surface p-3 sm:p-4">
          <p
            aria-live={player.isPlaying ? 'off' : 'polite'}
            className="mb-4 min-h-29 rounded-lg bg-surface-2 px-4 py-3 text-sm leading-relaxed sm:min-h-[4.5rem]"
          >{frame.note}</p>

          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_230px]">
            <div className="min-w-0">
              <GraphCanvas graph={graph} frame={frame} labels={labels} />
              <ul aria-label="Legend" className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-text-muted">
                {(usesStart ? VISIT_LEGEND : SET_LEGEND).map(({ kind, label }) => (
                  <li key={kind} className="flex items-center gap-2">
                    <svg aria-hidden="true" width="26" height="12" className="graph-edge" data-kind={kind}>
                      <line className="graph-halo" x1="0" y1="6" x2="26" y2="6" />
                      <line className="graph-line" x1="0" y1="6" x2="26" y2="6" />
                    </svg>
                    {label}
                  </li>
                ))}
              </ul>
            </div>
            {/* On narrow screens the controls stay next to the graph, above the list. */}
            <div className="min-w-0 md:order-last md:col-span-2">
              <Controls player={player} />
              <p className="mt-3 text-center text-xs text-text-muted">
                Shortcuts: <kbd className="font-mono">Space</kbd> play/pause ·{' '}
                <kbd className="font-mono">←</kbd> / <kbd className="font-mono">→</kbd> step ·{' '}
                <kbd className="font-mono">R</kbd> reset
              </p>
            </div>
            <EdgeList graph={graph} frame={frame} labels={labels} />
          </div>

          <section aria-label="Result" className="graph-result" data-done={result !== null}>
            <h2 className="text-sm font-semibold">
              {result ? <><span aria-hidden="true">✓ </span>{resultName(result.components.length)}</> : 'Result so far'}
            </h2>
            <dl className="mt-2 grid gap-2 text-xs">
              <Chips
                label={`Edges (${frame.accepted.length})`}
                items={acceptedEdges.map(describeEdge)}
                empty={result ? 'none needed' : 'none yet'}
              />
              <div className="graph-chips">
                <dt>Total weight</dt>
                <dd className="font-mono tabular-nums">{frame.total}</dd>
              </div>
              <Chips
                label={`Components (${frame.components.length})`}
                items={frame.components.map(formatSet)}
                empty="none yet"
              />
            </dl>
          </section>
        </section>
        {/* On wide screens the code matches the left column's height and scrolls inside it. */}
        <div className="relative h-80 min-w-0 lg:h-auto">
          <div className="h-full lg:absolute lg:inset-0">
            <CodePanel code={code} activeLine={frame.codeLine} label={`${meta.name} pseudocode`} />
          </div>
        </div>
      </div>
    </div>
  )
}

function Chips({ label, items, empty }: { label: string; items: string[]; empty: string }) {
  return (
    <div className="graph-chips min-h-16 sm:min-h-6">
      <dt>{label}</dt>
      <dd className="flex flex-wrap gap-1.5">
        {items.length === 0 ? empty : items.map((item) => <span key={item} className="graph-chip">{item}</span>)}
      </dd>
    </div>
  )
}

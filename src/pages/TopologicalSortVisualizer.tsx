import { useMemo, useState } from 'react'
import { topologicalPresets, topologicalSort } from '../algorithms/graph/topologicalSort'
import { CodePanel } from '../components/CodePanel'
import { GraphHeader } from '../components/graph/GraphHeader'
import { PlaybackBar } from '../components/graph/PlaybackBar'
import { PresetPicker } from '../components/graph/PresetPicker'
import { QueueLanes } from '../components/graph/QueueLanes'
import { TopologicalCanvas } from '../components/graph/TopologicalCanvas'
import '../components/searching/searching.css'
import '../components/graph/graph.css'
import { usePlayer } from '../engine/usePlayer'
import { usePlayerHotkeys } from '../engine/usePlayerHotkeys'

/** Matches the other graph pages: explanations need time to read. */
const STEP_DELAY_MS = 1400

const LEGEND = [
  { kind: 'idle', label: 'Not processed' },
  { kind: 'active', label: 'Current edge' },
  { kind: 'processed', label: 'Processed' },
]

const { meta, code, generate } = topologicalSort

export function TopologicalSortVisualizer() {
  const [preset, setPreset] = useState(topologicalPresets[0])
  const { graph, lesson } = preset
  const frames = useMemo(() => generate(graph), [graph])
  // A new trace stops the player and returns it to the first frame.
  const player = usePlayer(frames, STEP_DELAY_MS)
  usePlayerHotkeys(player, true)

  const frame = player.current ?? frames[0]
  const { order, result } = frame

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <GraphHeader meta={meta} />

      <section aria-label="Graph input" className="mb-4 rounded-xl border border-border bg-surface p-4">
        <PresetPicker
          presets={topologicalPresets}
          active={preset}
          onChoose={(next) => {
            // Choosing the same preset again keeps its trace, so restart it here.
            player.reset()
            setPreset(next)
          }}
        />
        <p className="mt-3 text-sm">
          An arrow <span className="font-mono">A → B</span> means A must come before B.
        </p>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_420px]">
        <section aria-label="Visualization" className="min-w-0 rounded-xl border border-border bg-surface p-3 sm:p-4">
          <p
            aria-live={player.isPlaying ? 'off' : 'polite'}
            className="mb-4 min-h-36 rounded-lg bg-surface-2 px-4 py-3 text-sm leading-relaxed sm:min-h-[4.5rem]"
          >{frame.note}</p>

          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_230px]">
            <div className="min-w-0">
              <TopologicalCanvas graph={graph} frame={frame} />
              <ul aria-label="Legend" className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-text-muted">
                {LEGEND.map(({ kind, label }) => (
                  <li key={kind} className="flex items-center gap-2">
                    <svg aria-hidden="true" width="30" height="14" className="graph-edge" data-kind={kind} data-directed>
                      <path className="graph-line" d="M0,7 L20,7" />
                      <polygon className="graph-arrow" points="30,7 19,1 19,13" />
                    </svg>
                    {label}
                  </li>
                ))}
                <li><span className="font-mono text-text">in 2</span> In-degree: 2 prerequisites left</li>
              </ul>
            </div>
            <QueueLanes ids={graph.vertices.map(({ id }) => id)} frame={frame} />
            <PlaybackBar player={player} />
          </div>

          <section aria-label="Result" className="graph-result" data-done={result !== null} data-blocked={result?.complete === false}>
            <h2 className="text-sm font-semibold">
              {!result ? 'Result so far' : result.complete
                ? <><span aria-hidden="true">✓ </span>Valid topological order</>
                : <><span aria-hidden="true">✕ </span>Cycle detected, no complete order</>}
            </h2>
            <dl className="mt-2 grid gap-2 text-xs">
              <div className="graph-chips">
                <dt>{result?.complete === false ? 'Partial order' : 'Order'}</dt>
                <dd className="font-mono">{order.length ? order.join(', ') : result ? 'empty' : 'none yet'}</dd>
              </div>
              <div className="graph-chips">
                <dt>Blocked</dt>
                <dd className="font-mono">{result ? result.blocked.join(', ') || 'none' : 'not known yet'}</dd>
              </div>
            </dl>
            <p className="mt-2 min-h-15 text-sm leading-5 sm:min-h-10">{result && lesson}</p>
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

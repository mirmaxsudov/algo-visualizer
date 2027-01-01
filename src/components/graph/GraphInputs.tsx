import { useState } from 'react'
import { edgeName } from '../../algorithms/graph/graph'
import { MAX_WEIGHT, parseWeight } from '../../algorithms/graph/input'
import { graphPresets } from '../../algorithms/graph/presets'
import type { Graph } from '../../algorithms/graph/types'
import type { GraphSession } from './graphSession'

interface GraphInputsProps {
  session: GraphSession
  graph: Graph
  usesStart: boolean
  onChange: (session: GraphSession) => void
  /** Called for text that cannot be applied, which leaves the graph as it is. */
  onInvalid: () => void
}

/** Preset, edge weight, and starting vertex inputs. */
export function GraphInputs({ session, graph, usesStart, onChange, onInvalid }: GraphInputsProps) {
  // Field text that differs from the applied weight, such as "-" or "007".
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const preset = graphPresets.find(({ id }) => id === session.presetId)!
  const invalid = graph.edges.filter(({ id }) => id in drafts && !parseWeight(drafts[id]).ok)

  function choosePreset(id: string, start: string) {
    setDrafts({})
    onChange({ presetId: id, weights: {}, start })
  }

  function changeWeight(id: string, text: string) {
    setDrafts({ ...drafts, [id]: text })
    const parsed = parseWeight(text)
    if (parsed.ok) onChange({ ...session, weights: { ...session.weights, [id]: parsed.value } })
    else onInvalid()
  }

  return (
    <section aria-label="Graph input" className="mb-4 rounded-xl border border-border bg-surface p-4">
      <div role="group" aria-label="Presets" className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm text-text-muted">Presets</span>
        {graphPresets.map(({ id, label, start }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === preset.id}
            onClick={() => choosePreset(id, start)}
            className={`rounded-lg border px-3 py-1.5 text-xs ${id === preset.id
              ? 'border-accent bg-accent/15 text-text'
              : 'border-border text-text-muted hover:bg-surface-2 hover:text-text'}`}
          >{label}</button>
        ))}
      </div>
      <p className="mt-2 text-xs text-text-muted">{preset.description}</p>

      <div className="mt-4 flex flex-wrap gap-x-8 gap-y-4">
        <fieldset className="min-w-0">
          <legend className="mb-1 text-sm font-medium">Edge weights</legend>
          <div className="flex flex-wrap items-end gap-2">
            {graph.edges.map((edge) => {
              const error = invalid.includes(edge)
              return (
                <label key={edge.id} className="block text-xs text-text-muted">
                  <span className="mb-1 block font-mono">{edgeName(edge)}</span>
                  <input
                    type="text"
                    autoComplete="off"
                    spellCheck={false}
                    value={drafts[edge.id] ?? String(edge.weight)}
                    onChange={(event) => changeWeight(edge.id, event.target.value)}
                    aria-label={`Weight of edge ${edgeName(edge)}`}
                    aria-invalid={error}
                    aria-describedby={error ? 'graph-weight-hint graph-weight-errors' : 'graph-weight-hint'}
                    className={`w-16 rounded-lg border bg-surface-2 px-2.5 py-2 font-mono text-sm text-text outline-none focus:border-accent focus:ring-1 focus:ring-accent ${error ? 'border-swap' : 'border-border'}`}
                  />
                </label>
              )
            })}
            <button
              type="button"
              onClick={() => choosePreset(preset.id, session.start)}
              className="rounded-lg border border-border px-3 py-2 text-xs hover:bg-surface-2"
            >Restore weights</button>
          </div>
          <p id="graph-weight-hint" className="mt-1 text-xs text-text-muted">
            Whole numbers from -{MAX_WEIGHT} to {MAX_WEIGHT}. Zero and negative weights are allowed.
          </p>
        </fieldset>

        {usesStart && (
          <div>
            <label htmlFor="graph-start" className="mb-1 block text-sm font-medium">Starting vertex</label>
            <select
              id="graph-start"
              value={session.start}
              onChange={(event) => onChange({ ...session, start: event.target.value })}
              className="w-28 sm:mt-5 rounded-lg border border-border bg-surface-2 px-2.5 py-2 font-mono text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent"
            >
              {graph.vertices.map(({ id }) => <option key={id}>{id}</option>)}
            </select>
          </div>
        )}
      </div>

      <div id="graph-weight-errors" aria-live="polite" className="text-xs">
        {invalid.length > 0 && (
          <>
            <ul className="mt-2 text-[#fda4af]">
              {invalid.map((edge) => {
                const parsed = parseWeight(drafts[edge.id])
                return !parsed.ok && (
                  <li key={edge.id}><span aria-hidden="true">⚠ </span>{edgeName(edge)}: {parsed.error}</li>
                )
              })}
            </ul>
            <p className="mt-2 border-t border-border pt-2 text-compare">
              The canvas still shows the last valid graph, with {invalid.map((edge) => `${edgeName(edge)} = ${edge.weight}`).join(', ')}.
            </p>
          </>
        )}
      </div>
    </section>
  )
}

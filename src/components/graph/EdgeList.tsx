import { edgeName } from '../../algorithms/graph/graph'
import type { Graph, GraphFrame } from '../../algorithms/graph/types'
import { EDGE_SYMBOL, edgeState } from './frameState'

interface EdgeListProps {
  graph: Graph
  frame: GraphFrame
  /** Kruskal shows its queue. Prim shows which edges are candidates. */
  labels: 'sets' | 'visited'
}

/** Every edge with its current status, one row each so the height never changes. */
export function EdgeList({ graph, frame, labels }: EdgeListProps) {
  const byId = new Map(graph.edges.map((edge) => [edge.id, edge]))
  const title = labels === 'visited' ? 'Edges, in edge order'
    : frame.phase === 'setup' ? 'Edges, not sorted yet' : 'Edges, sorted by weight'

  function status(id: string) {
    const state = edgeState(frame, id)
    if (state === 'path') return 'connects them'
    if (state === 'rejected') return 'skipped'
    if (state === 'accepted') return 'accepted'
    if (state === 'candidate') return 'candidate'
    if (state === 'active') return labels === 'sets' ? 'considering' : 'minimum'
    if (labels === 'sets') return 'waiting'
    const { from, to } = byId.get(id)!
    return frame.visited.includes(from) && frame.visited.includes(to) ? 'both visited' : 'not reached'
  }

  return (
    <div className="min-w-0">
      <h2 id="edge-list-title" className="mb-2 text-xs text-text-muted">{title}</h2>
      <ol aria-labelledby="edge-list-title" className="space-y-1">
        {frame.order.map((id) => {
          const edge = byId.get(id)!
          const state = edgeState(frame, id)
          const current = frame.edge === id
          return (
            <li key={id} className="graph-row" data-kind={state} aria-current={current ? 'step' : undefined}>
              <span aria-hidden="true" className="w-3 text-compare">{current ? '▶' : ''}</span>
              <span className="w-10 font-semibold">{edgeName(edge)}</span>
              <span className="w-10 text-right tabular-nums">{edge.weight}</span>
              <span className="graph-status"><span aria-hidden="true">{EDGE_SYMBOL[state]} </span>{status(id)}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

import type { DirectedGraph, TopologicalFrame } from '../../algorithms/graph/topologicalSort'
import { GraphDrawing } from './GraphDrawing'

const HUES = { queued: '#60a5fa', current: '#fbbf24', ordered: '#34d399', blocked: '#fb7185' }

/** The dependency graph. Positions never change, only styles, tags, and counts. */
export function TopologicalCanvas({ graph, frame }: { graph: DirectedGraph; frame: TopologicalFrame }) {
  const { change, current, edge, inDegree, order, phase, processed, queue, result } = frame
  const target = graph.edges.find(({ id }) => id === edge)?.to

  function status(id: string): { hue?: string; tag: string } {
    if (id === current) return { hue: HUES.current, tag: 'current' }
    if (order.includes(id)) return { hue: HUES.ordered, tag: `✓ #${order.indexOf(id) + 1}` }
    if (queue.includes(id)) return { hue: HUES.queued, tag: 'queued' }
    if (result) return { hue: HUES.blocked, tag: '✕ blocked' }
    return { tag: '' }
  }

  return (
    <GraphDrawing
      directed
      description={frame.note}
      edges={graph.edges.map(({ id, from, to }) => ({
        id, from, to,
        kind: id === edge ? 'active' : processed.includes(id) ? 'processed' : 'idle',
        text: id === edge && change ? (phase === 'count' ? '+1' : '−1') : '',
        current: id === edge,
      }))}
      vertices={graph.vertices.map((vertex) => {
        const changed = change?.vertex === vertex.id
        return {
          ...vertex,
          ...status(vertex.id),
          active: vertex.id === current || vertex.id === target,
          badge: {
            text: changed ? `in ${change.from} → ${change.to}` : `in ${inDegree[vertex.id]}`,
            changed,
          },
        }
      })}
    />
  )
}

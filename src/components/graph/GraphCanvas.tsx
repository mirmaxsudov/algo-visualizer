import type { Graph, GraphFrame } from '../../algorithms/graph/types'
import { EDGE_SYMBOL, edgeState } from './frameState'
import { GraphDrawing } from './GraphDrawing'

/** One hue per vertex index. A component takes the hue of its first vertex. */
const HUES = ['#60a5fa', '#f472b6', '#fb923c', '#a78bfa', '#22d3ee', '#a3e635']

interface GraphCanvasProps {
  graph: Graph
  frame: GraphFrame
  /** Label vertices with their disjoint set, or with their visited state. */
  labels: 'sets' | 'visited'
}

/** A weighted graph with its spanning tree. Only styles and labels change between frames. */
export function GraphCanvas({ graph, frame, labels }: GraphCanvasProps) {
  function vertexTag(id: string, group: string[] | undefined) {
    if (labels === 'sets') return `set ${group?.[0] ?? id}`
    // A component lists its starting vertex first.
    if (id === (group?.[0] ?? frame.root)) return 'start'
    return frame.visited.includes(id) ? 'visited' : ''
  }

  return (
    <GraphDrawing
      description={frame.note}
      edges={graph.edges.map(({ id, from, to, weight }) => {
        const kind = edgeState(frame, id)
        return { id, from, to, kind, text: `${EDGE_SYMBOL[kind]} ${weight}`.trim(), current: frame.edge === id }
      })}
      vertices={graph.vertices.map((vertex) => {
        const group = frame.components.find((component) => component.includes(vertex.id))
        return {
          ...vertex,
          hue: group && HUES[graph.vertices.findIndex(({ id }) => id === group[0]) % HUES.length],
          active: frame.active.includes(vertex.id),
          tag: vertexTag(vertex.id, group),
        }
      })}
    />
  )
}

import { CANVAS } from '../../algorithms/graph/presets'
import type { Graph, GraphFrame } from '../../algorithms/graph/types'
import { ScrollPanel } from '../searching/ScrollPanel'
import { EDGE_SYMBOL, edgeState } from './frameState'
import type { EdgeState } from './frameState'

const RADIUS = 21

/** Later states are drawn on top where edges meet. */
const LAYERS: EdgeState[] = ['idle', 'rejected', 'candidate', 'accepted', 'path', 'active']

/** One hue per vertex index. A component takes the hue of its first vertex. */
const HUES = ['#60a5fa', '#f472b6', '#fb923c', '#a78bfa', '#22d3ee', '#a3e635']

interface GraphCanvasProps {
  graph: Graph
  frame: GraphFrame
  /** Label vertices with their disjoint set, or with their visited state. */
  labels: 'sets' | 'visited'
}

/** The graph at fixed positions. Only styles and labels change between frames. */
export function GraphCanvas({ graph, frame, labels }: GraphCanvasProps) {
  const byId = new Map(graph.vertices.map((vertex) => [vertex.id, vertex]))
  const states = new Map(graph.edges.map(({ id }) => [id, edgeState(frame, id)]))
  const edges = [...graph.edges].sort(
    (a, b) => LAYERS.indexOf(states.get(a.id)!) - LAYERS.indexOf(states.get(b.id)!),
  )
  const focus = frame.active.flatMap((id) => byId.get(id) ?? [])
  const focusX = focus.length ? focus.reduce((sum, { x }) => sum + x, 0) / focus.length : 0

  function vertexTag(id: string, group: string[] | undefined) {
    if (labels === 'sets') return `set ${group?.[0] ?? id}`
    // A component lists its starting vertex first.
    if (id === (group?.[0] ?? frame.root)) return 'start'
    return frame.visited.includes(id) ? 'visited' : ''
  }

  return (
    <ScrollPanel label="Graph" focusX={focusX}>
      <svg
        viewBox={`0 0 ${CANVAS.width} ${CANVAS.height}`}
        className="graph-canvas"
        role="img"
        aria-label={`Graph with ${graph.vertices.length} vertices and ${graph.edges.length} edges. ${frame.note}`}
      >
        {edges.map(({ id, from, to, weight }) => {
          const a = byId.get(from)!
          const b = byId.get(to)!
          const state = states.get(id)!
          const text = `${EDGE_SYMBOL[state]} ${weight}`.trim()
          const width = text.length * 8.5 + 14
          const x = (a.x + b.x) / 2
          const y = (a.y + b.y) / 2
          const current = frame.edge === id
          return (
            <g key={id} className="graph-edge" data-edge={id} data-kind={state} data-current={current}>
              <line className="graph-halo" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
              <line className="graph-line" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
              <rect x={x - width / 2} y={y - 12} width={width} height={24} rx={6} />
              <text x={x} y={y}>{text}</text>
            </g>
          )
        })}
        {graph.vertices.map(({ id, x, y }) => {
          const group = frame.components.find((component) => component.includes(id))
          const hue = group && HUES[graph.vertices.findIndex((vertex) => vertex.id === group[0]) % HUES.length]
          const tag = vertexTag(id, group)
          const above = y <= CANVAS.height / 2
          return (
            <g
              key={id}
              className="graph-vertex"
              data-vertex={id}
              data-reached={group !== undefined}
              data-active={frame.active.includes(id)}
              style={hue ? { '--hue': hue } as React.CSSProperties : undefined}
            >
              <circle className="graph-ring" cx={x} cy={y} r={RADIUS + 6} />
              <circle className="graph-dot" cx={x} cy={y} r={RADIUS} />
              <text className="graph-name" x={x} y={y}>{id}</text>
              {tag && <text className="graph-tag" x={x} y={above ? y - RADIUS - 17 : y + RADIUS + 18}>{tag}</text>}
            </g>
          )
        })}
      </svg>
    </ScrollPanel>
  )
}

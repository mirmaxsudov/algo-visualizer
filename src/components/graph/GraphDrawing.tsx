import { CANVAS } from '../../algorithms/graph/presets'
import type { Vertex } from '../../algorithms/graph/types'
import { ScrollPanel } from '../searching/ScrollPanel'

const RADIUS = 21
/** Arrow tips stop outside the ring around an active vertex. */
const TIP_GAP = RADIUS + 8
const ARROW = 12
/** How far an edge bends when another one runs the opposite way. */
const BEND = 44

/** Later kinds are drawn on top where edges meet. */
const LAYERS = ['processed', 'idle', 'rejected', 'candidate', 'accepted', 'path', 'active']

export interface DrawnVertex extends Vertex {
  /** Color of a vertex the algorithm has reached. Others are dashed and gray. */
  hue?: string
  active: boolean
  tag: string
  /** A counter on the vertex's corner. */
  badge?: { text: string; changed: boolean }
}

export interface DrawnEdge {
  id: string
  from: string
  to: string
  kind: string
  /** Text at the middle of the edge. Leave empty for none. */
  text: string
  current: boolean
}

interface GraphDrawingProps {
  vertices: DrawnVertex[]
  edges: DrawnEdge[]
  directed?: boolean
  description: string
}

/** Draws any graph at fixed positions. It knows nothing about algorithms. */
export function GraphDrawing({ vertices, edges, directed = false, description }: GraphDrawingProps) {
  const byId = new Map(vertices.map((vertex) => [vertex.id, vertex]))
  const layered = [...edges].sort((a, b) => LAYERS.indexOf(a.kind) - LAYERS.indexOf(b.kind))
  const focus = vertices.filter(({ active }) => active)
  const focusX = focus.length ? focus.reduce((sum, { x }) => sum + x, 0) / focus.length : 0

  return (
    <ScrollPanel label="Graph" focusX={focusX}>
      <svg
        viewBox={`0 0 ${CANVAS.width} ${CANVAS.height}`}
        className="graph-canvas"
        role="img"
        aria-label={`Graph with ${vertices.length} vertices and ${edges.length} edges. ${description}`}
      >
        {layered.map(({ id, from, to, kind, text, current }) => {
          const a = byId.get(from)!
          const b = byId.get(to)!
          const arrow = directed
            ? arrowShape(a, b, edges.some((other) => other.from === to && other.to === from))
            : null
          const x = arrow ? arrow.x : (a.x + b.x) / 2
          const y = arrow ? arrow.y : (a.y + b.y) / 2
          const width = text.length * 8.5 + 14
          return (
            <g
              key={id}
              className="graph-edge"
              data-edge={id}
              data-kind={kind}
              data-current={current}
              data-directed={directed || undefined}
            >
              {arrow ? (
                <>
                  <path className="graph-halo" d={arrow.path} />
                  <path className="graph-line" d={arrow.path} />
                  <polygon className="graph-arrow" points={arrow.head} />
                </>
              ) : (
                <>
                  <line className="graph-halo" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
                  <line className="graph-line" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
                </>
              )}
              {text && (
                <>
                  <rect x={x - width / 2} y={y - 12} width={width} height={24} rx={6} />
                  <text x={x} y={y}>{text}</text>
                </>
              )}
            </g>
          )
        })}
        {vertices.map(({ id, x, y, hue, active, tag, badge }) => {
          const above = y <= CANVAS.height / 2
          const badgeWidth = badge ? badge.text.length * 7 + 10 : 0
          return (
            <g
              key={id}
              className="graph-vertex"
              data-vertex={id}
              data-reached={hue !== undefined}
              data-active={active}
              style={hue ? { '--hue': hue } as React.CSSProperties : undefined}
            >
              <circle className="graph-ring" cx={x} cy={y} r={RADIUS + 6} />
              <circle className="graph-dot" cx={x} cy={y} r={RADIUS} />
              <text className="graph-name" x={x} y={y}>{id}</text>
              {tag && <text className="graph-tag" x={x} y={above ? y - RADIUS - 17 : y + RADIUS + 18}>{tag}</text>}
              {badge && (
                <g className="graph-badge" data-changed={badge.changed}>
                  <rect x={x + 9} y={y - 31} width={badgeWidth} height={19} rx={5} />
                  <text x={x + 9 + badgeWidth / 2} y={y - 21}>{badge.text}</text>
                </g>
              )}
            </g>
          )
        })}
      </svg>
    </ScrollPanel>
  )
}

/** A line from `a` to `b` with an arrowhead, bent if the reverse edge exists. */
function arrowShape(a: Vertex, b: Vertex, bent: boolean) {
  const length = Math.hypot(b.x - a.x, b.y - a.y)
  const bend = bent ? BEND : 0
  // The perpendicular flips with the direction, so opposite edges part ways.
  const control = {
    x: (a.x + b.x) / 2 + ((b.y - a.y) / length) * bend,
    y: (a.y + b.y) / 2 - ((b.x - a.x) / length) * bend,
  }
  const reach = Math.hypot(b.x - control.x, b.y - control.y)
  const ux = (b.x - control.x) / reach
  const uy = (b.y - control.y) / reach
  const tip = { x: b.x - ux * TIP_GAP, y: b.y - uy * TIP_GAP }
  const base = { x: tip.x - ux * ARROW, y: tip.y - uy * ARROW }
  const point = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`
  return {
    path: `M${point(a.x, a.y)} Q${point(control.x, control.y)} ${point(base.x, base.y)}`,
    head: [
      point(tip.x, tip.y),
      point(base.x - uy * 7, base.y + ux * 7),
      point(base.x + uy * 7, base.y - ux * 7),
    ].join(' '),
    // The middle of a quadratic curve.
    x: (a.x + 2 * control.x + base.x) / 4,
    y: (a.y + 2 * control.y + base.y) / 4,
  }
}

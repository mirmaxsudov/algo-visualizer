import type { AlgorithmMeta } from '../../engine/types.ts'
import { lineOf, toLines } from '../searching/code.ts'
import type { Vertex } from './types.ts'

/** A directed edge: `from` must come before `to`. */
export interface Arc {
  id: string
  from: string
  to: string
}

/**
 * A directed, unweighted graph. Vertex order decides who enters the queue
 * first, and edge order decides which neighbor is updated first.
 */
export interface DirectedGraph {
  vertices: readonly Vertex[]
  edges: readonly Arc[]
}

export type TopologicalPhase =
  | 'setup' | 'count' | 'initial-queue'
  | 'dequeue' | 'decrement' | 'enqueue' | 'queue-empty'
  | 'done'

export interface TopologicalResult {
  /** False when a directed cycle left vertices that could never be ordered. */
  complete: boolean
  order: string[]
  blocked: string[]
}

/** A complete snapshot. Nothing in it depends on the frames around it. */
export interface TopologicalFrame {
  phase: TopologicalPhase
  /** 0-based line in `code`. */
  codeLine: number
  note: string
  /** The vertex taken from the queue, while its outgoing edges are processed. */
  current: string | null
  /** The edge being counted or processed. */
  edge: string | null
  /** The in-degree update made by this frame. */
  change: { vertex: string; from: number; to: number } | null
  inDegree: Record<string, number>
  /** Vertices still waiting in the queue, front first. */
  queue: string[]
  order: string[]
  /** Edges whose source has been ordered and that have been followed. */
  processed: string[]
  /** Only the last frame has a result. */
  result: TopologicalResult | null
}

export interface TopologicalPreset {
  id: string
  label: string
  description: string
  graph: DirectedGraph
  /** What this preset is meant to show, for the end of the trace. */
  lesson: string
}

export const arcName = ({ from, to }: Arc) => `${from} → ${to}`

const code = toLines(`
for each vertex v:
    inDegree[v] = 0
for each edge u → v:
    inDegree[v] += 1

queue = all v with inDegree 0, in vertex order
order = []

while queue is not empty:
    u = queue.dequeue(); order.append(u)
    for each edge u → v, in edge order:
        inDegree[v] -= 1
        if inDegree[v] == 0:
            queue.enqueue(v)

if order.length == number of vertices:
    return success, order
return cycle, order, blocked vertices
`)

const LINE = {
  setup: lineOf(code, '    inDegree[v] = 0'),
  count: lineOf(code, '    inDegree[v] += 1'),
  queue: lineOf(code, 'queue ='),
  loop: lineOf(code, 'while queue'),
  dequeue: lineOf(code, '    u = queue.dequeue()'),
  decrement: lineOf(code, '        inDegree[v] -= 1'),
  enqueue: lineOf(code, '            queue.enqueue(v)'),
  success: lineOf(code, '    return success'),
  cycle: lineOf(code, 'return cycle'),
}

/** "A", "A and B", or "A, B, and C". */
function listNames(names: string[]) {
  if (names.length < 3) return names.join(' and ')
  return `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`
}

function generate({ vertices, edges }: DirectedGraph): TopologicalFrame[] {
  const ids = vertices.map(({ id }) => id)
  const frames: TopologicalFrame[] = []
  let inDegree: Record<string, number> = Object.fromEntries(ids.map((id) => [id, 0]))
  // Dequeuing moves `head` forward, so nothing is ever shifted.
  const queue: string[] = []
  let head = 0
  let order: string[] = []
  let processed: string[] = []
  let current: string | null = null

  const push = (phase: TopologicalPhase, codeLine: number, note: string, details: Partial<TopologicalFrame> = {}) => {
    frames.push({
      edge: null, change: null, result: null,
      ...details,
      phase, codeLine, note, current, inDegree, order, processed, queue: queue.slice(head),
    })
  }
  const update = (vertex: string, by: number) => {
    const from = inDegree[vertex]
    inDegree = { ...inDegree, [vertex]: from + by }
    return { vertex, from, to: from + by }
  }

  push('setup', LINE.setup, 'Set every in-degree to 0. A vertex’s in-degree is the number of prerequisites it is still waiting for.')

  // Each vertex lists its own outgoing edges, so every edge is followed once.
  const outgoing = new Map<string, Arc[]>(ids.map((id) => [id, []]))
  for (const arc of edges) {
    outgoing.get(arc.from)!.push(arc)
    const change = update(arc.to, 1)
    push('count', LINE.count,
      `${arcName(arc)} means ${arc.from} must come before ${arc.to}. The in-degree of ${arc.to} goes ${change.from} → ${change.to}.`,
      { edge: arc.id, change })
  }

  queue.push(...ids.filter((id) => inDegree[id] === 0))
  push('initial-queue', LINE.queue, queue.length === 0
    ? 'Every vertex has at least one prerequisite, so none can go first and the queue starts empty.'
    : `${listNames(queue)} ${queue.length === 1 ? 'has' : 'have'} in-degree 0. With no prerequisites, ${queue.length === 1 ? 'it is ready and enters' : 'they are ready and enter'} the queue in vertex order.`)

  while (head < queue.length) {
    const vertex = queue[head++]
    current = vertex
    order = [...order, vertex]
    const arcs = outgoing.get(vertex)!
    push('dequeue', LINE.dequeue,
      `Take ${vertex} from the front of the queue and add it to the order at position ${order.length}. ${arcs.length === 0
        ? 'It has no outgoing edges, so nothing was waiting for it.'
        : `Next, follow its outgoing ${arcs.length === 1 ? 'edge' : 'edges'}: ${arcs.map(arcName).join(', ')}.`}`)

    for (const arc of arcs) {
      const target = arc.to
      const change = update(target, -1)
      processed = [...processed, arc.id]
      push('decrement', LINE.decrement,
        `Follow ${arcName(arc)}. ${vertex} is done, so the in-degree of ${target} goes ${change.from} → ${change.to}. ${change.to === 0
          ? 'It has now reached 0.'
          : `${target} still waits for ${change.to} ${change.to === 1 ? 'prerequisite' : 'prerequisites'}.`}`,
        { edge: arc.id, change })

      if (change.to === 0) {
        queue.push(target)
        const needed = edges.filter(({ to }) => to === target).map(({ from }) => from)
        push('enqueue', LINE.enqueue,
          `${target} is ready because ${needed.length === 1 ? `its only prerequisite, ${needed[0]}, has` : `all its prerequisites, ${listNames(needed)}, have`} been processed. It joins the back of the queue.`,
          { edge: arc.id })
      }
    }
  }

  current = null
  const blocked = ids.filter((id) => !order.includes(id))
  push('queue-empty', LINE.loop, `The queue is empty, so the loop ${order.length === 0 ? 'never starts' : 'ends'}. ${order.length} of ${ids.length} ${ids.length === 1 ? 'vertex is' : 'vertices are'} in the order.`)

  const complete = blocked.length === 0
  push('done', complete ? LINE.success : LINE.cycle, complete
    ? `Return ${order.join(', ')}. Every arrow points from an earlier vertex to a later one. Other valid orders can exist when several vertices are ready at once.`
    : `Return “cycle”. ${listNames(blocked)} ${blocked.length === 1 ? 'is' : 'are'} blocked, so the graph has a directed cycle. A blocked vertex can be on a cycle or only downstream of one.`,
  { result: { complete, order, blocked } })
  return frames
}

const meta: AlgorithmMeta = {
  slug: 'topological-sort',
  name: 'Topological Sort',
  category: 'Graph Algorithms',
  timeComplexity: 'O(V + E)',
  spaceComplexity: 'O(V + E)',
  description:
    'Kahn’s algorithm orders vertices so that every prerequisite comes first. It handles each vertex and each edge once, which takes O(V + E) time. Recording and drawing the steps on this page is extra work on top of that.',
}

export const topologicalSort = { meta, code, generate }

const vertex = (id: string, x: number, y: number): Vertex => ({ id, x, y })
const arc = (from: string, to: string): Arc => ({ id: from + to, from, to })

export const topologicalPresets: TopologicalPreset[] = [
  {
    id: 'courses',
    label: 'Course prerequisites',
    description: 'Four courses. C needs both A and B, and D needs C.',
    graph: {
      vertices: [vertex('A', 70, 80), vertex('B', 70, 240), vertex('C', 210, 160), vertex('D', 350, 160)],
      edges: [arc('A', 'C'), arc('B', 'C'), arc('C', 'D')],
    },
    lesson: 'C became ready only after both A and B were processed. B, A, C, D is also a valid order.',
  },
  {
    id: 'cycle',
    label: 'Directed cycle',
    description: 'Three vertices that each depend on another one, in a loop.',
    graph: {
      vertices: [vertex('A', 210, 75), vertex('B', 335, 240), vertex('C', 85, 240)],
      edges: [arc('A', 'B'), arc('B', 'C'), arc('C', 'A')],
    },
    lesson: 'A waits for C, C waits for B, and B waits for A. None of them can ever go first.',
  },
  {
    id: 'partial',
    label: 'Partial progress before a cycle',
    description: 'C and D depend on each other, and E depends on D. A, B, and F are not affected.',
    graph: {
      vertices: [
        vertex('A', 70, 75), vertex('B', 210, 75), vertex('C', 70, 240),
        vertex('D', 210, 240), vertex('E', 350, 240), vertex('F', 350, 75),
      ],
      edges: [arc('A', 'B'), arc('C', 'D'), arc('D', 'C'), arc('D', 'E')],
    },
    lesson: 'C and D form the cycle. E is outside it, but it is blocked too because it needs D.',
  },
]

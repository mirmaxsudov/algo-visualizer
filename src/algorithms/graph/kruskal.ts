import { lineOf, toLines } from '../searching/code.ts'
import { describeEdge, edgeName, findPath, formatSet, sortEdges, summarize } from './graph.ts'
import type { Edge, Graph, GraphAlgorithm, GraphFrame } from './types.ts'

const code = toLines(`
make one disjoint set per vertex
accepted = [], total = 0
order = edges sorted by (weight, edge order)

for each edge (u, v) in order:
    a = find(u), b = find(v)
    if a == b:
        skip the edge: it would form a cycle
    else:
        union(a, b); accept; total += weight

return accepted, total, components
`)

const LINE = {
  setup: lineOf(code, 'make one'),
  sort: lineOf(code, 'order ='),
  consider: lineOf(code, '    a = find(u)'),
  reject: lineOf(code, '        skip the edge'),
  accept: lineOf(code, '        union(a, b)'),
  done: lineOf(code, 'return'),
}

/** Disjoint sets, each represented by its first member in vertex order. */
export function createDisjointSets(ids: string[]) {
  const parent = new Map(ids.map((id) => [id, id]))
  const rank = new Map(ids.map((id, index) => [id, index]))

  function find(id: string): string {
    const above = parent.get(id)
    if (above === undefined) throw new Error(`Unknown vertex "${id}"`)
    if (above === id) return id
    const root = find(above)
    parent.set(id, root)
    return root
  }

  function union(a: string, b: string) {
    const [first, second] = [find(a), find(b)].sort((x, y) => rank.get(x)! - rank.get(y)!)
    parent.set(second, first)
  }

  /** Fresh arrays, in vertex order. */
  function groups(): string[][] {
    const sets = new Map<string, string[]>()
    for (const id of ids) {
      const root = find(id)
      sets.set(root, [...(sets.get(root) ?? []), id])
    }
    return [...sets.values()]
  }

  return { find, union, groups }
}

function generate({ vertices, edges }: Graph): GraphFrame[] {
  const sets = createDisjointSets(vertices.map(({ id }) => id))
  const frames: GraphFrame[] = []
  let order = edges.map(({ id }) => id)
  let accepted: Edge[] = []
  let rejected: string[] = []
  let total = 0

  const push = (phase: GraphFrame['phase'], codeLine: number, note: string, details: Partial<GraphFrame> = {}) => {
    frames.push({
      edge: null, active: [], path: [], result: null, visited: [], candidates: [], root: null,
      ...details,
      phase, codeLine, note, order, rejected, total,
      accepted: accepted.map(({ id }) => id),
      components: sets.groups(),
    })
  }

  push('setup', LINE.setup, 'Put every vertex in its own set. Two vertices in the same set are already connected by accepted edges.')

  const sorted = sortEdges(edges)
  order = sorted.map(({ id }) => id)
  const tied = sorted.some((edge, i) => i > 0 && edge.weight === sorted[i - 1].weight)
  push('sort', LINE.sort, edges.length === 0
    ? 'There are no edges to sort.'
    : `Sort the edges from lightest to heaviest. ${tied ? 'Edges with equal weights keep their original order, so the result is repeatable.' : 'Each edge is then considered once, in this order.'}`)

  for (const edge of sorted) {
    const { from, to } = edge
    const [a, b] = [sets.find(from), sets.find(to)]
    const setOf = (root: string) => formatSet(sets.groups().find((group) => group.includes(root))!)
    const active = [from, to]

    push('consider', LINE.consider, a === b
      ? `Consider ${describeEdge(edge)}. ${from} and ${to} are both in set ${a}, ${setOf(a)}.`
      : `Consider ${describeEdge(edge)}. ${from} is in set ${a}, ${setOf(a)}. ${to} is in set ${b}, ${setOf(b)}.`,
    { edge: edge.id, active })

    if (a === b) {
      // The path only illustrates the decision, which the sets already made.
      const path = findPath(accepted, from, to)
      rejected = [...rejected, edge.id]
      push('reject', LINE.reject,
        `Skip ${edgeName(edge)}. Accepted ${path.length === 1 ? 'edge' : 'edges'} ${path.map(edgeName).join(', ')} already ${path.length === 1 ? 'connects' : 'connect'} ${from} and ${to}, so adding it would form a cycle.`,
        { edge: edge.id, active, path: path.map(({ id }) => id) })
    } else {
      sets.union(a, b)
      accepted = [...accepted, edge]
      const before = total
      total += edge.weight
      const root = sets.find(from)
      push('accept', LINE.accept,
        `Accept ${edgeName(edge)}. Sets ${a} and ${b} merge into set ${root}, ${setOf(root)}. The total goes from ${before} to ${total}.`,
        { edge: edge.id, active })
    }
  }

  const result = { edges: accepted.map(({ id }) => id), total, components: sets.groups() }
  push('done', LINE.done, summarize(accepted.length, total, result.components), { result })
  return frames
}

export const kruskal: GraphAlgorithm = {
  meta: {
    slug: 'kruskal',
    name: 'Kruskal’s Algorithm',
    category: 'Graph Algorithms',
    timeComplexity: 'O(E log E)',
    spaceComplexity: 'O(V + E)',
    description:
      'Takes edges from lightest to heaviest and keeps each one that joins two separate components. This version checks every edge, so you can see each one that would form a cycle.',
  },
  code,
  usesStart: false,
  generate,
}

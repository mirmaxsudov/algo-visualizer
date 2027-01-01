import { lineOf, toLines } from '../searching/code.ts'
import { describeEdge, edgeName, formatSet, sortEdges, summarize } from './graph.ts'
import type { Graph, GraphAlgorithm, GraphFrame } from './types.ts'

const code = toLines(`
visited = {}, accepted = [], total = 0

for each root in [start, ...vertices]:
    if root is visited: continue
    start component at root; visit root

    while an edge has just one visited end:
        candidates = all such edges (full scan)
        edge = min by (weight, edge order)
        accept; total += weight; visit new end

return accepted, total, components
`)

const LINE = {
  setup: lineOf(code, 'visited ='),
  start: lineOf(code, '    start component'),
  loop: lineOf(code, '    while an edge'),
  candidates: lineOf(code, '        candidates ='),
  select: lineOf(code, '        edge ='),
  accept: lineOf(code, '        accept;'),
  done: lineOf(code, 'return'),
}

function generate({ vertices, edges }: Graph, start: string): GraphFrame[] {
  const ids = vertices.map(({ id }) => id)
  if (!ids.includes(start)) throw new Error(`Unknown start vertex "${start}"`)

  const frames: GraphFrame[] = []
  const order = edges.map(({ id }) => id)
  let visited: string[] = []
  let accepted: string[] = []
  let components: string[][] = []
  let total = 0
  let root = start

  const push = (phase: GraphFrame['phase'], codeLine: number, note: string, details: Partial<GraphFrame> = {}) => {
    frames.push({
      edge: null, active: [], candidates: [], result: null, rejected: [], path: [],
      ...details,
      phase, codeLine, note, order, visited, accepted, components, total, root,
    })
  }

  push('setup', LINE.setup, `No vertex is visited yet. ${start} is the chosen starting vertex.`, { active: [start] })

  for (const next of [start, ...ids.filter((id) => id !== start)]) {
    if (visited.includes(next)) continue
    root = next
    visited = [...visited, root]
    components = [...components, [root]]
    push('start', LINE.start, components.length === 1
      ? `Start component 1 at ${root} and mark ${root} visited.`
      : `No candidate edges are left, but some vertices are unvisited. ${root} is the first of them in vertex order, so start component ${components.length} there. No edge is added and the total stays ${total}.`,
    { active: [root] })

    while (true) {
      const crossing = edges.filter(({ from, to }) => visited.includes(from) !== visited.includes(to))
      if (crossing.length === 0) break
      const candidates = crossing.map(({ id }) => id)
      push('candidates', LINE.candidates,
        `Scan all edges. ${crossing.length === 1 ? 'One edge connects' : `${crossing.length} edges connect`} a visited vertex to an unvisited one: ${crossing.map(describeEdge).join(', ')}.`,
        { candidates })

      const edge = sortEdges(crossing)[0]
      const ties = crossing.filter(({ weight }) => weight === edge.weight)
      push('select', LINE.select, crossing.length === 1
        ? `${describeEdge(edge)} is the only candidate, so select it.`
        : ties.length > 1
          ? `${ties.map(edgeName).join(', ')} tie for the lowest weight, ${edge.weight}. ${edgeName(edge)} comes first in edge order, so select it.`
          : `${describeEdge(edge)} has the lowest weight of the ${crossing.length} candidates, so select it.`,
      { candidates, edge: edge.id, active: [edge.from, edge.to] })

      const [known, added] = visited.includes(edge.from) ? [edge.from, edge.to] : [edge.to, edge.from]
      const before = total
      total += edge.weight
      accepted = [...accepted, edge.id]
      visited = [...visited, added]
      components = [...components.slice(0, -1), [...components[components.length - 1], added]]
      push('accept', LINE.accept,
        `Accept ${edgeName(edge)}, going from ${known} to ${added}, and mark ${added} visited. The total goes from ${before} to ${total}.`,
        { edge: edge.id, active: [added] })
    }

    const component = components[components.length - 1]
    const left = ids.length - visited.length
    push('component-done', LINE.loop,
      `No edge connects a visited vertex to an unvisited one, so component ${components.length} is complete: ${formatSet(component)}. ${left === 0 ? 'Every vertex is visited.' : `${left} ${left === 1 ? 'vertex is' : 'vertices are'} still unvisited.`}`)
  }

  const result = { edges: accepted, total, components }
  push('done', LINE.done, summarize(accepted.length, total, components), { result })
  return frames
}

export const prim: GraphAlgorithm = {
  meta: {
    slug: 'prim',
    name: 'Prim’s Algorithm',
    category: 'Graph Algorithms',
    timeComplexity: 'O(V · E)',
    spaceComplexity: 'O(V + E)',
    description:
      'Grows a tree from one vertex by repeatedly adding the lightest edge that reaches a new vertex. This version scans every edge at each step. A priority queue would bring the time down to O(E log V).',
  },
  code,
  usesStart: true,
  generate,
}

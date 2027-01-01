import type { Edge, Graph } from './types.ts'

export const edgeName = ({ from, to }: Edge) => `${from}–${to}`
export const describeEdge = (edge: Edge) => `${edgeName(edge)} (${edge.weight})`
export const formatSet = (vertices: string[]) => `{${vertices.join(', ')}}`

/** Edges by weight. Array sort is stable, so ties keep the graph's edge order. */
export function sortEdges(edges: readonly Edge[]): Edge[] {
  return [...edges].sort((a, b) => a.weight - b.weight)
}

/** The edges joining two vertices inside a forest, or [] if they are not joined. */
export function findPath(forest: readonly Edge[], from: string, to: string): Edge[] {
  const visit = (vertex: string, cameBy: Edge | null): Edge[] | null => {
    if (vertex === to) return []
    for (const edge of forest) {
      if (edge === cameBy || (edge.from !== vertex && edge.to !== vertex)) continue
      const rest = visit(edge.from === vertex ? edge.to : edge.from, edge)
      if (rest) return [edge, ...rest]
    }
    return null
  }
  return visit(from, null) ?? []
}

/** Name the result: a tree needs one component, otherwise it is a forest. */
export function resultName(componentCount: number) {
  return componentCount === 1 ? 'Minimum spanning tree' : 'Minimum spanning forest'
}

export function summarize(edgeCount: number, total: number, components: string[][]) {
  const parts = components.length === 1
    ? 'Every vertex is connected, so this is a minimum spanning tree'
    : `The graph has ${components.length} components, so this is a minimum spanning forest: ${components.map(formatSet).join(', ')}`
  return `Return ${edgeCount} accepted ${edgeCount === 1 ? 'edge' : 'edges'} with total weight ${total}. ${parts}.`
}

/** Replace weights without touching the topology or the original graph. */
export function withWeights(graph: Graph, weights: Readonly<Record<string, number>>): Graph {
  return {
    vertices: graph.vertices,
    edges: graph.edges.map((edge) => ({ ...edge, weight: weights[edge.id] ?? edge.weight })),
  }
}

import type { Edge, GraphPreset, Vertex } from './types.ts'

/** Size of the coordinate space that vertex positions use. */
export const CANVAS = { width: 420, height: 320 }

const vertex = (id: string, x: number, y: number): Vertex => ({ id, x, y })
const edge = (from: string, to: string, weight: number): Edge => ({ id: from + to, from, to, weight })

export const graphPresets: GraphPreset[] = [
  {
    id: 'cycle',
    label: 'Connected graph with a cycle',
    description: 'Five connected vertices with more edges than a tree needs, so some edges are left out.',
    graph: {
      vertices: [vertex('A', 55, 160), vertex('B', 165, 65), vertex('C', 165, 255), vertex('D', 325, 65), vertex('E', 365, 255)],
      edges: [
        edge('A', 'B', 1), edge('B', 'C', 2), edge('A', 'C', 3), edge('C', 'D', 4),
        edge('D', 'E', 5), edge('B', 'D', 6), edge('C', 'E', 7),
      ],
    },
    start: 'E',
  },
  {
    id: 'ties',
    label: 'Equal weights',
    description: 'When weights tie, several different minimum spanning trees can be valid. Edge order decides which one appears here, so the steps are the same every time.',
    graph: {
      vertices: [vertex('A', 110, 65), vertex('B', 310, 65), vertex('C', 310, 255), vertex('D', 110, 255)],
      edges: [edge('A', 'B', 1), edge('B', 'C', 1), edge('C', 'D', 1), edge('D', 'A', 1)],
    },
    start: 'D',
  },
  {
    id: 'disconnected',
    label: 'Disconnected graph',
    description: 'Three separate components, one of them the isolated vertex F. No single tree can reach every vertex, so the result is a forest.',
    graph: {
      vertices: [
        vertex('A', 60, 65), vertex('B', 185, 65), vertex('C', 85, 255),
        vertex('D', 275, 65), vertex('E', 275, 255), vertex('F', 370, 160),
      ],
      edges: [edge('A', 'B', 1), edge('B', 'C', 2), edge('D', 'E', 3)],
    },
    start: 'A',
  },
]

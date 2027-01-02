import { kruskal } from './kruskal.ts'
import { prim } from './prim.ts'
import { topologicalSort } from './topologicalSort.ts'

/** The spanning tree algorithms, which share one weighted graph. */
export const graphAlgorithms = [kruskal, prim]

/** Every page in the section, for the landing page and navigation. */
export const graphGroups = [
  { name: 'Minimum spanning trees', metas: graphAlgorithms.map(({ meta }) => meta) },
  { name: 'Dependency order', metas: [topologicalSort.meta] },
]

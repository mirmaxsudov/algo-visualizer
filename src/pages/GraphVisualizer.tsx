import { kruskal } from '../algorithms/graph/kruskal'
import { prim } from '../algorithms/graph/prim'
import { GraphWorkspace } from '../components/graph/GraphWorkspace'

export function KruskalVisualizer() {
  return <GraphWorkspace algorithm={kruskal} />
}

export function PrimVisualizer() {
  return <GraphWorkspace algorithm={prim} />
}

import { createFileRoute } from '@tanstack/react-router'
import { KruskalVisualizer } from '../../pages/GraphVisualizer'

export const Route = createFileRoute('/graph/kruskal')({
  component: KruskalVisualizer,
})

import { createFileRoute } from '@tanstack/react-router'
import { TopologicalSortVisualizer } from '../../pages/TopologicalSortVisualizer'

export const Route = createFileRoute('/graph/topological-sort')({
  component: TopologicalSortVisualizer,
})

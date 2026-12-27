import { createFileRoute } from '@tanstack/react-router'
import { Visualizer } from '../../pages/Visualizer'

export const Route = createFileRoute('/sorting/selection-sort')({
  component: () => <Visualizer slug="selection-sort" />,
})

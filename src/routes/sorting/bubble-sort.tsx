import { createFileRoute } from '@tanstack/react-router'
import { Visualizer } from '../../pages/Visualizer'

export const Route = createFileRoute('/sorting/bubble-sort')({
  component: () => <Visualizer slug="bubble-sort" />,
})

import { createFileRoute } from '@tanstack/react-router'
import { Visualizer } from '../../pages/Visualizer'

export const Route = createFileRoute('/sorting/insertion-sort')({
  component: () => <Visualizer slug="insertion-sort" />,
})

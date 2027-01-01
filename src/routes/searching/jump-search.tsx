import { createFileRoute } from '@tanstack/react-router'
import { ArraySearchVisualizer } from '../../pages/ArraySearchVisualizer'

export const Route = createFileRoute('/searching/jump-search')({
  component: () => <ArraySearchVisualizer slug="jump-search" />,
})

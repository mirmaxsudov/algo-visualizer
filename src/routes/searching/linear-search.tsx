import { createFileRoute } from '@tanstack/react-router'
import { ArraySearchVisualizer } from '../../pages/ArraySearchVisualizer'

export const Route = createFileRoute('/searching/linear-search')({
  component: () => <ArraySearchVisualizer slug="linear-search" />,
})

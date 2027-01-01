import { createFileRoute } from '@tanstack/react-router'
import { ArraySearchVisualizer } from '../../pages/ArraySearchVisualizer'

export const Route = createFileRoute('/searching/exponential-search')({
  component: () => <ArraySearchVisualizer slug="exponential-search" />,
})

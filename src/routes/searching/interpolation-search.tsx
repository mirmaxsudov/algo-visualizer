import { createFileRoute } from '@tanstack/react-router'
import { ArraySearchVisualizer } from '../../pages/ArraySearchVisualizer'

export const Route = createFileRoute('/searching/interpolation-search')({
  component: () => <ArraySearchVisualizer slug="interpolation-search" />,
})

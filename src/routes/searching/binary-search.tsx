import { createFileRoute } from '@tanstack/react-router'
import { ArraySearchVisualizer } from '../../pages/ArraySearchVisualizer'

export const Route = createFileRoute('/searching/binary-search')({
  component: () => <ArraySearchVisualizer slug="binary-search" />,
})

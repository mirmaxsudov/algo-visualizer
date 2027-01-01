import { createFileRoute } from '@tanstack/react-router'
import { GraphAlgorithms } from '../../pages/GraphAlgorithms'

export const Route = createFileRoute('/graph/')({
  component: GraphAlgorithms,
})

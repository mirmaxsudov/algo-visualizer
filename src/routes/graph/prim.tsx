import { createFileRoute } from '@tanstack/react-router'
import { PrimVisualizer } from '../../pages/GraphVisualizer'

export const Route = createFileRoute('/graph/prim')({
  component: PrimVisualizer,
})

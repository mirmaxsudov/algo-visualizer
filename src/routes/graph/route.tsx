import { createFileRoute } from '@tanstack/react-router'
import { GraphSection } from '../../pages/GraphSection'

export const Route = createFileRoute('/graph')({
  component: GraphSection,
})

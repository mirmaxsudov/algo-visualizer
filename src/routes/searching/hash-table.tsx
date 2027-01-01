import { createFileRoute } from '@tanstack/react-router'
import { HashSearchVisualizer } from '../../pages/HashSearchVisualizer'

export const Route = createFileRoute('/searching/hash-table')({
  component: HashSearchVisualizer,
})

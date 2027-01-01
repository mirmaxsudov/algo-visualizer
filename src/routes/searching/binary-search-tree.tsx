import { createFileRoute } from '@tanstack/react-router'
import { TreeSearchVisualizer } from '../../pages/TreeSearchVisualizer'

export const Route = createFileRoute('/searching/binary-search-tree')({
  component: TreeSearchVisualizer,
})

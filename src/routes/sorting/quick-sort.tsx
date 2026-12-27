import { createFileRoute } from '@tanstack/react-router'
import { QuickSortVisualizer } from '../../components/quicksort/QuickSortVisualizer'

export const Route = createFileRoute('/sorting/quick-sort')({
  component: () => <QuickSortVisualizer />,
})

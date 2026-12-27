import {createFileRoute} from '@tanstack/react-router'
import {MergeSortVisualizer} from '../../pages/MergeSortVisualizer'

export const Route = createFileRoute('/sorting/merge-sort')({
  component: () => <MergeSortVisualizer />,
})

import { createFileRoute } from '@tanstack/react-router'
import { KmpVisualizer } from '../../pages/KmpVisualizer'

export const Route = createFileRoute('/searching/kmp')({
  component: KmpVisualizer,
})

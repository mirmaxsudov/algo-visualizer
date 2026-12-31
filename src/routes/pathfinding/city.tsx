import { createFileRoute } from '@tanstack/react-router'
import { SmartCity } from '../../pages/SmartCity'

export const Route = createFileRoute('/pathfinding/city')({
  component: SmartCity,
})

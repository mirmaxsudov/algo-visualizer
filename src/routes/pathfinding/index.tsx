import { createFileRoute } from '@tanstack/react-router'
import { MazeVisualizer } from '../../pages/MazeVisualizer'

export const Route = createFileRoute('/pathfinding/')({
  component: MazeVisualizer,
})

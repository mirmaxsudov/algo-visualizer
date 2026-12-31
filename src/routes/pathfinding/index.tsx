import { createFileRoute } from '@tanstack/react-router'
import { PathfindingScenarios } from '../../components/pathfinding/PathfindingScenarios'
import { MazeVisualizer } from '../../pages/MazeVisualizer'

export const Route = createFileRoute('/pathfinding/')({
  component: () => <><PathfindingScenarios active="maze" /><MazeVisualizer /></>,
})

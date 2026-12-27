import { aStar } from './aStar.ts'
import { bidirectionalBreadthFirst } from './bidirectionalBreadthFirst.ts'
import { breadthFirst } from './breadthFirst.ts'
import { depthFirst } from './depthFirst.ts'
import { dijkstra } from './dijkstra.ts'
import { greedyBestFirst } from './greedyBestFirst.ts'
import type { PathfindingAlgorithm, Search } from './types.ts'

function algorithm(
  slug: string, name: string, description: string, guarantee: string, run: Search,
  code: string[], lines: PathfindingAlgorithm['lines'], priority = false,
): PathfindingAlgorithm {
  return {
    meta: {
      slug, name, description, category: 'Pathfinding',
      timeComplexity: priority ? 'O((V + E) log V)' : 'O(V + E)',
      spaceComplexity: 'O(V)',
    },
    guarantee, run, code, lines,
  }
}

const costCode = (heuristic: boolean) => [
  'best[start] = 0',
  heuristic ? 'open.push(start, h(start))' : 'open.push(start, 0)',
  'while open is not empty:',
  '  cell, cost = open.popMin()',
  '  if cost != best[cell]: continue',
  '  if cell == goal: return path(cell)',
  '  for next in neighbors(cell):',
  '    costToNext = cost + terrain[next]',
  '    if costToNext < best[next]:',
  '      best[next] = costToNext',
  '      parent[next] = cell',
  heuristic ? '      open.push(next, costToNext + h(next))' : '      open.push(next, costToNext)',
  'return noPath',
]

const costLines = { ready: -1, seed: 1, frontier: 11, visit: 3, backtrack: -1, meet: -1, path: 5, 'no-path': 12 }

export const pathfindingAlgorithms = [
  algorithm(
    'bfs', 'Breadth-First Search',
    'Explores one layer at a time from the start, using a first-in, first-out queue.',
    'Fewest moves. Terrain costs do not affect search order.',
    breadthFirst, [
      'queue = Queue(start)',
      'while queue is not empty:',
      '  cell = queue.popFront()',
      '  if cell == goal: return path(cell)',
      '  for next in unseenNeighbors(cell):',
      '    parent[next] = cell',
      '    queue.push(next)',
      'return noPath',
    ], { ready: -1, seed: 0, frontier: 6, visit: 2, backtrack: -1, meet: -1, path: 3, 'no-path': 7 },
  ),
  algorithm(
    'dfs', 'Depth-First Search',
    'Follows one branch as far as it can, then backtracks to take the next available branch.',
    'Finds a route when one exists. It may take more moves or cost more.',
    depthFirst, [
      'stack.push(start)',
      'while stack is not empty:',
      '  cell = stack.top()',
      '  if cell == goal: return stack',
      '  next = nextUnseenNeighbor(cell)',
      '  if next exists: stack.push(next)',
      '  else: stack.pop()',
      'return noPath',
    ], { ready: -1, seed: 0, frontier: 5, visit: 2, backtrack: 6, meet: -1, path: 3, 'no-path': 7 },
  ),
  algorithm(
    'dijkstra', 'Dijkstra',
    'Expands the cell with the lowest known cost from the start. Entering a cell adds its terrain cost.',
    'Lowest total terrain cost.',
    dijkstra, costCode(false), costLines, true,
  ),
  algorithm(
    'astar', 'A*',
    'Adds Manhattan distance to the cost so far. The estimate counts horizontal and vertical moves to the goal.',
    'Lowest total terrain cost.',
    aStar, costCode(true), costLines, true,
  ),
  algorithm(
    'bidirectional-bfs', 'Bidirectional BFS',
    'Alternates complete search layers from the start and the goal, then joins the two paths where they meet.',
    'Fewest moves. Terrain costs do not affect search order.',
    bidirectionalBreadthFirst, [
      'startWave, goalWave = [start], [goal]',
      'while both waves have cells:',
      '  for wave in [startWave, goalWave]:',
      '    for cell in wave.currentLayer:',
      '      add unseen neighbors to nextLayer',
      '    meeting = closest shared cell',
      '    if meeting exists: return joinedPath',
      'return noPath',
    ], { ready: -1, seed: 0, frontier: 4, visit: 3, backtrack: -1, meet: 5, path: 6, 'no-path': 7 },
  ),
  algorithm(
    'greedy', 'Greedy Best-First Search',
    'Expands the cell that appears closest to the goal by Manhattan distance, regardless of the cost so far.',
    'Finds a route when one exists. It may take more moves or cost more.',
    greedyBestFirst, [
      'open.push(start, h(start))',
      'while open is not empty:',
      '  cell = open.popMin()',
      '  if cell == goal: return path(cell)',
      '  for next in unseenNeighbors(cell):',
      '    parent[next] = cell',
      '    open.push(next, h(next))',
      'return noPath',
    ], { ready: -1, seed: 0, frontier: 6, visit: 2, backtrack: -1, meet: -1, path: 3, 'no-path': 7 }, true,
  ),
]

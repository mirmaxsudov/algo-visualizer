import { hasOpenEndpoints, manhattan, neighbors } from './board.ts'
import { PriorityQueue } from './priorityQueue.ts'
import { pathTo, traceSearch } from './trace.ts'
import type { Search } from './types.ts'

export const greedyBestFirst: Search = (board) => {
  const trace = traceSearch(board)
  if (!hasOpenEndpoints(board)) return trace.finish(null)
  const queue = new PriorityQueue()
  const seen = new Set([board.start])
  const parent = new Map<number, number>()
  queue.push(board.start, 0, manhattan(board, board.start, board.goal))
  trace.seed(board.start)

  while (queue.size) {
    const { cell, cost: depth } = queue.pop()
    trace.visit(cell, depth)
    if (cell === board.goal) return trace.finish(pathTo(parent, cell))

    for (const next of neighbors(board, cell)) {
      if (seen.has(next)) continue
      seen.add(next)
      parent.set(next, cell)
      queue.push(next, depth + 1, manhattan(board, next, board.goal))
      trace.frontier(next, depth + 1)
    }
  }
  return trace.finish(null)
}

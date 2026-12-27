import { hasOpenEndpoints, neighbors } from './board.ts'
import { PriorityQueue } from './priorityQueue.ts'
import { pathTo, traceSearch } from './trace.ts'
import type { Board, Search } from './types.ts'

/** Uniform-cost and A* differ only by their remaining-cost estimate. */
export function lowestCost(estimate: (board: Board, cell: number) => number): Search {
  return (board) => {
    const trace = traceSearch(board)
    if (!hasOpenEndpoints(board)) return trace.finish(null)
    const queue = new PriorityQueue()
    const best = new Map([[board.start, 0]])
    const parent = new Map<number, number>()
    queue.push(board.start, 0, estimate(board, board.start))
    trace.seed(board.start)

    while (queue.size) {
      const { cell, cost } = queue.pop()
      if (cost !== best.get(cell)) continue
      trace.visit(cell, cost)
      if (cell === board.goal) return trace.finish(pathTo(parent, cell))

      for (const next of neighbors(board, cell)) {
        const candidate = cost + board.terrain[next]
        if (candidate >= (best.get(next) ?? Infinity)) continue
        best.set(next, candidate)
        parent.set(next, cell)
        queue.push(next, candidate, candidate + estimate(board, next))
        trace.frontier(next, candidate)
      }
    }
    return trace.finish(null)
  }
}

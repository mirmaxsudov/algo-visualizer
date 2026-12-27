import { hasOpenEndpoints, neighbors } from './board.ts'
import { pathTo, traceSearch } from './trace.ts'
import type { Search } from './types.ts'

export const breadthFirst: Search = (board) => {
  const trace = traceSearch(board)
  if (!hasOpenEndpoints(board)) return trace.finish(null)
  const parent = new Map<number, number>()
  const depth = new Map([[board.start, 0]])
  const queue = [board.start]
  trace.seed(board.start)

  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head]
    const distance = depth.get(cell)!
    trace.visit(cell, distance)
    if (cell === board.goal) return trace.finish(pathTo(parent, cell))

    for (const next of neighbors(board, cell)) {
      if (depth.has(next)) continue
      parent.set(next, cell)
      depth.set(next, distance + 1)
      queue.push(next)
      trace.frontier(next, distance + 1)
    }
  }
  return trace.finish(null)
}

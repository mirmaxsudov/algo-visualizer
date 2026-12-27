import { hasOpenEndpoints, neighbors } from './board.ts'
import { traceSearch } from './trace.ts'
import type { Search } from './types.ts'

export const depthFirst: Search = (board) => {
  const trace = traceSearch(board)
  if (!hasOpenEndpoints(board)) return trace.finish(null)
  const seen = new Set<number>()
  const stack: { cell: number; neighbors: Iterator<number> }[] = []

  function enter(cell: number) {
    if (stack.length === 0) trace.seed(cell)
    else trace.frontier(cell, stack.length)
    trace.visit(cell, stack.length)
    seen.add(cell)
    stack.push({ cell, neighbors: neighbors(board, cell).values() })
  }

  enter(board.start)
  while (stack.length) {
    const current = stack[stack.length - 1]
    if (current.cell === board.goal) return trace.finish(stack.map(({ cell }) => cell))

    const next = current.neighbors.next()
    if (next.done) {
      stack.pop()
      trace.backtrack(current.cell, stack.at(-1)?.cell ?? null)
    } else if (!seen.has(next.value)) {
      enter(next.value)
    }
  }
  return trace.finish(null)
}

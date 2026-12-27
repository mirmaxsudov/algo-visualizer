import { hasOpenEndpoints, neighbors } from './board.ts'
import { pathTo, traceSearch } from './trace.ts'
import type { Search, SearchSide } from './types.ts'

function wave(origin: number, side: SearchSide) {
  return {
    side,
    layer: [origin],
    depth: new Map([[origin, 0]]),
    parent: new Map<number, number>(),
  }
}

export const bidirectionalBreadthFirst: Search = (board) => {
  const trace = traceSearch(board)
  if (!hasOpenEndpoints(board)) return trace.finish(null)
  const fromStart = wave(board.start, 'start')
  const fromGoal = wave(board.goal, 'goal')
  trace.seed(board.start)
  if (board.start === board.goal) {
    trace.visit(board.start, 0)
    return trace.finish([board.start])
  }
  trace.seed(board.goal, 'goal')

  function expand(active: ReturnType<typeof wave>, other: ReturnType<typeof wave>) {
    let meeting: number | undefined
    let bestDistance = Infinity
    const nextLayer: number[] = []

    // Finish this layer before selecting a meeting point.
    for (const cell of active.layer) {
      const depth = active.depth.get(cell)!
      trace.visit(cell, depth, active.side)
      for (const next of neighbors(board, cell)) {
        if (active.depth.has(next)) continue
        active.parent.set(next, cell)
        active.depth.set(next, depth + 1)
        nextLayer.push(next)
        trace.frontier(next, depth + 1, active.side)

        const otherDepth = other.depth.get(next)
        if (otherDepth !== undefined && depth + 1 + otherDepth < bestDistance) {
          bestDistance = depth + 1 + otherDepth
          meeting = next
        }
      }
    }
    active.layer = nextLayer
    return meeting
  }

  while (fromStart.layer.length && fromGoal.layer.length) {
    const meeting = expand(fromStart, fromGoal) ?? expand(fromGoal, fromStart)
    if (meeting !== undefined) {
      trace.meet(meeting)
      const first = pathTo(fromStart.parent, meeting)
      const last = pathTo(fromGoal.parent, meeting).reverse()
      return trace.finish(first.concat(last.slice(1)))
    }
  }
  return trace.finish(null)
}

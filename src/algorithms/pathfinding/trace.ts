import type { Board, SearchRun, SearchSide, TraceEvent } from './types.ts'

export function traceSearch(board: Board) {
  const events: TraceEvent[] = [{ kind: 'ready' }]
  const visited = new Set<number>()

  return {
    seed(cell: number, side: SearchSide = 'start') {
      events.push({ kind: 'seed', cell, side, distance: 0 })
    },
    frontier(cell: number, distance: number, side: SearchSide = 'start') {
      events.push({ kind: 'frontier', cell, side, distance })
    },
    visit(cell: number, distance: number, side: SearchSide = 'start') {
      visited.add(cell)
      events.push({ kind: 'visit', cell, side, distance })
    },
    backtrack(from: number, to: number | null) {
      events.push({ kind: 'backtrack', from, to })
    },
    meet(cell: number) {
      events.push({ kind: 'meet', cell })
    },
    finish(path: number[] | null): SearchRun {
      const pathCost = path && path.slice(1).reduce((cost, cell) => cost + board.terrain[cell], 0)
      if (path && pathCost !== null) {
        events.push({ kind: 'path', path: Object.freeze(path), cost: pathCost })
      } else {
        events.push({ kind: 'no-path' })
      }
      return {
        events,
        path,
        metrics: {
          uniqueVisits: visited.size,
          stepCount: events.length - 1,
          pathLength: path ? path.length - 1 : null,
          pathCost,
          found: path !== null,
        },
      }
    },
  }
}

export function pathTo(parent: ReadonlyMap<number, number>, cell: number): number[] {
  const path = [cell]
  for (let previous = parent.get(cell); previous !== undefined; previous = parent.get(previous)) {
    path.push(previous)
  }
  return path.reverse()
}

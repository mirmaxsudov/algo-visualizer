import type { TraceEvent } from './types.ts'

export type CellPhase = 'frontier' | 'frontier-goal' | 'visited' | 'visited-goal' | 'path'

/** Projection from the trace prefix keeps seeking and undo independent of playback history. */
export function replayTrace(events: readonly TraceEvent[], index: number) {
  const cells = new Map<number, CellPhase>()
  const visited = new Set<number>()
  let current: number | null = null
  let expansionDistance: number | null = null
  for (let step = 1; step <= index; step++) {
    const event = events[step]
    switch (event.kind) {
      case 'seed':
      case 'frontier':
        if (!visited.has(event.cell)) {
          cells.set(event.cell, event.side === 'goal' ? 'frontier-goal' : 'frontier')
        }
        break
      case 'visit':
        current = event.cell
        expansionDistance = event.distance
        visited.add(event.cell)
        cells.set(event.cell, event.side === 'goal' ? 'visited-goal' : 'visited')
        break
      case 'meet':
        current = event.cell
        expansionDistance = null
        break
      case 'backtrack':
        current = event.to
        expansionDistance = null
        break
      case 'path':
        for (const cell of event.path) cells.set(cell, 'path')
        current = null
        expansionDistance = null
        break
      case 'no-path':
        current = null
        expansionDistance = null
        break
    }
  }
  let frontierSize = 0
  for (const phase of cells.values()) {
    if (phase === 'frontier' || phase === 'frontier-goal') frontierSize++
  }
  return { cells, current, expansionDistance, uniqueVisits: visited.size, frontierSize }
}

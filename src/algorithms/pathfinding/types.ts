import type { AlgorithmMeta } from '../../engine/types'

/** Cell IDs are row-major. Terrain 0 is a wall; other values are entry costs. */
export type Terrain = 0 | 1 | 3 | 5

export interface Board {
  readonly rows: number
  readonly columns: number
  readonly terrain: readonly Terrain[]
  readonly start: number
  readonly goal: number
}

export type SearchSide = 'start' | 'goal'
export type TraceEvent =
  | { kind: 'ready' }
  | { kind: 'seed' | 'frontier' | 'visit'; cell: number; side: SearchSide; distance: number }
  | { kind: 'backtrack'; from: number; to: number | null }
  | { kind: 'meet'; cell: number }
  | { kind: 'path'; path: readonly number[]; cost: number }
  | { kind: 'no-path' }

export interface SearchMetrics {
  readonly uniqueVisits: number
  readonly stepCount: number
  readonly pathLength: number | null
  readonly pathCost: number | null
  readonly found: boolean
}

export interface SearchRun {
  readonly events: TraceEvent[]
  readonly path: readonly number[] | null
  readonly metrics: SearchMetrics
}

export type Search = (board: Board) => SearchRun

export interface PathfindingAlgorithm {
  meta: AlgorithmMeta
  guarantee: string
  code: string[]
  lines: Record<TraceEvent['kind'], number>
  run: Search
}

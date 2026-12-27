import type { AlgorithmMeta } from '../../engine/types'

/** Per-index visual state within a single sorting step. */
export type BarState = 'compare' | 'swap' | 'pivot'

/**
 * A single frame of a sorting visualization: a full snapshot of the array
 * plus what the algorithm is "thinking" at that moment. The UI renders one
 * of these at a time; it never runs the algorithm itself.
 */
export interface SortStep {
  /** Full array snapshot at this step. */
  array: number[]
  /** Transient highlights for this step, keyed by array index. */
  highlights: Record<number, BarState>
  /** Indices that are now in their final sorted position. */
  sorted: number[]
  /** 0-based line in `SortAlgorithm.code` to highlight, or -1 for none. */
  codeLine: number
  /** Human-readable narration of what just happened. */
  note: string
  /** Cumulative count of element comparisons up to and including this step. */
  comparisons: number
  /** Cumulative count of array writes (a swap counts as two) up to this step. */
  writes: number
  /** Named index pointers to annotate under the bars, e.g. {3: 'i', 7: 'j'}. */
  pointers?: Record<number, string>
}

/** A sorting algorithm: metadata, its displayed source, and a step generator. */
export interface SortAlgorithm {
  meta: AlgorithmMeta
  /** Source lines shown in the code panel; indices match `SortStep.codeLine`. */
  code: string[]
  /** Pure function: input array -> ordered list of visualization steps. */
  generate: (input: number[]) => SortStep[]
}

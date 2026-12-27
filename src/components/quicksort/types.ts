/**
 * Quick-sort-specific step model. Richer than the generic `SortStep`
 * (src/algorithms/sorting/types.ts) because Quick Sort's story is about the
 * things a flat array of bars can't show on its own: the active sub-array
 * window, the pivot, the i/j partition pointers, which side of the pivot each
 * element has landed on, and the recursion that splits the work.
 *
 * A frame is a pure snapshot — the canvas renders one at a time and never runs
 * the algorithm itself.
 */

/** How an index within the active range relates to the pivot so far. */
export type Region = 'smaller' | 'larger' | 'unscanned'

/** A single recursive call `quickSort(a, lo, hi)`, for the call-stack panel. */
export interface Frame {
  lo: number
  hi: number
  /** Recursion depth, 0 for the initial call. Used to indent the panel. */
  depth: number
}

export interface QuickSortStep {
  /** Full array snapshot at this step. */
  array: number[]
  /** 0-based line in `quickSort.code` to highlight, or -1 for none. */
  codeLine: number
  /** Human-readable narration of what just happened. */
  note: string
  /** Cumulative element comparisons up to and including this step. */
  comparisons: number
  /** Cumulative array writes (a swap counts as two) up to this step. */
  writes: number
  /** Indices now locked in their final sorted position. */
  sorted: number[]
  /** The sub-array currently being partitioned, or null outside partition. */
  range: { lo: number; hi: number } | null
  /** Index of the current pivot, or null when none is active. */
  pivotIndex: number | null
  /** Boundary of the "smaller" region (next slot a small element swaps into). */
  i: number | null
  /** Scan pointer walking the range, or null when not scanning. */
  j: number | null
  /** Per-index partition classification within the active range. */
  regions: Record<number, Region>
  /** Pending/active recursive frames, deepest last. */
  callStack: Frame[]
  /** Indices exchanged this step, so the canvas can animate the crossover. */
  swap?: [number, number]
}

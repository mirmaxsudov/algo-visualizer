/**
 * The recursion tree for a Quick Sort run. Quick Sort's call graph is a binary
 * tree: each `quickSort(lo, hi)` partitions around a pivot, then recurses on the
 * left and right sub-arrays. We precompute the whole tree once per input by
 * simulating the same Lomuto partition the step generator uses, so every node
 * knows its pivot value and the pivot's final resting index.
 *
 * Node identity is `"lo:hi"` — ranges are unique within a Quick Sort recursion
 * (partition yields disjoint sub-ranges), so this lines up 1:1 with the
 * `callStack` frames on each `QuickSortStep`.
 */
export interface TreeNode {
  /** Stable id, `"lo:hi"`. Matches call-stack frames. */
  id: string
  lo: number
  hi: number
  /** Recursion depth; root is 0. */
  depth: number
  /** True when the range is a single element (a recursion leaf). */
  leaf: boolean
  /** The pivot value chosen for this call. */
  pivotValue: number
  /** The pivot's final (sorted) index after partitioning. */
  pivotIndex: number
  /** Left then right sub-call; empty sides are omitted. */
  children: TreeNode[]
}

/**
 * Build the full recursion tree for `input`. Returns null for an empty array.
 * Mirrors the Lomuto logic in generate.ts so pivots match the animation.
 */
export function buildTree(input: number[]): TreeNode | null {
  const a = [...input]

  const rec = (lo: number, hi: number, depth: number): TreeNode | null => {
    if (lo > hi) return null
    const id = `${lo}:${hi}`
    if (lo === hi) {
      return {
        id,
        lo,
        hi,
        depth,
        leaf: true,
        pivotValue: a[lo],
        pivotIndex: lo,
        children: [],
      }
    }

    const pivotValue = a[hi]
    let i = lo
    for (let j = lo; j < hi; j++) {
      if (a[j] < pivotValue) {
        ;[a[i], a[j]] = [a[j], a[i]]
        i++
      }
    }
    ;[a[i], a[hi]] = [a[hi], a[i]]
    const p = i

    const children: TreeNode[] = []
    const left = rec(lo, p - 1, depth + 1)
    if (left) children.push(left)
    const right = rec(p + 1, hi, depth + 1)
    if (right) children.push(right)

    return { id, lo, hi, depth, leaf: false, pivotValue, pivotIndex: p, children }
  }

  return rec(0, input.length - 1, 0)
}

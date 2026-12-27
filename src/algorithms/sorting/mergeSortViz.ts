import type {AlgorithmMeta} from '../../engine/types'
import {mergeSort} from './mergeSort'

/**
 * A node in the merge-sort recursion tree. The structure is fully determined by
 * the input length; the `*Step` fields are annotated by the generator so the UI
 * can tell, for the step the user is currently viewing, whether a node is yet
 * visible, mid-merge, or already merged.
 */
export interface MergeNode {
  /** Stable id, `${lo}-${hi}`. */
  id: string
  /** Range covered by this node: [lo, hi). */
  lo: number
  hi: number
  /** Depth from the root (root = 0). */
  depth: number
  left: MergeNode | null
  right: MergeNode | null
  /** Step index at which this node first appears (root = 0). */
  enterStep: number
  /** Step index at which this node's own merge begins, or -1 for a leaf. */
  mergeStartStep: number
  /** Step index at which this node's merge completes, or -1 for a leaf. */
  mergeEndStep: number
}

/** What the algorithm is doing in a given step. */
export type MergePhase =
  | 'intro'
  | 'split'
  | 'compare'
  | 'write'
  | 'merged'
  | 'done'

/**
 * A single frame of the merge-sort visualization: a full array snapshot plus
 * everything needed to render the recursion tree, the bar chart, and the merge
 * buffer. The UI only ever renders one of these — it never runs the algorithm.
 */
export interface MergeStep {
  /** Full array snapshot at this step (overwritten in place as merges write). */
  array: number[]
  phase: MergePhase
  /** Id of the node currently being split or merged, or null. */
  activeId: string | null
  /** Active range [lo, hi) for split/merge phases. */
  lo: number
  hi: number
  /** Split point of the active merge, or -1 when not merging. */
  mid: number
  /** Snapshot of the left source run (the two sorted halves feeding a merge). */
  left: number[]
  /** Snapshot of the right source run. */
  right: number[]
  /** 0-based pointer into `left`, or -1. */
  li: number
  /** 0-based pointer into `right`, or -1. */
  rj: number
  /** Output buffer for the active merge, length hi-lo; null = not yet filled. */
  out: (number | null)[]
  /** Absolute array index being written next (k), or -1. */
  k: number
  comparisons: number
  writes: number
  note: string
  /** 0-based line in `mergeSortCode` to highlight, or -1. */
  codeLine: number
}

/** Source shown in the code panel; indices match `MergeStep.codeLine`. */
export const mergeSortCode = [
  'function mergeSort(a, lo, hi) {',
  '  if (hi - lo <= 1) return',
  '  const mid = (lo + hi) >> 1',
  '  mergeSort(a, lo, mid)',
  '  mergeSort(a, mid, hi)',
  '  merge(a, lo, mid, hi)',
  '}',
  'function merge(a, lo, mid, hi) {',
  '  const L = a.slice(lo, mid), R = a.slice(mid, hi)',
  '  let i = 0, j = 0, k = lo',
  '  while (k < hi) {',
  '    if (j >= R.length || (i < L.length && L[i] <= R[j]))',
  '      a[k++] = L[i++]',
  '    else a[k++] = R[j++]',
  '  }',
  '}',
]

/** Metadata reused from the plain merge-sort entry so the two stay in sync. */
export const mergeSortMeta: AlgorithmMeta = mergeSort.meta

/** Build the (step-agnostic) recursion tree for an array of length n. */
function buildNode(lo: number, hi: number, depth: number): MergeNode {
  const node: MergeNode = {
    id: `${lo}-${hi}`,
    lo,
    hi,
    depth,
    left: null,
    right: null,
    enterStep: 0,
    mergeStartStep: -1,
    mergeEndStep: -1,
  }
  if (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    node.left = buildNode(lo, mid, depth + 1)
    node.right = buildNode(mid, hi, depth + 1)
  }
  return node
}

export interface MergeSortViz {
  tree: MergeNode
  steps: MergeStep[]
}

/**
 * Top-down merge-sort step generator. Splits the array recursively (pre-order),
 * then merges sorted halves back (post-order). Produces one tree + a flat step
 * list; tree nodes are annotated with the step indices at which they appear and
 * finish merging so the view can colour them per step.
 */
export function generateMergeSortViz(input: number[]): MergeSortViz {
  const a = [...input]
  const n = a.length
  const tree = buildNode(0, n, 0)
  const steps: MergeStep[] = []
  let comparisons = 0
  let writes = 0

  const push = (step: Partial<MergeStep> & { phase: MergePhase; note: string; codeLine: number }) => {
    steps.push({
      array: [...a],
      activeId: null,
      lo: 0,
      hi: n,
      mid: -1,
      left: [],
      right: [],
      li: -1,
      rj: -1,
      out: [],
      k: -1,
      comparisons,
      writes,
      ...step,
    })
  }

  // Merge the two sorted runs [lo, mid) and [mid, hi) back into `a`, emitting a
  // compare + write step for every output slot.
  const merge = (node: MergeNode) => {
    const {lo, hi} = node
    const mid = (lo + hi) >> 1
    const L = a.slice(lo, mid)
    const R = a.slice(mid, hi)
    const out: (number | null)[] = Array.from({length: hi - lo}, () => null)
    node.mergeStartStep = steps.length
    let i = 0
    let j = 0
    let k = lo

    while (k < hi) {
      const leftLeft = i < L.length
      const rightLeft = j < R.length
      if (leftLeft && rightLeft) comparisons++
      const takeLeft = !rightLeft || (leftLeft && L[i] <= R[j])
      const value = takeLeft ? L[i] : R[j]

      push({
        phase: 'compare',
        activeId: node.id,
        lo,
        hi,
        mid,
        left: L,
        right: R,
        li: leftLeft ? i : -1,
        rj: rightLeft ? j : -1,
        out: [...out],
        k,
        codeLine: 11,
        note: rightLeft && leftLeft
          ? `Compare left ${L[i]} vs right ${R[j]} → take ${value}.`
          : `Only ${takeLeft ? 'left' : 'right'} left → take ${value}.`,
      })

      out[k - lo] = value
      a[k] = value
      writes++
      if (takeLeft) i++
      else j++

      push({
        phase: 'write',
        activeId: node.id,
        lo,
        hi,
        mid,
        left: L,
        right: R,
        li: takeLeft ? i : -1,
        rj: takeLeft ? -1 : j,
        out: [...out],
        k: k + 1 < hi ? k + 1 : -1,
        codeLine: takeLeft ? 12 : 13,
        note: `Write ${value} into position ${k}.`,
      })
      k++
    }

    node.mergeEndStep = steps.length
    push({
      phase: 'merged',
      activeId: node.id,
      lo,
      hi,
      mid,
      out: [...out],
      codeLine: 10,
      note: `Merged [${lo}, ${hi}) — ${hi - lo} elements now sorted.`,
    })
  }

  const sort = (node: MergeNode) => {
    if (!node.left || !node.right) return
    push({
      phase: 'split',
      activeId: node.id,
      lo: node.lo,
      hi: node.hi,
      mid: (node.lo + node.hi) >> 1,
      codeLine: 2,
      note: `Split [${node.lo}, ${node.hi}) into [${node.left.lo}, ${node.left.hi}) and [${node.right.lo}, ${node.right.hi}).`,
    })
    // Both halves become visible on this split step.
    node.left.enterStep = steps.length - 1
    node.right.enterStep = steps.length - 1
    sort(node.left)
    sort(node.right)
    merge(node)
  }

  push({
    phase: 'intro',
    activeId: tree.id,
    codeLine: 0,
    note: `Starting merge sort on ${n} elements.`,
  })
  sort(tree)
  push({
    phase: 'done',
    codeLine: 6,
    note: 'Array is fully sorted.',
  })

  return {tree, steps}
}

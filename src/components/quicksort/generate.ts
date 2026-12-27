import type { Frame, QuickSortStep, Region } from './types'

/**
 * Quick sort step generator (Lomuto partition, last element as pivot). Mirrors
 * the comparison / write accounting of the generic generator in
 * src/algorithms/sorting/quickSort.ts so the metric tiles read identically, but
 * emits the richer `QuickSortStep` the canvas needs: active range, pivot, i/j
 * pointers, per-index partition regions, and an explicit recursion call stack.
 *
 * Code-line indices refer to `quickSort.code` (src/algorithms/sorting/quickSort.ts).
 */
export function generate(input: number[]): QuickSortStep[] {
  const a = [...input]
  const n = a.length
  const steps: QuickSortStep[] = []
  const sorted: number[] = []
  const stack: Frame[] = []
  let comparisons = 0
  let writes = 0

  /** Classify every index inside [lo, hi) relative to the pivot scan. */
  const buildRegions = (lo: number, hi: number, i: number, j: number) => {
    const regions: Record<number, Region> = {}
    for (let k = lo; k < hi; k++) {
      if (k < i) regions[k] = 'smaller'
      else if (k < j) regions[k] = 'larger'
      else regions[k] = 'unscanned'
    }
    return regions
  }

  const push = (
    partial: Pick<QuickSortStep, 'codeLine' | 'note'> &
      Partial<QuickSortStep>,
  ) => {
    steps.push({
      array: [...a],
      sorted: [...sorted],
      comparisons,
      writes,
      range: null,
      pivotIndex: null,
      i: null,
      j: null,
      regions: {},
      callStack: stack.map((f) => ({ ...f })),
      ...partial,
    })
  }

  const swap = (x: number, y: number) => {
    ;[a[x], a[y]] = [a[y], a[x]]
    writes += 2
  }

  const partition = (lo: number, hi: number): number => {
    const range = { lo, hi }
    const pivot = a[hi]
    let i = lo

    push({
      codeLine: 7,
      note: `Pivot is ${pivot} (last element of [${lo}..${hi}]).`,
      range,
      pivotIndex: hi,
      i,
      regions: buildRegions(lo, hi, i, lo),
    })

    for (let j = lo; j < hi; j++) {
      comparisons++
      push({
        codeLine: 10,
        note: `Compare ${a[j]} with pivot ${pivot}.`,
        range,
        pivotIndex: hi,
        i,
        j,
        regions: buildRegions(lo, hi, i, j),
      })

      if (a[j] < pivot) {
        if (i !== j) {
          swap(i, j)
          push({
            codeLine: 10,
            note: `${a[i]} < ${pivot} — swap into the "smaller" region.`,
            range,
            pivotIndex: hi,
            i,
            j,
            regions: buildRegions(lo, hi, i + 1, j + 1),
            swap: [i, j],
          })
        }
        i++
      }
    }

    swap(i, hi)
    sorted.push(i)
    push({
      codeLine: 12,
      note: `Place pivot ${a[i]} at its final index ${i}.`,
      range,
      pivotIndex: i,
      i,
      regions: buildRegions(lo, hi, i, hi),
      swap: i !== hi ? [i, hi] : undefined,
    })
    return i
  }

  const sort = (lo: number, hi: number, depth: number) => {
    if (lo > hi) return
    if (lo === hi) {
      sorted.push(lo)
      push({
        codeLine: 1,
        note: `Single element [${lo}] — already in place.`,
      })
      return
    }

    stack.push({ lo, hi, depth })
    push({
      codeLine: 2,
      note: `Partition sub-array [${lo}..${hi}].`,
      range: { lo, hi },
    })

    const p = partition(lo, hi)

    push({
      codeLine: 3,
      note: `Recurse left on [${lo}..${p - 1}].`,
      range: { lo, hi },
    })
    sort(lo, p - 1, depth + 1)

    push({
      codeLine: 4,
      note: `Recurse right on [${p + 1}..${hi}].`,
      range: { lo, hi },
    })
    sort(p + 1, hi, depth + 1)

    stack.pop()
  }

  push({ codeLine: 0, note: `Starting quick sort on ${n} elements.` })
  sort(0, n - 1, 0)
  push({ codeLine: 5, note: 'Array is fully sorted.' })
  return steps
}

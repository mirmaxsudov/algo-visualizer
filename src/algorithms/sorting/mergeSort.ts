import type {SortAlgorithm, SortStep} from './types'

const code = [
  'function mergeSort(a, lo, hi) {',
  '  if (hi - lo <= 1) return;',
  '  const mid = (lo + hi) >> 1;',
  '  mergeSort(a, lo, mid);',
  '  mergeSort(a, mid, hi);',
  '  merge(a, lo, mid, hi);',
  '}',
  'function merge(a, lo, mid, hi) {',
  '  const tmp = a.slice(lo, hi);',
  '  let i = 0, j = mid - lo, k = lo;',
  '  while (k < hi) {',
  '    if (j >= hi - lo || (i < mid - lo && tmp[i] <= tmp[j]))',
  '      a[k++] = tmp[i++];',
  '    else a[k++] = tmp[j++];',
  '  }',
  '}',
]

/**
 * Top-down merge sort step generator. Recursively splits the array, then
 * merges sorted halves back in place. Write-backs reuse the "swap" highlight.
 */
function generate(input: number[]): SortStep[] {
  const a = [...input]
  const n = a.length
  const steps: SortStep[] = []
  let comparisons = 0
  let writes = 0

  const push = (
    highlights: SortStep['highlights'],
    codeLine: number,
    note: string,
    pointers?: SortStep['pointers'],
  ) => {
    steps.push({
      array: [...a],
      highlights,
      sorted: [],
      codeLine,
      note,
      comparisons,
      writes,
      pointers,
    })
  }

  // Merge the two sorted runs [lo, mid) and [mid, hi) back into a.
  const merge = (lo: number, mid: number, hi: number) => {
    const tmp = a.slice(lo, hi)
    let i = 0
    let j = mid - lo
    let k = lo
    push({}, 8, `Merge [${lo}, ${hi}) — two sorted halves.`)

    while (k < hi) {
      const bothLeft = i < mid - lo
      const bothRight = j < hi - lo
      if (bothLeft && bothRight) comparisons++
      const takeLeft = !bothRight || (bothLeft && tmp[i] <= tmp[j])
      const from = lo + (takeLeft ? i : j)
      push({[from]: 'compare', [k]: 'pivot'}, 11, `Pick ${takeLeft ? tmp[i] : tmp[j]} into position ${k}.`, {[k]: 'k'})
      a[k] = takeLeft ? tmp[i++] : tmp[j++]
      writes++
      push({[k]: 'swap'}, 12, `Wrote ${a[k]} to position ${k}.`, {[k]: 'k'})
      k++
    }
  }

  const sort = (lo: number, hi: number) => {
    if (hi - lo <= 1) return
    const mid = (lo + hi) >> 1
    push({[lo]: 'pivot', [hi - 1]: 'pivot'}, 2, `Split [${lo}, ${hi}) at ${mid}.`)
    sort(lo, mid)
    sort(mid, hi)
    merge(lo, mid, hi)
  }

  push({}, 0, `Starting merge sort on ${n} elements.`)
  sort(0, n)
  push({}, 6, 'Array is fully sorted.')
  // Mark everything sorted on the final frame.
  steps[steps.length - 1].sorted = Array.from({length: n}, (_, k) => k)
  return steps
}

export const mergeSort: SortAlgorithm = {
  meta: {
    slug: 'merge-sort',
    name: 'Merge Sort',
    category: 'Sorting',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(n)',
    description:
      'Divides the array in half, sorts each half recursively, then merges the two sorted halves. Guarantees O(n log n) in all cases and is stable, at the cost of O(n) extra space.',
  },
  code,
  generate,
}

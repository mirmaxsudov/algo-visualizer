import type {SortAlgorithm, SortStep} from './types'

const code = [
  'function quickSort(a, lo, hi) {',
  '  if (lo >= hi) return;',
  '  const p = partition(a, lo, hi);',
  '  quickSort(a, lo, p - 1);',
  '  quickSort(a, p + 1, hi);',
  '}',
  'function partition(a, lo, hi) {',
  '  const pivot = a[hi];',
  '  let i = lo;',
  '  for (let j = lo; j < hi; j++) {',
  '    if (a[j] < pivot) swap(a, i++, j);',
  '  }',
  '  swap(a, i, hi);',
  '  return i;',
  '}',
]

/**
 * Quick sort step generator using Lomuto partitioning with the last element as
 * the pivot. The pivot bar is highlighted with the dedicated "pivot" state.
 */
function generate(input: number[]): SortStep[] {
  const a = [...input]
  const n = a.length
  const steps: SortStep[] = []
  const sorted: number[] = []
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
      sorted: [...sorted],
      codeLine,
      note,
      comparisons,
      writes,
      pointers,
    })
  }

  const swap = (x: number, y: number) => {
    ;[a[x], a[y]] = [a[y], a[x]]
    writes += 2
  }

  const partition = (lo: number, hi: number): number => {
    const pivot = a[hi]
    push({[hi]: 'pivot'}, 7, `Pivot is ${pivot} (last element).`, {[hi]: 'pivot'})
    let i = lo

    for (let j = lo; j < hi; j++) {
      comparisons++
      push({[j]: 'compare', [hi]: 'pivot', [i]: 'swap'}, 10, `Compare ${a[j]} with pivot ${pivot}.`, {[i]: 'i', [j]: 'j', [hi]: 'pivot'})
      if (a[j] < pivot) {
        if (i !== j) {
          push({[i]: 'swap', [j]: 'swap', [hi]: 'pivot'}, 10, `${a[j]} < ${pivot} — swap into the "smaller" region.`, {[i]: 'i', [j]: 'j'})
          swap(i, j)
        }
        i++
      }
    }

    push({[i]: 'swap', [hi]: 'pivot'}, 12, `Place pivot at its final index ${i}.`, {[i]: 'i', [hi]: 'pivot'})
    swap(i, hi)
    sorted.push(i)
    return i
  }

  const sort = (lo: number, hi: number) => {
    if (lo > hi) return
    if (lo === hi) {
      sorted.push(lo)
      return
    }
    const p = partition(lo, hi)
    sort(lo, p - 1)
    sort(p + 1, hi)
  }

  push({}, 0, `Starting quick sort on ${n} elements.`)
  sort(0, n - 1)
  push({}, 4, 'Array is fully sorted.')
  return steps
}

export const quickSort: SortAlgorithm = {
  meta: {
    slug: 'quick-sort',
    name: 'Quick Sort',
    category: 'Sorting',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(log n)',
    description:
      'Picks a pivot, partitions the array so smaller elements come before it and larger ones after, then recurses on each side. Fast in practice with O(n log n) average time, though worst case is O(n²).',
  },
  code,
  generate,
}

import type {SortAlgorithm, SortStep} from './types'

const code = [
  'function heapSort(a) {',
  '  for (let i = (a.length >> 1) - 1; i >= 0; i--)',
  '    siftDown(a, i, a.length);',
  '  for (let end = a.length - 1; end > 0; end--) {',
  '    swap(a, 0, end);',
  '    siftDown(a, 0, end);',
  '  }',
  '}',
  'function siftDown(a, i, n) {',
  '  while (2 * i + 1 < n) {',
  '    let c = 2 * i + 1;',
  '    if (c + 1 < n && a[c + 1] > a[c]) c++;',
  '    if (a[i] >= a[c]) break;',
  '    swap(a, i, c); i = c;',
  '  }',
  '}',
]

/**
 * Heap sort step generator. Builds a max-heap in place, then repeatedly moves
 * the root (current max) to the end and restores the heap on the shrinking front.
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

  // Restore the max-heap property on the subtree rooted at i, within [0, size).
  const siftDown = (i: number, size: number) => {
    while (2 * i + 1 < size) {
      let c = 2 * i + 1
      if (c + 1 < size) {
        comparisons++
        if (a[c + 1] > a[c]) c++
      }
      comparisons++
      push({[i]: 'pivot', [c]: 'compare'}, 11, `Compare node ${a[i]} with largest child ${a[c]}.`, {[i]: 'i', [c]: 'child'})
      if (a[i] >= a[c]) break
      push({[i]: 'swap', [c]: 'swap'}, 12, `Swap ${a[i]} and ${a[c]} to push the larger up.`, {[i]: 'i', [c]: 'child'})
      swap(i, c)
      i = c
    }
  }

  push({}, 0, `Starting heap sort on ${n} elements.`)

  // Build the max-heap bottom-up.
  for (let i = (n >> 1) - 1; i >= 0; i--) {
    push({[i]: 'pivot'}, 2, `Sift down from index ${i} to build the heap.`)
    siftDown(i, n)
  }

  // Repeatedly extract the max to the end.
  for (let end = n - 1; end > 0; end--) {
    push({[0]: 'swap', [end]: 'swap'}, 4, `Move max ${a[0]} to the end (index ${end}).`)
    swap(0, end)
    sorted.unshift(end)
    siftDown(0, end)
  }

  sorted.unshift(0)
  push({}, 7, 'Array is fully sorted.')
  return steps
}

export const heapSort: SortAlgorithm = {
  meta: {
    slug: 'heap-sort',
    name: 'Heap Sort',
    category: 'Sorting',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(1)',
    description:
      'Arranges the array into a binary max-heap, then repeatedly swaps the largest element to the end and re-heapifies the remainder. Guarantees O(n log n) time with only constant extra space.',
  },
  code,
  generate,
}

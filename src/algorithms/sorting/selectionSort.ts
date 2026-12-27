import type {SortAlgorithm, SortStep} from './types'

const code = [
  'function selectionSort(a) {',
  '  for (let i = 0; i < a.length - 1; i++) {',
  '    let min = i;',
  '    for (let j = i + 1; j < a.length; j++) {',
  '      if (a[j] < a[min]) min = j;',
  '    }',
  '    swap(a, i, min);',
  '  }',
  '  return a;',
  '}',
]

/**
 * Selection sort step generator. Each pass scans the unsorted tail for its
 * smallest element and swaps it into the front, growing a sorted prefix.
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

  push({}, 0, `Starting selection sort on ${n} elements.`)

  for (let i = 0; i < n - 1; i++) {
    let min = i
    push({[min]: 'pivot'}, 2, `Assume ${a[min]} is the smallest in the rest.`, {[i]: 'i', [min]: 'min'})

    for (let j = i + 1; j < n; j++) {
      comparisons++
      push({[j]: 'compare', [min]: 'pivot'}, 4, `Compare ${a[j]} with current min ${a[min]}.`, {[j]: 'j', [min]: 'min'})
      if (a[j] < a[min]) {
        min = j
        push({[min]: 'pivot'}, 4, `New smallest: ${a[min]}.`, {[j]: 'j', [min]: 'min'})
      }
    }

    if (min !== i) {
      push({[i]: 'swap', [min]: 'swap'}, 6, `Swap ${a[i]} and ${a[min]}.`, {[i]: 'i', [min]: 'min'})
      ;[a[i], a[min]] = [a[min], a[i]]
      writes += 2
    }
    sorted.push(i)
    push({}, 1, `Element ${a[i]} is now in its final position.`)
  }

  sorted.push(n - 1)
  push({}, 8, 'Array is fully sorted.')
  return steps
}

export const selectionSort: SortAlgorithm = {
  meta: {
    slug: 'selection-sort',
    name: 'Selection Sort',
    category: 'Sorting',
    timeComplexity: 'O(n²)',
    spaceComplexity: 'O(1)',
    description:
      'Repeatedly finds the smallest remaining element and swaps it to the front of the unsorted region. Makes at most n−1 swaps, but always scans the full tail regardless of input order.',
  },
  code,
  generate,
}

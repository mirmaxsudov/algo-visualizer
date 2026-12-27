import type {SortAlgorithm, SortStep} from './types'

const code = [
  'function insertionSort(a) {',
  '  for (let i = 1; i < a.length; i++) {',
  '    const key = a[i];',
  '    let j = i - 1;',
  '    while (j >= 0 && a[j] > key) {',
  '      a[j + 1] = a[j];',
  '      j--;',
  '    }',
  '    a[j + 1] = key;',
  '  }',
  '  return a;',
  '}',
]

/**
 * Insertion sort step generator. Grows a sorted prefix on the left: each step
 * lifts the next "key" and shifts larger elements right until it drops in.
 */
function generate(input: number[]): SortStep[] {
  const a = [...input]
  const n = a.length
  const steps: SortStep[] = []
  let comparisons = 0
  let writes = 0

  const push = (
    highlights: SortStep['highlights'],
    sorted: number[],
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

  // Indices 0..i-1 form the sorted prefix at the start of each outer pass.
  const prefix = (end: number) =>
    Array.from({length: end}, (_, k) => k)

  push({}, [0], 0, `Starting insertion sort on ${n} elements.`)

  for (let i = 1; i < n; i++) {
    const key = a[i]
    push({[i]: 'pivot'}, prefix(i), 2, `Take ${key} as the key to insert.`, {[i]: 'key'})

    let j = i - 1
    while (j >= 0) {
      comparisons++
      if (a[j] <= key) break
      push({[j]: 'compare', [j + 1]: 'pivot'}, prefix(i), 4, `${a[j]} > ${key} — shift ${a[j]} right.`, {[j]: 'j', [i]: 'key'})
      a[j + 1] = a[j]
      writes++
      push({[j + 1]: 'swap'}, prefix(i), 5, `Shifted ${a[j]} to position ${j + 1}.`, {[j]: 'j', [i]: 'key'})
      j--
    }

    a[j + 1] = key
    writes++
    push({[j + 1]: 'swap'}, prefix(i + 1), 8, `Dropped ${key} into position ${j + 1}.`)
  }

  push({}, prefix(n), 10, 'Array is fully sorted.')
  return steps
}

export const insertionSort: SortAlgorithm = {
  meta: {
    slug: 'insertion-sort',
    name: 'Insertion Sort',
    category: 'Sorting',
    timeComplexity: 'O(n²)',
    spaceComplexity: 'O(1)',
    description:
      'Builds the sorted array one element at a time. Each new element is compared leftward and inserted into its correct spot among the already-sorted prefix. Efficient on small or nearly-sorted inputs.',
  },
  code,
  generate,
}

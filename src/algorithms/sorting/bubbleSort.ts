import type {SortAlgorithm, SortStep} from './types'

const code = [
  'function bubbleSort(a) {',
  '  for (let i = 0; i < a.length - 1; i++) {',
  '    for (let j = 0; j < a.length - 1 - i; j++) {',
  '      if (a[j] > a[j + 1]) {',
  '        swap(a, j, j + 1);',
  '      }',
  '    }',
  '  }',
  '  return a;',
  '}',
]

/**
 * Bubble sort step generator. Walks the array exactly like the code above,
 * emitting a snapshot at every comparison and swap so the player can replay it.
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

  push({}, 0, `Starting bubble sort on ${n} elements.`)

  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < n - 1 - i; j++) {
      comparisons++
      const ptr = {[j]: 'j', [j + 1]: 'j+1'}
      push({[j]: 'compare', [j + 1]: 'compare'}, 3, `Compare ${a[j]} and ${a[j + 1]}.`, ptr)

      if (a[j] > a[j + 1]) {
        push(
          {[j]: 'swap', [j + 1]: 'swap'},
          4,
          `${a[j]} > ${a[j + 1]} — swap them.`,
          ptr,
        )
        ;[a[j], a[j + 1]] = [a[j + 1], a[j]]
        writes += 2
        push({[j]: 'swap', [j + 1]: 'swap'}, 4, `Swapped.`, ptr)
      } else {
        push(
          {[j]: 'compare', [j + 1]: 'compare'},
          3,
          `${a[j]} ≤ ${a[j + 1]} — leave them.`,
          ptr,
        )
      }
    }
    // After each outer pass the largest remaining element is locked in place.
    sorted.unshift(n - 1 - i)
    push({}, 2, `Element ${a[n - 1 - i]} is now in its final position.`)
  }

  sorted.unshift(0)
  push({}, 8, 'Array is fully sorted.')
  return steps
}

export const bubbleSort: SortAlgorithm = {
  meta: {
    slug: 'bubble-sort',
    name: 'Bubble Sort',
    category: 'Sorting',
    timeComplexity: 'O(n²)',
    spaceComplexity: 'O(1)',
    description:
      'Repeatedly steps through the list, compares adjacent pairs, and swaps them if they are out of order. After each pass the next-largest element "bubbles up" to its final position.',
  },
  code,
  generate,
}

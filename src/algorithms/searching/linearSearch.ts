import { createArrayRecorder } from './arrayTrace.ts'
import type { ArrayFrame, ArraySearchAlgorithm, ArraySearchInput } from './arrayTrace.ts'
import { lineOf, toLines } from './code.ts'

const code = toLines(`
function linearSearch(values: number[], target: number): number {
  for (let i = 0; i < values.length; i++) {
    if (values[i] === target) return i
  }
  return -1
}
`)

const LINE = {
  start: lineOf(code, 'function linearSearch'),
  loop: lineOf(code, '  for (let i'),
  compare: lineOf(code, '    if (values[i] === target)'),
  missing: lineOf(code, '  return -1'),
}

function generate(input: ArraySearchInput): ArrayFrame[] {
  const { values, target } = input
  const trace = createArrayRecorder(input)
  const current = (index: number) => [{ label: 'current', index, lane: 0 }]
  trace.push(LINE.start, `Look for ${target} by checking every cell from left to right.`)

  for (let i = 0; i < values.length; i++) {
    const value = trace.probe(i)
    const at = { active: i, comparison: { index: i, value }, markers: current(i) }
    if (value === target) {
      trace.push(LINE.compare, `Index ${i} holds ${value}, which equals the target.`, at)
      return trace.finish(LINE.compare, i, `Return ${i}, the first index that holds ${target}.`, { markers: current(i) })
    }
    const next = i + 1 < values.length ? `move to index ${i + 1}` : 'there is nothing left to check'
    trace.push(LINE.compare, `Index ${i} holds ${value}. ${value} is not ${target}, so ${next}.`, at)
  }

  const end = { markers: current(values.length) }
  trace.push(LINE.loop, values.length
    ? `i is now ${values.length}, past the last index. Every cell has been checked.`
    : 'The array is empty, so there is no cell to check.', end)
  return trace.finish(LINE.missing, -1, `Return -1 because no cell holds ${target}.`, end)
}

export const linearSearch: ArraySearchAlgorithm = {
  meta: {
    slug: 'linear-search',
    name: 'Linear Search',
    category: 'Searching',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    description:
      'Checks each cell in order until one matches. It works on unsorted data and always returns the first match, but a missing target costs a full pass.',
  },
  requiresSorted: false,
  code,
  generate,
  presets: [
    { label: 'Unsorted array', input: { values: [18, 4, 11, 23, 7], target: 23 }, expected: 3 },
    { label: 'First cell', input: { values: [18, 4, 11, 23, 7], target: 18 }, expected: 0 },
    { label: 'Duplicates', input: { values: [5, 9, 2, 9, 9], target: 9 }, expected: 1 },
    { label: 'Missing target', input: { values: [18, 4, 11, 23, 7], target: 15 }, expected: -1 },
    { label: 'One item', input: { values: [0], target: 0 }, expected: 0 },
  ],
}

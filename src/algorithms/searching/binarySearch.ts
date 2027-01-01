import { createArrayRecorder, indices, relation } from './arrayTrace.ts'
import type { ArrayFrame, ArrayRecorder, ArraySearchAlgorithm, ArraySearchInput } from './arrayTrace.ts'
import { lineOf, toLines } from './code.ts'

export const binarySearchCode = toLines(`
function binarySearch(
  values: number[],
  target: number,
  low = 0,
  high = values.length - 1,
): number {
  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2)
    const value = values[mid]
    if (value === target) return mid
    if (value < target) low = mid + 1
    else high = mid - 1
  }
  return -1
}
`)

const LINE = {
  start: lineOf(binarySearchCode, 'function binarySearch'),
  loop: lineOf(binarySearchCode, '  while (low <= high)'),
  mid: lineOf(binarySearchCode, '    const mid'),
  compare: lineOf(binarySearchCode, '    if (value === target)'),
  right: lineOf(binarySearchCode, '    if (value < target)'),
  left: lineOf(binarySearchCode, '    else high'),
  missing: lineOf(binarySearchCode, '  return -1'),
}

export function rangeDetails(low: number, high: number, mid: number | null = null) {
  return {
    markers: [
      { label: 'low', index: low, lane: 0 },
      ...(mid === null ? [] : [{ label: 'mid', index: mid, lane: 1 }]),
      { label: 'high', index: high, lane: 2 },
    ],
    candidates: { low, high },
    bracket: low <= high ? { low, high, label: `candidates: ${indices({ low, high })}` } : null,
  }
}

/**
 * Trace the displayed binary search over an inclusive range. Exponential Search
 * continues its own recorder here: `lineOffset` is where this code starts in its
 * panel, and `shared` holds state that stays on screen across both phases.
 */
export function traceBinarySearch(
  trace: ArrayRecorder, low: number, high: number,
  lineOffset = 0, shared: Pick<Partial<ArrayFrame>, 'trail' | 'phase'> = {},
): ArrayFrame[] {
  const { target } = trace
  const line = (local: number) => lineOffset + local

  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2)
    const range = { ...shared, ...rangeDetails(low, high, mid) }
    trace.push(line(LINE.mid), `The middle of ${indices({ low, high })} is ${low} + floor((${high} − ${low}) / 2) = ${mid}.`, range)

    const value = trace.probe(mid)
    trace.push(line(LINE.compare), `Index ${mid} holds ${value}. ${relation(value, target)}.`, {
      ...range, active: mid, comparison: { index: mid, value },
    })
    if (value === target) {
      return trace.finish(line(LINE.compare), mid, `Return ${mid}, where ${target} was found.`, range)
    }

    const goRight = value < target
    if (goRight) low = mid + 1
    else high = mid - 1
    const kept = low <= high ? `keep ${indices({ low, high })}` : 'no candidates are left'
    trace.push(
      line(goRight ? LINE.right : LINE.left),
      `${relation(value, target)}, so ${kept}. ${goRight ? `low moves to ${low}` : `high moves to ${high}`}.`,
      { ...shared, ...rangeDetails(low, high) },
    )
  }

  const range = { ...shared, ...rangeDetails(low, high) }
  trace.push(line(LINE.loop), `low (${low}) is greater than high (${high}), so the candidate range is empty and the loop ends.`, range)
  return trace.finish(line(LINE.missing), -1, `Return -1 because ${target} is not in the array.`, range)
}

function generate(input: ArraySearchInput): ArrayFrame[] {
  const trace = createArrayRecorder(input)
  const high = input.values.length - 1
  trace.push(
    LINE.start,
    high >= 0
      ? `Look for ${input.target}. Every index from 0 to ${high} is still a candidate.`
      : `Look for ${input.target} in an empty array.`,
    rangeDetails(0, high),
  )
  return traceBinarySearch(trace, 0, high)
}

const values = [2, 5, 8, 12, 16, 23, 38, 56, 72]

export const binarySearch: ArraySearchAlgorithm = {
  meta: {
    slug: 'binary-search',
    name: 'Binary Search',
    category: 'Searching',
    timeComplexity: 'O(log n)',
    spaceComplexity: 'O(1)',
    description:
      'Checks the middle of a sorted array, then discards the half that cannot hold the target. Each comparison halves the remaining range.',
  },
  requiresSorted: true,
  code: binarySearchCode,
  generate,
  presets: [
    { label: 'Nine values', input: { values, target: 23 }, expected: 5 },
    { label: 'Last cell', input: { values, target: 72 }, expected: 8 },
    { label: 'Missing target', input: { values, target: 24 }, expected: -1 },
    { label: 'Below every value', input: { values, target: 1 }, expected: -1 },
    { label: 'Duplicates', input: { values: [1, 4, 4, 4, 9], target: 4 }, expected: 2 },
    { label: 'One item', input: { values: [7], target: 7 }, expected: 0 },
  ],
}

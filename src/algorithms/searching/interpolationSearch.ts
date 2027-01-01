import { createArrayRecorder, indices, relation } from './arrayTrace.ts'
import type { ArrayFrame, ArraySearchAlgorithm, ArraySearchInput, ValueScale } from './arrayTrace.ts'
import { rangeDetails } from './binarySearch.ts'
import { lineOf, toLines } from './code.ts'

const code = toLines(`
function interpolationSearch(values: number[], target: number): number {
  let low = 0
  let high = values.length - 1

  while (low <= high) {
    const left = values[low]
    const right = low === high ? left : values[high]
    if (target < left || target > right) return -1
    if (left === right) return low

    const fraction = (target - left) / (right - left)
    const guess = low + Math.floor(fraction * (high - low))
    const value = values[guess]
    if (value === target) return guess
    if (value < target) low = guess + 1
    else high = guess - 1
  }
  return -1
}
`)

const LINE = {
  start: lineOf(code, 'function interpolationSearch'),
  loop: lineOf(code, '  while (low <= high)'),
  left: lineOf(code, '    const left'),
  right: lineOf(code, '    const right'),
  outside: lineOf(code, '    if (target < left'),
  equal: lineOf(code, '    if (left === right)'),
  guess: lineOf(code, '    const guess'),
  compare: lineOf(code, '    if (value === target)'),
  moveLow: lineOf(code, '    if (value < target)'),
  moveHigh: lineOf(code, '    else high'),
  missing: lineOf(code, '  return -1'),
}

const signed = (value: number) => value < 0 ? `(${value})` : String(value)

function generate(input: ArraySearchInput): ArrayFrame[] {
  const { values, target } = input
  const trace = createArrayRecorder(input)
  let low = 0
  let high = values.length - 1
  const unread = (): ValueScale | null =>
    low <= high ? { low, high, left: null, right: null, guess: null, formula: null } : null
  const bounds = (scale: ValueScale | null, mid: number | null = null) => {
    const details = rangeDetails(low, high, mid)
    return {
      ...details, scale,
      markers: details.markers.map((marker) => marker.label === 'mid' ? { ...marker, label: 'guess' } : marker),
    }
  }

  trace.push(LINE.start, `Look for ${target} by estimating its position from the values at both bounds.`, bounds(unread()))

  while (low <= high) {
    const left = trace.probe(low)
    let scale: ValueScale = { low, high, left, right: null, guess: null, formula: null }
    trace.push(LINE.left, `Read the low bound: index ${low} holds ${left}.`, { ...bounds(scale), active: low })

    const shared = low === high
    const right = shared ? left : trace.probe(high)
    scale = { ...scale, right }
    trace.push(
      LINE.right,
      shared
        ? `Both bounds are at index ${low}, so reuse ${left}. This is not a second probe.`
        : `Read the high bound: index ${high} holds ${right}.`,
      { ...bounds(scale), active: high },
    )

    if (target < left || target > right) {
      const why = target < left ? `less than ${left}` : `greater than ${right}`
      return trace.finish(LINE.outside, -1, `Return -1. ${target} is ${why}, so it cannot be at ${indices({ low, high })}.`, bounds(scale))
    }
    if (left === right) {
      return trace.finish(LINE.equal, low, `Return ${low}. Both bounds hold ${left}, which is the target, so no division is needed.`, bounds(scale))
    }

    const fraction = (target - left) / (right - left)
    const guess = low + Math.floor(fraction * (high - low))
    const formula = `${low} + floor((${target} − ${signed(left)}) / (${right} − ${signed(left)}) × (${high} − ${low})) = ${guess}`
    scale = { ...scale, guess, formula }
    trace.push(
      LINE.guess,
      `${target} is ${Number((fraction * 100).toFixed(1))}% of the way from ${left} to ${right}, so estimate index ${guess}.`,
      bounds(scale, guess),
    )

    const value = trace.probe(guess)
    trace.push(LINE.compare, `Index ${guess} holds ${value}. ${relation(value, target)}.`, {
      ...bounds(scale, guess), active: guess, comparison: { index: guess, value },
    })
    if (value === target) {
      return trace.finish(LINE.compare, guess, `Return ${guess}, where ${target} was found.`, bounds(scale, guess))
    }

    const goRight = value < target
    if (goRight) low = guess + 1
    else high = guess - 1
    const kept = low <= high ? `keep ${indices({ low, high })}` : 'no candidates are left'
    trace.push(
      goRight ? LINE.moveLow : LINE.moveHigh,
      `${relation(value, target)}, so ${kept}. ${goRight ? `low moves to ${low}` : `high moves to ${high}`}.`,
      bounds(unread()),
    )
  }

  trace.push(LINE.loop, `low (${low}) is greater than high (${high}), so the candidate range is empty and the loop ends.`, bounds(null))
  return trace.finish(LINE.missing, -1, `Return -1 because ${target} is not in the array.`, bounds(null))
}

const even = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]
const clustered = [10, 11, 12, 13, 14, 15, 500, 510, 520, 530]

export const interpolationSearch: ArraySearchAlgorithm = {
  meta: {
    slug: 'interpolation-search',
    name: 'Interpolation Search',
    category: 'Searching',
    timeComplexity: 'O(log log n) avg, O(n) worst',
    spaceComplexity: 'O(1)',
    description:
      'Estimates where the target should be from the values at both bounds. Evenly spaced values give accurate estimates. Clusters and large gaps mislead it, and it can slow down to one cell at a time.',
  },
  requiresSorted: true,
  code,
  generate,
  presets: [
    { label: 'Even spacing', input: { values: even, target: 80 }, expected: 7 },
    { label: 'Clusters with a gap', input: { values: clustered, target: 500 }, expected: 6 },
    { label: 'Slow crawl', input: { values: [1, 2, 3, 4, 5, 6, 1000], target: 5 }, expected: 4 },
    { label: 'Missing in the gap', input: { values: clustered, target: 300 }, expected: -1 },
    { label: 'Outside the bounds', input: { values: even, target: 105 }, expected: -1 },
    { label: 'Equal values', input: { values: [7, 7, 7, 7], target: 7 }, expected: 0 },
  ],
}

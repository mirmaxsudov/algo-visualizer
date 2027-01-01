import { createArrayRecorder, indices, relation } from './arrayTrace.ts'
import type { ArrayFrame, ArraySearchAlgorithm, ArraySearchInput } from './arrayTrace.ts'
import { binarySearchCode, rangeDetails, traceBinarySearch } from './binarySearch.ts'
import { lineOf, toLines } from './code.ts'

const exponentialCode = toLines(`
function exponentialSearch(values: number[], target: number): number {
  const n = values.length
  if (n === 0) return -1
  const first = values[0]
  if (first === target) return 0
  if (first > target) return -1

  let bound = 1
  while (bound < n) {
    const value = values[bound]
    if (value === target) return bound
    if (value > target) break
    bound *= 2
  }

  return binarySearch(
    values,
    target,
    Math.floor(bound / 2) + 1,
    Math.min(bound - 1, n - 1),
  )
}
`)

const code = [...exponentialCode, '', ...binarySearchCode]
const BINARY_OFFSET = exponentialCode.length + 1

const LINE = {
  start: lineOf(code, 'function exponentialSearch'),
  empty: lineOf(code, '  if (n === 0)'),
  first: lineOf(code, '  if (first === target)'),
  firstGreater: lineOf(code, '  if (first > target)'),
  bound: lineOf(code, '  let bound'),
  loop: lineOf(code, '  while (bound < n)'),
  compare: lineOf(code, '    if (value === target)'),
  double: lineOf(code, '    bound *= 2'),
  handoff: lineOf(code, '  return binarySearch('),
}

function generate(input: ArraySearchInput): ArrayFrame[] {
  const { values, target } = input
  const n = values.length
  const trace = createArrayRecorder(input)
  const phase = 'Phase 1: double the bound'
  trace.push(LINE.start, `Look for ${target} by doubling the distance from index 0.`, { phase })
  if (n === 0) return trace.finish(LINE.empty, -1, 'Return -1 because the array is empty.', { phase })

  const boundMarker = (index: number, label = 'bound') => [{ label, index, lane: 1 }]
  const first = trace.probe(0)
  let trail = [{ index: 0, label: 'start' }]
  const atFirst = { phase, trail, candidates: { low: 0, high: n - 1 }, markers: boundMarker(0, 'first') }
  const firstDecision = first < target ? ', so look further right' : first > target ? ', and every later value is at least as large' : ''
  trace.push(LINE.first, `Index 0 holds ${first}. ${relation(first, target)}${firstDecision}.`, {
    ...atFirst, active: 0, comparison: { index: 0, value: first },
  })
  if (first === target) return trace.finish(LINE.first, 0, 'Return 0. The first cell is the match.', atFirst)
  if (first > target) {
    return trace.finish(LINE.firstGreater, -1, `Return -1 because ${target} is less than every value.`, {
      ...atFirst, candidates: { low: 0, high: -1 },
    })
  }

  let bound = 1
  let low = 1
  if (bound < n) {
    trace.push(LINE.bound, 'Start with a bound of 1. No cell is read yet.', {
      phase, trail, candidates: { low, high: n - 1 }, markers: boundMarker(bound),
    })
  }
  while (bound < n) {
    const value = trace.probe(bound)
    trail = [...trail, { index: bound, label: `+${bound}` }]
    const at = { phase, trail, candidates: { low, high: n - 1 }, markers: boundMarker(bound) }
    const decision = value < target ? ', so double the bound' : value > target ? ', so the range is found' : ''
    trace.push(LINE.compare, `Index ${bound}, a distance of ${bound} from the start, holds ${value}. ${relation(value, target)}${decision}.`, {
      ...at, active: bound, comparison: { index: bound, value },
    })
    if (value === target) return trace.finish(LINE.compare, bound, `Return ${bound}. The bound landed on the match.`, at)
    if (value > target) break
    low = bound + 1
    bound *= 2
    if (bound < n) {
      trace.push(LINE.double, `Double the bound from ${bound / 2} to ${bound}.`, {
        phase, trail, candidates: { low, high: n - 1 }, markers: boundMarker(bound),
      })
    }
  }
  if (bound >= n) {
    trace.push(LINE.loop, `The bound is now ${bound}, past the last index (${n - 1}). Nothing is read there, so the probe count stays at ${trace.frames[trace.frames.length - 1].probes.length}.`, {
      phase, trail, candidates: { low, high: n - 1 }, markers: boundMarker(n, `bound ${bound}`),
    })
  }

  const checked = Math.floor(bound / 2)
  const range = { low: checked + 1, high: Math.min(bound - 1, n - 1) }
  const boundaries = bound < n
    ? `Indices ${checked} and ${bound} were already checked, so leave them out`
    : `Index ${checked} was already checked and the array ends at ${n - 1}, so stay between them`
  const binaryPhase = { trail, phase: 'Phase 2: binary search' }
  trace.push(
    LINE.handoff,
    range.low <= range.high
      ? `${boundaries}. Hand ${indices(range)} to binary search.`
      : `${boundaries}. That leaves an empty range for binary search.`,
    { ...binaryPhase, ...rangeDetails(range.low, range.high) },
  )
  return traceBinarySearch(trace, range.low, range.high, BINARY_OFFSET, binaryPhase)
}

const values = Array.from({ length: 17 }, (_, i) => (i + 1) * 3)

export const exponentialSearch: ArraySearchAlgorithm = {
  meta: {
    slug: 'exponential-search',
    name: 'Exponential Search',
    category: 'Searching',
    timeComplexity: 'O(log i)',
    spaceComplexity: 'O(1)',
    description:
      'Doubles its distance from the start until it passes the target, then runs binary search inside that range. It is fast when the match index i is near the front of a long sorted array.',
  },
  requiresSorted: true,
  code,
  generate,
  presets: [
    { label: 'Double, then halve', input: { values, target: 39 }, expected: 12 },
    { label: 'Bound leaves the array', input: { values: values.slice(0, 12), target: 33 }, expected: 10 },
    { label: 'First cell', input: { values, target: 3 }, expected: 0 },
    { label: 'Missing target', input: { values, target: 40 }, expected: -1 },
    { label: 'Above every value', input: { values, target: 60 }, expected: -1 },
  ],
}

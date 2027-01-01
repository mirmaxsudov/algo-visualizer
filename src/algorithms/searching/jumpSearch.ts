import { createArrayRecorder, indices, relation } from './arrayTrace.ts'
import type { ArrayFrame, ArraySearchAlgorithm, ArraySearchInput, IndexRange } from './arrayTrace.ts'
import { lineOf, toLines } from './code.ts'

const code = toLines(`
function jumpSearch(values: number[], target: number): number {
  const n = values.length
  if (n === 0) return -1
  const size = Math.floor(Math.sqrt(n))

  for (let start = 0; start < n; start += size) {
    const end = Math.min(start + size, n) - 1
    const endpoint = values[end]
    if (endpoint < target) continue
    if (endpoint === target) return end

    for (let i = start; i < end; i++) {
      const value = values[i]
      if (value === target) return i
      if (value > target) return -1
    }
    return -1
  }
  return -1
}
`)

const LINE = {
  start: lineOf(code, 'function jumpSearch'),
  empty: lineOf(code, '  if (n === 0)'),
  size: lineOf(code, '  const size'),
  blocks: lineOf(code, '  for (let start'),
  endpoint: lineOf(code, '    if (endpoint < target)'),
  endpointMatch: lineOf(code, '    if (endpoint === target)'),
  scan: lineOf(code, '    for (let i'),
  compare: lineOf(code, '      if (value === target)'),
  passed: lineOf(code, '      if (value > target)'),
  blockMissing: lineOf(code, '    return -1'),
  missing: lineOf(code, '  return -1'),
}

function generate(input: ArraySearchInput): ArrayFrame[] {
  const { values, target } = input
  const n = values.length
  const trace = createArrayRecorder(input)
  trace.push(LINE.start, `Look for ${target} by jumping between block endpoints first.`)
  if (n === 0) return trace.finish(LINE.empty, -1, 'Return -1 because the array is empty.')

  const size = Math.floor(Math.sqrt(n))
  const blocks: IndexRange[] = []
  for (let low = 0; low < n; low += size) blocks.push({ low, high: Math.min(low + size, n) - 1 })
  const last = blocks[blocks.length - 1]
  const lastSize = last.high - last.low + 1
  const jumping = { blocks, phase: 'Phase 1: jump between endpoints' }
  trace.push(
    LINE.size,
    `floor(√${n}) = ${size}, so split the array into blocks of ${size}.${lastSize < size ? ` The final block is partial, with ${lastSize}.` : ''}`,
    { ...jumping, candidates: { low: 0, high: n - 1 } },
  )

  for (const [blockIndex, block] of blocks.entries()) {
    const { low: start, high: end } = block
    const endpoint = trace.probe(end)
    const jump = {
      ...jumping,
      candidates: { low: start, high: n - 1 },
      markers: [{ label: 'endpoint', index: end, lane: 0 }],
    }
    const after = endpoint < target
      ? `, so skip ${indices(block)}`
      : endpoint > target ? ', so stop jumping' : ''
    trace.push(LINE.endpoint, `The endpoint at index ${end} holds ${endpoint}. ${relation(endpoint, target)}${after}.`, {
      ...jump, active: end, comparison: { index: end, value: endpoint },
    })
    if (endpoint < target) continue
    if (endpoint === target) {
      return trace.finish(LINE.endpointMatch, end, `Return ${end}. The endpoint itself is the match.`, jump)
    }

    const scanning = {
      blocks, selectedBlock: blockIndex, phase: 'Phase 2: scan the selected block',
      bracket: { ...block, label: `selected block: ${indices(block)}` },
    }
    trace.push(
      LINE.scan,
      start < end
        ? `Only the block at ${indices(block)} can hold ${target}. Scan ${indices({ low: start, high: end - 1 })}; the endpoint is already checked.`
        : `Only the block at ${indices(block)} can hold ${target}, and its one cell is already checked.`,
      { ...scanning, candidates: { low: start, high: end - 1 } },
    )
    for (let i = start; i < end; i++) {
      const value = trace.probe(i)
      const scan = {
        ...scanning,
        candidates: { low: i, high: end - 1 },
        markers: [{ label: 'scan', index: i, lane: 0 }],
      }
      const next = value < target
        ? i + 1 < end ? `, so move to index ${i + 1}` : ', and this was the last unchecked cell'
        : value > target ? ', so later cells are too large as well' : ''
      trace.push(LINE.compare, `Index ${i} holds ${value}. ${relation(value, target)}${next}.`, {
        ...scan, active: i, comparison: { index: i, value },
      })
      if (value === target) return trace.finish(LINE.compare, i, `Return ${i}, where ${target} was found.`, scan)
      if (value > target) {
        return trace.finish(LINE.passed, -1, `Return -1. The scan passed the place where ${target} would be.`, {
          ...scanning, candidates: { low: i, high: i - 1 },
        })
      }
    }
    return trace.finish(LINE.blockMissing, -1, `Return -1 because the selected block does not hold ${target}.`, {
      ...scanning, candidates: { low: end, high: end - 1 },
    })
  }

  const done = { ...jumping, candidates: { low: n, high: n - 1 } }
  trace.push(LINE.blocks, `There are no blocks left. Every endpoint is less than ${target}.`, done)
  return trace.finish(LINE.missing, -1, `Return -1 because ${target} is greater than every value.`, done)
}

const values = Array.from({ length: 16 }, (_, i) => (i + 1) * 2)

export const jumpSearch: ArraySearchAlgorithm = {
  meta: {
    slug: 'jump-search',
    name: 'Jump Search',
    category: 'Searching',
    timeComplexity: 'O(√n)',
    spaceComplexity: 'O(1)',
    description:
      'Jumps through a sorted array one block at a time, checking only block endpoints. Once an endpoint reaches the target, it scans that single block.',
  },
  requiresSorted: true,
  code,
  generate,
  presets: [
    { label: 'Four full blocks', input: { values, target: 22 }, expected: 10 },
    {
      label: 'Partial final block',
      input: { values: [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21], target: 19 },
      expected: 9,
    },
    { label: 'Match on an endpoint', input: { values, target: 16 }, expected: 7 },
    { label: 'Missing inside a block', input: { values, target: 13 }, expected: -1 },
    { label: 'Above every value', input: { values, target: 40 }, expected: -1 },
  ],
}

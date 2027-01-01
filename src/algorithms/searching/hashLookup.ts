import { lineOf, toLines } from './code.ts'
import type { SearchAlgorithm, SearchFrame } from './types.ts'

export interface HashInput {
  /** Keys in insertion order. */
  keys: number[]
  bucketCount: number
  target: number
}

export interface HashFrame extends SearchFrame<boolean> {
  /** The hash calculation with the target substituted, once it has been done. */
  formula: string | null
  /** The bucket the key mapped to. */
  bucket: number | null
  /** Position in that bucket's chain being compared. */
  entry: number | null
  /** How many entries of the chain have been compared so far. */
  comparisons: number
}

const code = toLines(`
function bucketIndex(key: number, bucketCount: number): number {
  return ((key % bucketCount) + bucketCount) % bucketCount
}

function hasKey(buckets: number[][], key: number): boolean {
  const index = bucketIndex(key, buckets.length)
  for (const entry of buckets[index]) {
    if (entry === key) return true
  }
  return false
}
`)

const LINE = {
  hash: lineOf(code, '  return ((key'),
  start: lineOf(code, 'function hasKey'),
  bucket: lineOf(code, '  const index'),
  loop: lineOf(code, '  for (const entry'),
  compare: lineOf(code, '    if (entry === key)'),
  missing: lineOf(code, '  return false'),
}

export function bucketIndex(key: number, bucketCount: number): number {
  return ((key % bucketCount) + bucketCount) % bucketCount
}

/** Separate chaining, with each distinct key stored once in insertion order. */
export function buildBuckets(keys: number[], bucketCount: number): number[][] {
  const buckets = Array.from({ length: bucketCount }, (): number[] => [])
  for (const key of new Set(keys)) buckets[bucketIndex(key, bucketCount)].push(key)
  return buckets
}

function generate({ keys, bucketCount, target }: HashInput): HashFrame[] {
  const buckets = buildBuckets(keys, bucketCount)
  const frames: HashFrame[] = []
  let comparisons = 0
  const push = (codeLine: number, note: string, details: Partial<HashFrame> = {}) => {
    frames.push({ formula: null, bucket: null, entry: null, outcome: null, ...details, codeLine, note, comparisons })
  }

  push(LINE.start, `Look for key ${target} in a table with ${bucketCount} ${bucketCount === 1 ? 'bucket' : 'buckets'}.`)

  const index = bucketIndex(target, bucketCount)
  const remainder = target % bucketCount
  const formula = `((${target} % ${bucketCount}) + ${bucketCount}) % ${bucketCount} = (${remainder} + ${bucketCount}) % ${bucketCount} = ${index}`
  push(LINE.hash, `Hash the key. ${target} % ${bucketCount} is ${remainder}${remainder < 0
    ? `, which is negative. Adding ${bucketCount} brings it into range`
    : ''}, so the bucket index is ${index}.`, { formula })

  const chain = buckets[index]
  const at = { formula, bucket: index }
  push(LINE.bucket, `Key ${target} maps to bucket ${index}. Every other bucket can be ignored.`, at)

  for (const [entry, key] of chain.entries()) {
    comparisons++
    const following = entry + 1 < chain.length ? 'follow the chain to the next entry' : 'this was the last entry'
    push(
      LINE.compare,
      key === target ? `Entry ${key} equals the key.` : `Entry ${key} shares the bucket but is not ${target}, so ${following}.`,
      { ...at, entry },
    )
    if (key === target) {
      push(LINE.compare, `Return true after ${comparisons} ${comparisons === 1 ? 'comparison' : 'comparisons'}.`, {
        ...at, entry, outcome: { found: true, value: true, label: `Key ${target} is in bucket ${index}` },
      })
      return frames
    }
  }

  push(LINE.loop, chain.length
    ? `Bucket ${index} has no more entries.`
    : `Bucket ${index} is empty, so there is nothing to compare.`, { ...at, entry: chain.length })
  push(LINE.missing, `Return false because key ${target} is not in bucket ${index}, the only place it could be.`, {
    ...at, entry: chain.length, outcome: { found: false, value: false, label: `Key ${target} is not in the table` },
  })
  return frames
}

const keys = [2, 7, 12, 4]

export const hashLookup: SearchAlgorithm<HashInput, HashFrame, boolean> = {
  meta: {
    slug: 'hash-table',
    name: 'Hash Table Lookup',
    category: 'Searching',
    timeComplexity: 'O(1) avg, O(n) worst',
    spaceComplexity: 'O(1)',
    description:
      'Turns a key into a bucket index, then checks only that bucket. Different keys can collide in one bucket. Separate chaining stores them in a list, so a lookup may need several comparisons.',
  },
  code,
  generate,
  presets: [
    { label: 'Collision chain', input: { keys, bucketCount: 5, target: 12 }, expected: true },
    { label: 'Empty bucket', input: { keys, bucketCount: 5, target: 8 }, expected: false },
    { label: 'Missing in a chain', input: { keys, bucketCount: 5, target: 17 }, expected: false },
    { label: 'Negative key', input: { keys: [2, -3, 9, -8], bucketCount: 5, target: -8 }, expected: true },
    { label: 'One bucket', input: { keys: [5, 1, 8, 3], bucketCount: 1, target: 3 }, expected: true },
  ],
}

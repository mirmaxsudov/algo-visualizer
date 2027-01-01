import { lineOf, toLines } from './code.ts'
import type { SearchAlgorithm, SearchFrame } from './types.ts'

export interface KmpInput {
  text: string
  pattern: string
}

export interface KmpFrame extends SearchFrame<number[]> {
  phase: 'lps' | 'search'
  lps: number[]
  /** Cells of `lps` that are final. The rest still hold their initial 0. */
  lpsReady: number
  /** Pattern index while building `lps`; text index while searching. */
  i: number
  /** Matched length so far: `length` while building, `j` while searching. */
  j: number
  /** True when this frame compares position `i` with pattern position `j`. */
  comparing: boolean
  equal: boolean
  /** A move to a shorter matched prefix, read from `lps[from - 1]`. */
  fallback: { from: number; to: number } | null
  /** Offsets of the full matches recorded so far. */
  matches: number[]
  comparisons: number
}

const lpsCode = toLines(`
function buildLps(pattern: string[]): number[] {
  const lps = Array<number>(pattern.length).fill(0)
  let i = 1
  let length = 0

  while (i < pattern.length) {
    if (pattern[i] === pattern[length]) {
      length++
      lps[i] = length
      i++
    } else if (length > 0) {
      length = lps[length - 1]
    } else {
      lps[i] = 0
      i++
    }
  }
  return lps
}
`)

const searchCode = toLines(`
function kmpSearch(text: string, pattern: string): number[] {
  const characters = Array.from(text)
  const needle = Array.from(pattern)
  if (needle.length === 0) return []

  const lps = buildLps(needle)
  const matches: number[] = []
  let i = 0
  let j = 0

  while (i < characters.length) {
    if (characters[i] === needle[j]) {
      i++
      j++
      if (j === needle.length) {
        matches.push(i - j)
        j = lps[j - 1]
      }
    } else if (j > 0) {
      j = lps[j - 1]
    } else {
      i++
    }
  }
  return matches
}
`)

const code = [...lpsCode, '', ...searchCode]
const inSearch = (text: string, occurrence = 0) => lpsCode.length + 1 + lineOf(searchCode, text, occurrence)

const LINE = {
  lpsStart: lineOf(lpsCode, '  const lps'),
  lpsCompare: lineOf(lpsCode, '    if (pattern[i]'),
  lpsMatch: lineOf(lpsCode, '      lps[i] = length'),
  lpsFallback: lineOf(lpsCode, '      length = lps'),
  lpsZero: lineOf(lpsCode, '      lps[i] = 0'),
  lpsReturn: lineOf(lpsCode, '  return lps'),
  emptyPattern: inSearch('  if (needle.length === 0)'),
  searchStart: inSearch('  const lps'),
  loop: inSearch('  while (i <'),
  compare: inSearch('    if (characters[i]'),
  advance: inSearch('      j++'),
  match: inSearch('        matches.push'),
  matchFallback: inSearch('        j = lps'),
  fallback: inSearch('      j = lps'),
  skip: inSearch('      i++', 1),
  result: inSearch('  return matches'),
}

/** Code points, so an emoji is one cell and offsets match `Array.from`. */
export function toCharacters(text: string): string[] {
  return Array.from(text)
}

const quote = (character: string) => character === ' ' ? 'a space' : `“${character}”`

function generate({ text, pattern }: KmpInput): KmpFrame[] {
  const characters = toCharacters(text)
  const needle = toCharacters(pattern)
  const m = needle.length
  const frames: KmpFrame[] = []
  const lps = Array<number>(m).fill(0)
  const matches: number[] = []
  let phase: KmpFrame['phase'] = 'lps'
  let lpsReady = Math.min(1, m)
  let comparisons = 0
  let i = 1
  let j = 0
  const push = (codeLine: number, note: string, details: Partial<KmpFrame> = {}) => {
    frames.push({
      comparing: false, equal: false, fallback: null, outcome: null, ...details,
      codeLine, note, phase, lps: [...lps], lpsReady, i, j, matches: [...matches], comparisons,
    })
  }

  if (m === 0) {
    phase = 'search'
    i = 0
    push(LINE.emptyPattern, 'Return an empty list because the pattern is empty.', {
      outcome: { found: false, value: [], label: 'The pattern is empty' },
    })
    return frames
  }

  push(LINE.lpsStart, 'First, build the lps table. lps[0] is 0 because one character has no shorter prefix.')
  while (i < m) {
    const equal = needle[i] === needle[j]
    comparisons++
    push(
      LINE.lpsCompare,
      `Compare pattern[${i}], ${quote(needle[i])}, with pattern[${j}], ${quote(needle[j])}. They ${equal ? 'match' : 'differ'}.`,
      { comparing: true, equal },
    )
    if (equal) {
      j++
      lps[i] = j
      lpsReady = i + 1
      const at = i
      i++
      push(LINE.lpsMatch, `The first ${j} and last ${j} characters of pattern[0–${at}] match, so lps[${at}] = ${j}.`)
    } else if (j > 0) {
      const from = j
      j = lps[j - 1]
      push(
        LINE.lpsFallback,
        `After matching ${from}, fall back to the next shorter prefix: lps[${from - 1}] = ${j}. Position ${i} stays in place.`,
        { fallback: { from, to: j } },
      )
    } else {
      lps[i] = 0
      lpsReady = i + 1
      const at = i
      i++
      push(LINE.lpsZero, `There is no shorter prefix to try, so lps[${at}] = 0.`)
    }
  }
  push(LINE.lpsReturn, `The lps table is complete: [${lps.join(', ')}].`)

  phase = 'search'
  i = 0
  j = 0
  push(LINE.searchStart, 'Now search the text. Line up the pattern with offset 0.')
  while (i < characters.length) {
    const equal = characters[i] === needle[j]
    comparisons++
    push(
      LINE.compare,
      `Compare text[${i}], ${quote(characters[i])}, with pattern[${j}], ${quote(needle[j])}. They ${equal ? 'match' : 'differ'}.`,
      { comparing: true, equal },
    )
    if (equal) {
      i++
      j++
      if (j < m) {
        push(LINE.advance, `${j} of ${m} pattern characters match. Move both pointers forward.`)
        continue
      }
      matches.push(i - j)
      push(LINE.match, `All ${m} pattern characters match. Record offset ${i - j}.`)
      const from = j
      j = lps[j - 1]
      push(
        LINE.matchFallback,
        j > 0
          ? `Keep looking for overlaps. lps[${from - 1}] = ${j}, so the last ${j} matched ${j === 1 ? 'character' : 'characters'} can start another match.`
          : `lps[${from - 1}] = 0, so no part of this match can start another one. Continue at text index ${i}.`,
        { fallback: { from, to: j } },
      )
    } else if (j > 0) {
      const from = j
      j = lps[j - 1]
      push(
        LINE.fallback,
        `Keep text index ${i} fixed. lps[${from - 1}] = ${j}, so slide the pattern ${from - j} to the right and keep ${j} matched.`,
        { fallback: { from, to: j } },
      )
    } else {
      i++
      push(LINE.skip, `Nothing is matched yet, so move to text index ${i}.`)
    }
  }

  push(LINE.loop, characters.length ? 'The end of the text is reached.' : 'The text is empty, so there is nothing to compare.')
  const count = matches.length
  push(LINE.result, `Return [${matches.join(', ')}]. ${count === 0 ? 'The pattern does not occur in the text.' : `The pattern occurs ${count === 1 ? 'once' : `${count} times`}.`}`, {
    outcome: {
      found: count > 0,
      value: [...matches],
      label: count ? `${count} ${count === 1 ? 'match' : 'matches'} found` : 'No matches',
    },
  })
  return frames
}

export const kmpSearch: SearchAlgorithm<KmpInput, KmpFrame, number[]> = {
  meta: {
    slug: 'kmp',
    name: 'Knuth–Morris–Pratt',
    category: 'Searching',
    timeComplexity: 'O(n + m)',
    spaceComplexity: 'O(m)',
    description:
      'Finds every occurrence of a pattern in a text. It first records how the pattern repeats itself, then uses that table to shift the pattern without ever moving backward in the text.',
  },
  code,
  generate,
  presets: [
    { label: 'Reuse a partial match', input: { text: 'ABABABAC', pattern: 'ABABAC' }, expected: [2] },
    { label: 'Overlapping matches', input: { text: 'AAAAA', pattern: 'AAA' }, expected: [0, 1, 2] },
    { label: 'No match', input: { text: 'AABAABAA', pattern: 'AABB' }, expected: [] },
    { label: 'Emoji', input: { text: '🍎🍊🍎🍊🍎🍇', pattern: '🍎🍊🍎' }, expected: [0, 2] },
    { label: 'Empty text', input: { text: '', pattern: 'AB' }, expected: [] },
  ],
}

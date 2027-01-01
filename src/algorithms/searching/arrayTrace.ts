import type { SearchAlgorithm, SearchFrame } from './types.ts'

export interface ArraySearchInput {
  values: number[]
  target: number
}

/** Inclusive index range. It is empty when `low > high`. */
export interface IndexRange {
  low: number
  high: number
}

export interface Probe {
  index: number
  value: number
}

export interface ArrayMarker {
  label: string
  /** May be -1 or the array length, for bounds that have left the array. */
  index: number
  /** Row above the cells, so markers that share a cell never overlap. */
  lane: number
}

/** The value scale used by Interpolation Search. Null endpoints are unread. */
export interface ValueScale extends IndexRange {
  left: number | null
  right: number | null
  guess: number | null
  formula: string | null
}

export interface ArrayFrame extends SearchFrame<number> {
  /** Every probe so far, in order. Revisited positions appear again. */
  probes: Probe[]
  /** The position inspected by this frame. */
  active: number | null
  /** The inspected value, when this frame compares it with the target. */
  comparison: Probe | null
  match: number | null
  markers: ArrayMarker[]
  /** Indices that can still hold the target. Null means "no range is tracked". */
  candidates: IndexRange | null
  /** Range outlined below the array. */
  bracket: (IndexRange & { label: string }) | null
  blocks: IndexRange[]
  selectedBlock: number | null
  /** Labels left behind at earlier probes, such as doubling distances. */
  trail: { index: number; label: string }[]
  scale: ValueScale | null
  phase: string | null
}

export interface ArraySearchAlgorithm extends SearchAlgorithm<ArraySearchInput, ArrayFrame, number> {
  requiresSorted: boolean
}

type FrameDetails = Partial<Omit<ArrayFrame, 'codeLine' | 'note' | 'probes'>>

export interface ArrayRecorder extends ArraySearchInput {
  frames: ArrayFrame[]
  /** Read one array position for a search decision, and count it. */
  probe: (index: number) => number
  push: (codeLine: number, note: string, details?: FrameDetails) => void
  /** Record the return value and finish the trace. */
  finish: (codeLine: number, result: number, note: string, details?: FrameDetails) => ArrayFrame[]
}

export function createArrayRecorder({ values, target }: ArraySearchInput): ArrayRecorder {
  const frames: ArrayFrame[] = []
  const probes: Probe[] = []

  const push: ArrayRecorder['push'] = (codeLine, note, details) => {
    frames.push({
      active: null, comparison: null, match: null, markers: [], candidates: null, bracket: null,
      blocks: [], selectedBlock: null, trail: [], scale: null, phase: null, outcome: null,
      ...details,
      codeLine, note, probes: [...probes],
    })
  }

  return {
    values, target, frames, push,
    probe(index) {
      probes.push({ index, value: values[index] })
      return values[index]
    },
    finish(codeLine, result, note, details) {
      const found = result !== -1
      push(codeLine, note, {
        ...details,
        match: found ? result : null,
        outcome: {
          found, value: result,
          label: found ? `${target} is at index ${result}` : `${target} is not in the array`,
        },
      })
      return frames
    },
  }
}

/** "11 is less than 23", used by every comparison so the wording is consistent. */
export function relation(value: number, target: number): string {
  if (value === target) return `${value} equals the target`
  return `${value} is ${value < target ? 'less' : 'greater'} than ${target}`
}

export function indices({ low, high }: IndexRange): string {
  return low === high ? `index ${low}` : `indices ${low}–${high}`
}

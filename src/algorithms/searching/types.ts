import type { AlgorithmMeta } from '../../engine/types.ts'

/** What the algorithm returned. Only the last frame of a trace has one. */
export interface Outcome<R> {
  found: boolean
  /** The exact return value of the displayed code. */
  value: R
  /** Plain-language version of the return value. */
  label: string
}

/** State every searching frame carries, whatever structure is being searched. */
export interface SearchFrame<R = unknown> {
  /** 0-based line in the algorithm's `code`. */
  codeLine: number
  note: string
  outcome: Outcome<R> | null
}

export interface SearchPreset<I, R> {
  label: string
  input: I
  expected: R
}

/** A pure description of a search: no React, no timing. */
export interface SearchAlgorithm<I, F extends SearchFrame<R>, R> {
  meta: AlgorithmMeta
  code: string[]
  presets: SearchPreset<I, R>[]
  /** Deterministic: the same input always yields the same complete frames. */
  generate: (input: I) => F[]
}

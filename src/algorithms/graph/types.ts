import type { AlgorithmMeta } from '../../engine/types.ts'

export interface Vertex {
  id: string
  /** Fixed drawing position, in the units of `CANVAS`. */
  x: number
  y: number
}

export interface Edge {
  id: string
  from: string
  to: string
  weight: number
}

/**
 * An undirected weighted graph. Array order is meaningful: edge order breaks
 * weight ties, and vertex order decides where Prim starts its next component.
 */
export interface Graph {
  vertices: readonly Vertex[]
  edges: readonly Edge[]
}

export interface GraphPreset {
  id: string
  label: string
  description: string
  graph: Graph
  /** Default starting vertex for Prim. */
  start: string
}

export type GraphPhase =
  | 'setup' | 'sort' | 'consider' | 'accept' | 'reject'
  | 'start' | 'candidates' | 'select' | 'component-done'
  | 'done'

export interface SpanningResult {
  edges: string[]
  total: number
  components: string[][]
}

/** A complete snapshot. Nothing in it depends on the frames around it. */
export interface GraphFrame {
  phase: GraphPhase
  /** 0-based line in the algorithm's `code`. */
  codeLine: number
  note: string
  /** The edge being considered, selected, accepted, or rejected. */
  edge: string | null
  /** The vertices this step is about. */
  active: string[]
  /** Edge ids in the order the edge list shows them. */
  order: string[]
  accepted: string[]
  rejected: string[]
  total: number
  /** Kruskal: every disjoint set. Prim: the components started so far. */
  components: string[][]
  /** Prim only. */
  visited: string[]
  /** Prim only: edges with exactly one visited endpoint. */
  candidates: string[]
  /** Kruskal only: the accepted path that already joins a rejected edge's endpoints. */
  path: string[]
  /** Prim only: the vertex the current component starts from. */
  root: string | null
  /** Only the last frame has a result. */
  result: SpanningResult | null
}

/** A pure description of an algorithm: no React, no timing. */
export interface GraphAlgorithm {
  meta: AlgorithmMeta
  code: string[]
  /** Whether `start` affects the trace. */
  usesStart: boolean
  generate: (graph: Graph, start: string) => GraphFrame[]
}

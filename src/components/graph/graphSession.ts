import { createContext, useContext } from 'react'

/** The graph being studied. Always valid, and shared by every graph visualizer. */
export interface GraphSession {
  presetId: string
  /** Weight edits by edge id. Edges without one use the preset's weight. */
  weights: Readonly<Record<string, number>>
  /** Starting vertex for Prim. */
  start: string
}

export interface GraphSessionStore {
  session: GraphSession
  setSession: (session: GraphSession) => void
}

export const GraphSessionContext = createContext<GraphSessionStore | null>(null)

export function useGraphSession(): GraphSessionStore {
  const store = useContext(GraphSessionContext)
  if (!store) throw new Error('useGraphSession needs a GraphSection above it')
  return store
}

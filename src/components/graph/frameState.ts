import type { GraphFrame } from '../../algorithms/graph/types'

export type EdgeState = 'idle' | 'active' | 'accepted' | 'rejected' | 'candidate' | 'path'

/** How an edge looks in a frame. The canvas and the edge list both use this. */
export function edgeState(frame: GraphFrame, id: string): EdgeState {
  if (frame.accepted.includes(id)) return frame.path.includes(id) ? 'path' : 'accepted'
  if (frame.rejected.includes(id)) return 'rejected'
  if (frame.edge === id) return 'active'
  if (frame.candidates.includes(id)) return 'candidate'
  return 'idle'
}

export const EDGE_SYMBOL: Record<EdgeState, string> = {
  idle: '', active: '▸', accepted: '✓', rejected: '✕', candidate: '?', path: '✓',
}

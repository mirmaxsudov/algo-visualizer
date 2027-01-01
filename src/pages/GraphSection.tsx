import { Outlet } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { graphPresets } from '../algorithms/graph/presets'
import { GraphSessionContext } from '../components/graph/graphSession'
import type { GraphSession } from '../components/graph/graphSession'

/** Stays mounted across /graph pages, so switching algorithms keeps the graph. */
export function GraphSection() {
  const [session, setSession] = useState<GraphSession>({
    presetId: graphPresets[0].id, weights: {}, start: graphPresets[0].start,
  })
  const store = useMemo(() => ({ session, setSession }), [session])
  return <GraphSessionContext value={store}><Outlet /></GraphSessionContext>
}

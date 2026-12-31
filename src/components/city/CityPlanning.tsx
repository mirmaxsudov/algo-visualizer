import type { CityAlgorithm, CityNetwork, CityStep } from '../../algorithms/city/types'
import { CodePanel } from '../CodePanel'
import type { Player } from '../../engine/usePlayer'
import { cityButton, cityControl, cityPrimary } from './CitySettings'
import { clockText, duration } from './cityFormat'

const codeLines: Record<CityStep['kind'], number> = {
  ready: -1, seed: 1, expand: 3, evaluate: 7, relax: 9, found: 4, unreachable: 10,
}

export function CityAlgorithmCode({ algorithm, step }: { algorithm: CityAlgorithm; step: CityStep }) {
  const aStar = algorithm === 'astar'
  const code = [
    'ETA[start] = departure',
    'open.add(start)',
    'while open is not empty:',
    aStar ? '  node = min(ETA + h)' : '  node = min(ETA)',
    '  if node == goal: return route',
    '  for road in outgoing(node):',
    '    if road.closed: continue',
    '    at = cross(road, ETA[node])',
    '    if at < ETA[road.to]:',
    '      update(road, at)',
    'return noRoute',
  ]
  return (
    <section aria-label="Routing algorithm code" className="rounded-xl border border-border bg-surface p-3">
      <h2 className="text-sm font-semibold">{aStar ? 'Time-dependent A*' : 'Time-dependent Dijkstra'}</h2>
      <p className="my-2 text-xs leading-relaxed text-text-muted">
        {aStar ? 'Ranks arrivals by time so far plus straight-line distance divided by the fastest speed limit.' : 'Expands the intersection with the earliest known arrival time.'}
        {' '}Crossing adds the signal wait at that arrival time, then the road travel time.
      </p>
      <CodePanel code={code} activeLine={step.kind === 'evaluate' && step.leg === null ? 6 : codeLines[step.kind]} syntax />
      <p className="mt-2 text-xs leading-relaxed text-text-muted">Signals gate outgoing roads by direction. This model uses the same wait for a departure regardless of the incoming road.</p>
    </section>
  )
}

function describeStep(step: CityStep, network: CityNetwork, aStar: boolean): string {
  const name = (id: string) => network.nodes.find((node) => node.id === id)?.name ?? id
  switch (step.kind) {
    case 'ready': return 'Play or step through the search. Planning keeps the departure clock fixed.'
    case 'seed': return `Add ${name(step.node)} to the frontier at ${clockText(step.arrival)}.`
    case 'expand': return `Expand ${name(step.node)} at ${clockText(step.arrival)}.${aStar ? ` Remaining-time lower bound ${duration(step.remaining)}.` : ''}`
    case 'evaluate': return step.leg
      ? `${name(step.road.from)} → ${name(step.road.to)}. At ${clockText(step.leg.readyAt)}, wait ${duration(step.leg.wait)} and drive ${duration(step.leg.travel)}.`
      : `Skip the closed road from ${name(step.road.from)} to ${name(step.road.to)}.`
    case 'relax': return `Update ${name(step.leg.road.to)} with arrival at ${clockText(step.leg.arrivesAt)}.`
    case 'found': return `Route found. Forecast arrival at ${clockText(step.route.arrival)}.`
    case 'unreachable': return 'No route available. Reopen a road or choose different intersections.'
  }
}

export function CityPlanning({
  player, network, algorithm, found, onDrive,
}: {
  player: Player<CityStep>
  network: CityNetwork
  algorithm: CityAlgorithm
  found: boolean
  onDrive: () => void
}) {
  const max = player.steps.length - 1
  return (
    <section aria-label="Route search" className="rounded-xl border border-border bg-surface p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor="city-search-timeline" className="text-sm font-semibold">Search timeline</label>
        <span className="font-mono text-xs tabular-nums text-text-muted">{player.index} / {max}</span>
      </div>
      <input id="city-search-timeline" type="range" min={0} max={max} value={player.index} className="my-2 w-full accent-accent" onChange={(event) => player.goTo(event.target.valueAsNumber)} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={cityButton} onClick={player.reset}>Reset search</button>
        <button type="button" className={cityButton} disabled={player.index === 0} onClick={player.stepBack} aria-label="Search step back">◀</button>
        <button type="button" className={cityButton} onClick={player.toggle}>{player.isPlaying ? 'Pause search' : player.isFinished ? 'Replay search' : 'Play search'}</button>
        <button type="button" className={cityButton} disabled={player.isFinished} onClick={player.stepForward} aria-label="Search step forward">▶</button>
        <label className="flex items-center gap-2 text-xs text-text-muted">
          Search speed
          <select className={cityControl} value={player.speed} onChange={(event) => player.setSpeed(Number(event.target.value))}>
            {[1, 2, 4, 8].map((speed) => <option key={speed} value={speed}>{speed}×</option>)}
          </select>
        </label>
        <button type="button" disabled={!found} className={`${cityPrimary} sm:ml-auto`} onClick={onDrive}>Start drive</button>
      </div>
      <p aria-live={player.isPlaying ? 'off' : 'polite'} className="mt-3 border-t border-border pt-2 text-sm text-text-muted">
        {describeStep(player.current ?? { kind: 'ready' }, network, algorithm === 'astar')}
      </p>
    </section>
  )
}

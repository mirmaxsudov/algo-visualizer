import { useEffect, useMemo, useState } from 'react'
import { advanceDrive, carPosition, createDrive, pauseDrive, reviseDrive, startDrive } from '../algorithms/city/driving'
import type { CityDrive } from '../algorithms/city/driving'
import { cityPreset, updateRoad, updateSignal } from '../algorithms/city/network'
import { cityFrame, planCity } from '../algorithms/city/routing'
import type { CityAlgorithm, CityNetwork } from '../algorithms/city/types'
import { CityComparison } from '../components/city/CityComparison'
import { CityDrivePanel } from '../components/city/CityDrivePanel'
import { CityMap } from '../components/city/CityMap'
import { CityAlgorithmCode, CityPlanning } from '../components/city/CityPlanning'
import { CitySettings, cityButton } from '../components/city/CitySettings'
import { clockText, duration, meters } from '../components/city/cityFormat'
import { PathfindingScenarios } from '../components/pathfinding/PathfindingScenarios'
import { usePlayer } from '../engine/usePlayer'

const legend = [
  ['bg-accent', 'Start'], ['bg-swap', 'Goal'], ['bg-pivot', 'Frontier'],
  ['border border-sorted bg-sorted/25', 'Visited'], ['bg-compare', 'Current / car'],
  ['bg-sorted', 'Route'], ['border border-dashed border-swap', 'Closed lane'],
]

export function SmartCity() {
  const [trip, setTrip] = useState(() => cityPreset('commute'))
  const [algorithm, setAlgorithm] = useState<CityAlgorithm>('dijkstra')
  const [selectedRoad, setSelectedRoad] = useState('civic-library')
  const [selectedSignal, setSelectedSignal] = useState('civic')
  const [drive, setDrive] = useState<CityDrive | null>(null)
  const [speed, setSpeed] = useState(4)
  const [showSettings, setShowSettings] = useState(false)
  const [showCode, setShowCode] = useState(false)
  const search = useMemo(() => planCity(trip, algorithm), [trip, algorithm])
  const player = usePlayer(search.steps, 170)
  const frame = useMemo(() => cityFrame(search.steps, player.index), [search, player.index])
  const running = drive?.status === 'running'
  const clock = drive?.clock ?? trip.departure
  const route = drive ? drive.route : player.isFinished ? search.route : null
  const visibleStart = drive?.lastReplan?.intersection ?? trip.start

  useEffect(() => {
    if (!running) return
    let previous: number | undefined
    let id: number
    function tick(time: number) {
      if (previous !== undefined) {
        const elapsed = Math.min((time - previous) / 1000, 0.1) * speed
        setDrive((value) => value && advanceDrive(value, elapsed))
      }
      previous = time
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [running, speed])

  function resetSimulation() {
    setDrive(null)
    player.reset()
    setTrip(cityPreset('commute'))
    setAlgorithm('dijkstra')
    setSelectedRoad('civic-library')
    setSelectedSignal('civic')
    setSpeed(4)
    player.setSpeed(1)
  }

  function reviseNetwork(network: CityNetwork) {
    player.reset()
    setTrip((previous) => Object.freeze({ ...previous, network }))
    setDrive((previous) => previous && reviseDrive(previous, network))
  }

  return (
    <>
      <PathfindingScenarios active="city" />
      <div className="mx-auto max-w-[90rem] px-3 py-5 sm:px-6 lg:px-8">
        <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Smart City Simulation</h1>
            <p className="mt-1 text-sm text-text-muted">Plan the earliest arrival, then drive the route through traffic and timed signals.</p>
          </div>
          <button
            type="button"
            className={`${cityButton} shrink-0 self-start focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:self-center`}
            onClick={resetSimulation}
          >
            Reset simulation
          </button>
        </header>
        <div className="grid items-start gap-3 lg:grid-cols-[13rem_minmax(0,1fr)] xl:grid-cols-[13.5rem_minmax(0,1fr)_minmax(16rem,21%)]">
          <aside aria-label="City settings" className="min-w-0 lg:row-span-2 xl:row-span-1">
            <button type="button" aria-expanded={showSettings} aria-controls="city-settings" className="w-full rounded-xl border border-border bg-surface p-3 text-left text-sm font-semibold lg:hidden" onClick={() => setShowSettings(!showSettings)}>
              Trip and road settings <span aria-hidden="true" className="float-right">{showSettings ? '−' : '+'}</span>
            </button>
            <div id="city-settings" className={`${showSettings ? 'mt-2 block' : 'hidden'} lg:mt-0 lg:block`}>
              <CitySettings
                trip={trip} algorithm={algorithm} selectedRoad={selectedRoad} selectedSignal={selectedSignal}
                clock={clock} driving={drive !== null}
                onTrip={(patch) => setTrip((previous) => Object.freeze({ ...previous, ...patch }))}
                onAlgorithm={setAlgorithm}
                onPreset={(preset) => { setTrip(cityPreset(preset)); setSelectedRoad('civic-library'); setSelectedSignal('civic') }}
                onRoadSelection={setSelectedRoad}
                onRoad={(patch) => reviseNetwork(updateRoad(trip.network, selectedRoad, patch))}
                onSignalSelection={setSelectedSignal}
                onSignal={(patch) => reviseNetwork(updateSignal(trip.network, selectedSignal, patch))}
              />
            </div>
          </aside>
          <div className="grid min-w-0 gap-3">
            <section aria-labelledby="city-map-title" className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface">
              <div className="flex flex-wrap items-baseline justify-between gap-2 px-3 py-3 sm:px-4">
                <h2 id="city-map-title" className="font-semibold">Street network</h2>
                <p className="text-xs text-text-muted">{drive ? 'Simulation clock' : 'Departure clock'} <time aria-label={drive ? 'Simulation clock' : 'Departure clock'} className="ml-1 font-mono text-sm text-text">{clockText(clock)}</time></p>
              </div>
              <CityMap
                network={trip.network} start={visibleStart} goal={trip.goal} clock={clock}
                frame={drive ? undefined : frame} route={route}
                car={drive ? carPosition(drive) : undefined} activeRoad={drive?.active?.road.id}
                selectedRoad={selectedRoad} onRoad={(id) => { setSelectedRoad(id); setShowSettings(true) }}
              />
              <p className="px-3 pt-2 text-xs text-text-muted sm:hidden">Scroll the map to see the full street network.</p>
              <ul aria-label="Street map legend" className="flex flex-wrap gap-x-3 gap-y-1 px-3 py-3 text-xs text-text-muted sm:px-4">
                {legend.map(([color, label]) => (
                  <li key={label} className="flex items-center gap-1.5"><span aria-hidden="true" className={`size-2.5 rounded-sm ${color}`} />{label}</li>
                ))}
                <li>Signal lamps show east–west, then north–south.</li>
              </ul>
              <dl className="grid grid-cols-2 gap-2 border-t border-border px-3 py-3 text-xs sm:grid-cols-4 sm:px-4">
                {[
                  ['Forecast arrival', route ? clockText(route.arrival) : '–'],
                  [drive ? 'Planned signal wait' : 'Forecast signal wait', route ? duration(route.wait) : '–'],
                  ['Route distance', route ? meters(route.distance) : '–'],
                  [drive ? 'Planned driving time' : 'Expanded intersections', drive ? route ? duration(route.travel) : '–' : frame.visited.size],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-text-muted">{label}</dt>
                    <dd className="mt-0.5 font-mono text-sm tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
            {drive ? (
              <CityDrivePanel
                drive={drive} speed={speed} onSpeed={setSpeed}
                onToggle={() => setDrive((value) => value && (value.status === 'running' ? pauseDrive(value) : startDrive(value)))}
                onReset={() => { setDrive(null); player.reset() }}
              />
            ) : (
              <CityPlanning
                player={player} network={trip.network} algorithm={algorithm} found={Boolean(search.route)}
                onDrive={() => { player.goTo(search.steps.length - 1); setDrive(startDrive(createDrive(trip, algorithm, search.route))) }}
              />
            )}
          </div>
          <aside aria-label="Routing explanation" className="min-w-0">
            <button type="button" aria-expanded={showCode} aria-controls="city-code" className="w-full rounded-xl border border-border bg-surface p-3 text-left text-sm font-semibold xl:hidden" onClick={() => setShowCode(!showCode)}>
              Routing explanation and code <span aria-hidden="true" className="float-right">{showCode ? '−' : '+'}</span>
            </button>
            <div id="city-code" className={`${showCode ? 'mt-2 block' : 'hidden'} xl:mt-0 xl:block`}>
              <CityAlgorithmCode algorithm={algorithm} step={drive ? { kind: 'ready' } : player.current ?? { kind: 'ready' }} />
            </div>
          </aside>
        </div>
        <div className="mt-3"><CityComparison trip={trip} /></div>
      </div>
    </>
  )
}

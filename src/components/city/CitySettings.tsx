import { presets } from '../../algorithms/city/network'
import type { CityPreset } from '../../algorithms/city/network'
import { effectiveSpeed, MAX_GREEN_SECONDS, MIN_GREEN_SECONDS, signalCycleLength, signalStatus } from '../../algorithms/city/timing'
import type { CityAlgorithm, CityRoad, CitySignal, CityTrip, Traffic } from '../../algorithms/city/types'
import { clockText, duration, meters, readClock } from './cityFormat'

export const cityControl = 'rounded-md border border-border bg-bg px-2.5 py-1.5 text-sm text-text disabled:opacity-50'
export const cityButton = 'rounded-md border border-border px-3 py-2 text-sm text-text hover:bg-surface-2 disabled:opacity-40'
export const cityPrimary = 'rounded-md bg-accent px-3 py-2 text-sm font-semibold text-bg hover:bg-accent-soft disabled:opacity-40'

interface CitySettingsProps {
  trip: CityTrip
  algorithm: CityAlgorithm
  selectedRoad: string
  selectedSignal: string
  clock: number
  driving: boolean
  onTrip: (patch: Partial<Pick<CityTrip, 'start' | 'goal' | 'departure'>>) => void
  onAlgorithm: (algorithm: CityAlgorithm) => void
  onPreset: (preset: CityPreset) => void
  onRoadSelection: (id: string) => void
  onRoad: (patch: Partial<Pick<CityRoad, 'closed' | 'speedKph' | 'traffic'>>) => void
  onSignalSelection: (id: string) => void
  onSignal: (patch: Partial<CitySignal>) => void
}

export function CitySettings({
  trip, algorithm, selectedRoad, selectedSignal, clock, driving, onTrip, onAlgorithm, onPreset,
  onRoadSelection, onRoad, onSignalSelection, onSignal,
}: CitySettingsProps) {
  const { network } = trip
  const labels = new Map(network.nodes.map(({ id, name }) => [id, name]))
  const road = network.roads.find(({ id }) => id === selectedRoad)!
  const signalNode = network.nodes.find(({ id }) => id === selectedSignal)!
  const signal = signalNode.signal!
  const status = signalStatus(signal, clock)
  const cycle = signalCycleLength(signal)
  const label = 'grid gap-1 text-xs font-medium text-text-muted'

  return (
    <div className="grid gap-3">
      <fieldset disabled={driving} className="min-w-0 rounded-xl border border-border bg-surface p-3">
        <legend className="px-1 text-sm font-semibold">Trip setup</legend>
        <div className="grid gap-2">
          {(['start', 'goal'] as const).map((endpoint) => (
            <label key={endpoint} className={label}>
              {endpoint === 'start' ? 'Start intersection' : 'Goal intersection'}
              <select className={cityControl} value={trip[endpoint]} onChange={(event) => onTrip({ [endpoint]: event.target.value })}>
                {network.nodes.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
          ))}
          <label className={label}>
            Departure time
            <input type="time" step={1} className={cityControl} value={clockText(trip.departure)} onChange={(event) => {
              const departure = readClock(event.target.value)
              if (Number.isFinite(departure)) onTrip({ departure })
            }} />
          </label>
          <label className={label}>
            Routing algorithm
            <select className={cityControl} value={algorithm} onChange={(event) => onAlgorithm(event.target.value as CityAlgorithm)}>
              <option value="dijkstra">Dijkstra</option>
              <option value="astar">A*</option>
            </select>
          </label>
          <label className={label}>
            Load a preset
            <select className={cityControl} value="" onChange={(event) => onPreset(event.target.value as CityPreset)}>
              <option value="" disabled>Choose a preset</option>
              {presets.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
        </div>
      </fieldset>
      <fieldset className="min-w-0 rounded-xl border border-border bg-surface p-3">
        <legend className="px-1 text-sm font-semibold">Roads and signals</legend>
        <div className="grid gap-2">
          <label className={label}>
            Directed road
            <select className={`${cityControl} w-full min-w-0`} value={selectedRoad} onChange={(event) => onRoadSelection(event.target.value)}>
              {network.roads.map(({ id, from, to }) => <option key={id} value={id}>{labels.get(from)} → {labels.get(to)}</option>)}
            </select>
          </label>
          <p className="text-xs text-text-muted">{road.name} · {meters(road.distance)} · {effectiveSpeed(road).toFixed(1)} km/h effective</p>
          <label className={label}>
            Speed limit (km/h)
            <input type="range" min={15} max={70} step={1} value={road.speedKph}
              aria-valuetext={`${road.speedKph} kilometers per hour`} className="accent-accent"
              onChange={(event) => onRoad({ speedKph: event.target.valueAsNumber })} />
            <span className="font-mono text-text">{road.speedKph} km/h</span>
          </label>
          <label className={label}>
            Traffic
            <select className={cityControl} value={road.traffic} onChange={(event) => onRoad({ traffic: event.target.value as Traffic })}>
              <option value="free">Free flow (100%)</option>
              <option value="busy">Busy (65%)</option>
              <option value="heavy">Heavy (40%)</option>
            </select>
          </label>
          <label className="flex min-h-8 items-center gap-2 text-sm">
            <input type="checkbox" checked={road.closed} className="accent-accent" onChange={(event) => onRoad({ closed: event.target.checked })} />
            Road closed
          </label>
          <label className={`${label} border-t border-border pt-3`}>
            Signal intersection
            <select className={cityControl} value={selectedSignal} onChange={(event) => onSignalSelection(event.target.value)}>
              {network.nodes.filter((node) => node.signal).map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          <label className="flex min-h-8 items-center gap-2 text-sm">
            <input type="checkbox" checked={signal.enabled} className="accent-accent" onChange={(event) => onSignal({ enabled: event.target.checked })} />
            Signal enabled
          </label>
          {([
            ['eastWestGreen', 'East–west green duration'],
            ['northSouthGreen', 'North–south green duration'],
          ] as const).map(([key, title]) => (
            <label key={key} className={label}>
              {title}
              <input type="range" min={MIN_GREEN_SECONDS} max={MAX_GREEN_SECONDS} step={1}
                value={signal[key]} disabled={!signal.enabled}
                aria-valuetext={`${signal[key]} seconds`} className="accent-accent disabled:opacity-40"
                onChange={(event) => onSignal({ [key]: event.target.valueAsNumber })} />
              <span aria-hidden="true" className="font-mono text-text">{signal[key]} s</span>
            </label>
          ))}
          <label className={label}>
            East–west green offset (s)
            <input type="range" min={0} max={cycle - 1} step={1} value={signal.offset} disabled={!signal.enabled}
              aria-valuetext={`${signal.offset} seconds`} className="accent-accent disabled:opacity-40"
              onChange={(event) => onSignal({ offset: event.target.valueAsNumber })} />
            <span aria-hidden="true" className="font-mono text-text">{signal.offset} s</span>
          </label>
          <p className="text-xs leading-relaxed text-text-muted">
            {status ? `${status.phase === 'east-west' ? 'East–west' : 'North–south'} is green for ${duration(status.remaining)}.` : 'Signal off.'}
            {' '}{cycle} s cycle. The two directions alternate, and the offset sets when east–west green begins within the cycle.
          </p>
        </div>
      </fieldset>
    </div>
  )
}

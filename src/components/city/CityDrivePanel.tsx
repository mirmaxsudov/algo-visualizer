import type { CityDrive } from '../../algorithms/city/driving'
import { clockText, duration, meters } from './cityFormat'
import { cityButton, cityControl, cityPrimary } from './CitySettings'

export function CityDrivePanel({
  drive, speed, onSpeed, onToggle, onReset,
}: {
  drive: CityDrive
  speed: number
  onSpeed: (speed: number) => void
  onToggle: () => void
  onReset: () => void
}) {
  const name = (id: string) => drive.network.nodes.find((node) => node.id === id)?.name ?? id
  const next = drive.route?.legs[drive.nextLeg]
  const signalWait = !drive.active && next && drive.clock < next.entersAt
  const paused = drive.status === 'paused'
  const at = name(drive.intersection)
  const status = drive.status === 'arrived' ? `Arrived at ${at}.`
    : drive.status === 'blocked' ? `No route from ${at}. Reopen a road to continue.`
    : signalWait ? `${paused ? 'Paused at' : 'Waiting at'} the red signal at ${at}.`
    : drive.active ? `${paused ? 'Paused on' : 'Driving on'} ${drive.active.road.name} toward ${name(drive.active.road.to)}.`
    : `${paused ? 'Paused' : 'Ready to depart'} at ${at}.`

  return (
    <section aria-label="Drive simulation" className="rounded-xl border border-border bg-surface p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Drive simulation</h2>
          <p role="status" className={`mt-1 text-sm ${signalWait || drive.status === 'blocked' ? 'text-compare' : 'text-text-muted'}`}>{status}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={cityPrimary} disabled={drive.status === 'arrived' || drive.status === 'blocked'} onClick={onToggle}>
            {drive.status === 'running' ? 'Pause drive' : 'Resume drive'}
          </button>
          <button type="button" className={cityButton} onClick={onReset}>Reset drive</button>
          <label className="flex items-center gap-2 text-xs text-text-muted">
            Clock speed
            <select className={cityControl} value={speed} onChange={(event) => onSpeed(Number(event.target.value))}>
              {[0.5, 1, 2, 4, 8, 16].map((value) => <option key={value} value={value}>{value}×</option>)}
            </select>
          </label>
        </div>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3 text-xs sm:grid-cols-4">
        {[
          ['Actual wait', duration(drive.wait)],
          ['Actual driving time', duration(drive.travel)],
          ['Distance driven', meters(drive.distance)],
          ['Actual arrival', drive.status === 'arrived' ? clockText(drive.clock) : '–'],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-text-muted">{label}</dt>
            <dd className="mt-0.5 font-mono text-sm tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {signalWait && <p className="mt-3 text-xs text-text-muted">Green in <span className="font-mono text-compare">{duration(next.entersAt - drive.clock)}</span></p>}
      {drive.needsReplan && <p role="status" className="mt-3 text-xs text-compare">Road or signal changed. The car will finish this edge and replan at the next intersection.</p>}
      {!drive.needsReplan && drive.lastReplan && (
        <p className="mt-3 text-xs text-text-muted">Replanned at {name(drive.lastReplan.intersection)} at {clockText(drive.lastReplan.clock)}.</p>
      )}
    </section>
  )
}

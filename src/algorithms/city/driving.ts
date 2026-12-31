import { planCity } from './routing.ts'
import type { CityAlgorithm, CityLeg, CityNetwork, CityRoute, CityTrip } from './types.ts'

type DriveStatus = 'ready' | 'running' | 'paused' | 'arrived' | 'blocked'

export interface CityDrive {
  readonly status: DriveStatus
  readonly network: CityNetwork
  readonly algorithm: CityAlgorithm
  readonly goal: string
  readonly clock: number
  readonly intersection: string
  readonly route: CityRoute | null
  readonly nextLeg: number
  readonly active: CityLeg | null
  readonly needsReplan: boolean
  readonly lastReplan: { intersection: string; clock: number } | null
  readonly wait: number
  readonly travel: number
  readonly distance: number
}

export function createDrive(trip: CityTrip, algorithm: CityAlgorithm, route = planCity(trip, algorithm).route): CityDrive {
  return {
    status: route ? 'ready' : 'blocked', network: trip.network, algorithm, goal: trip.goal,
    clock: trip.departure, intersection: trip.start, route, nextLeg: 0, active: null,
    needsReplan: false, lastReplan: null, wait: 0, travel: 0, distance: 0,
  }
}

export function startDrive(drive: CityDrive): CityDrive {
  if (drive.status !== 'ready' && drive.status !== 'paused') return drive
  return { ...drive, status: drive.intersection === drive.goal && !drive.active ? 'arrived' : 'running' }
}

export function pauseDrive(drive: CityDrive): CityDrive {
  return drive.status === 'running' ? { ...drive, status: 'paused' } : drive
}

function replan(drive: CityDrive): CityDrive {
  const { network, intersection, goal, clock, algorithm } = drive
  const { route } = planCity({ network, start: intersection, goal, departure: clock }, algorithm)
  return {
    ...drive, route, nextLeg: 0, needsReplan: false, lastReplan: { intersection, clock },
    status: intersection === goal ? 'arrived' : !route ? 'blocked' : drive.status === 'blocked' ? 'paused' : drive.status,
  }
}

export function reviseDrive(drive: CityDrive, network: CityNetwork): CityDrive {
  if (drive.status === 'arrived') return { ...drive, network }
  const changed = { ...drive, network }
  // An entered edge retains its original travel time. Apply the latest settings at its end.
  return changed.active ? { ...changed, needsReplan: true } : replan(changed)
}

/** Advance virtual time over exact signal and arrival boundaries, even for a large tick. */
export function advanceDrive(drive: CityDrive, seconds: number): CityDrive {
  if (drive.status !== 'running' || seconds <= 0) return drive
  let next = drive
  const until = drive.clock + seconds
  while (next.status === 'running' && next.clock < until) {
    if (next.active) {
      const leg = next.active
      const clock = Math.min(until, leg.arrivesAt)
      const elapsed = clock - next.clock
      next = {
        ...next, clock, travel: next.travel + elapsed,
        distance: next.distance + leg.road.distance * elapsed / leg.travel,
      }
      if (clock < leg.arrivesAt) break

      next = { ...next, active: null, intersection: leg.road.to, nextLeg: next.nextLeg + 1 }
      if (next.intersection === next.goal) {
        next = { ...next, status: 'arrived', needsReplan: false }
      } else if (next.needsReplan) {
        next = replan(next)
      }
      continue
    }

    const leg = next.route?.legs[next.nextLeg]
    if (!leg) return { ...next, status: 'blocked' }
    const clock = Math.max(next.clock, Math.min(until, leg.entersAt))
    next = { ...next, clock, wait: next.wait + clock - next.clock }
    if (clock >= leg.entersAt) next = { ...next, active: leg }
  }
  return next
}

export function carPosition(drive: CityDrive) {
  const from = drive.network.nodes.find((node) => node.id === drive.intersection)!
  if (!drive.active) return { x: from.x, y: from.y, heading: 0 }
  const to = drive.network.nodes.find((node) => node.id === drive.active?.road.to)!
  const progress = Math.min(1, Math.max(0, (drive.clock - drive.active.entersAt) / drive.active.travel))
  return {
    x: from.x + (to.x - from.x) * progress,
    y: from.y + (to.y - from.y) * progress,
    heading: Math.atan2(to.y - from.y, to.x - from.x) * 180 / Math.PI,
  }
}

import { trafficFactors } from './network.ts'
import type { CityLeg, CityRoad, CitySignal, SignalPhase } from './types.ts'

const HALF_CYCLE = 30
const CYCLE = 2 * HALF_CYCLE

function cyclePosition(signal: CitySignal, time: number) {
  return ((time - signal.offset) % CYCLE + CYCLE) % CYCLE
}

export function greenPhase(signal: CitySignal | undefined, time: number): SignalPhase | null {
  if (!signal?.enabled) return null
  return cyclePosition(signal, time) < HALF_CYCLE ? 'east-west' : 'north-south'
}

/** Signals gate outgoing roads by axis, independent of the road used to arrive. */
export function signalWait(signal: CitySignal | undefined, phase: SignalPhase, time: number): number {
  if (!signal?.enabled || greenPhase(signal, time) === phase) return 0
  const position = cyclePosition(signal, time)
  return (phase === 'east-west' ? CYCLE : HALF_CYCLE) - position
}

export function effectiveSpeed(road: CityRoad): number {
  return road.speedKph * trafficFactors[road.traffic]
}

export function traverse(road: CityRoad, signal: CitySignal | undefined, readyAt: number): CityLeg | null {
  if (road.closed) return null
  const wait = signalWait(signal, road.phase, readyAt)
  const travel = road.distance / (effectiveSpeed(road) / 3.6)
  const entersAt = readyAt + wait
  return { road, readyAt, entersAt, arrivesAt: entersAt + travel, wait, travel }
}

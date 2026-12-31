import type { CityLeg, CityRoad, CitySignal, SignalPhase, Traffic } from './types.ts'

export const MIN_GREEN_SECONDS = 5
export const MAX_GREEN_SECONDS = 120
export const DEFAULT_GREEN_SECONDS = 30

const trafficFactors: Readonly<Record<Traffic, number>> = { free: 1, busy: 0.65, heavy: 0.4 }

export function signalCycleLength(signal: CitySignal) {
  return signal.eastWestGreen + signal.northSouthGreen
}

function modulo(value: number, cycle: number) {
  const remainder = value % cycle
  return remainder === 0 ? 0 : remainder < 0 ? remainder + cycle : remainder
}

export function normalizeSignal(signal: CitySignal): CitySignal {
  const bounded = (duration: number) => Number.isFinite(duration)
    ? Math.min(MAX_GREEN_SECONDS, Math.max(MIN_GREEN_SECONDS, Math.round(duration)))
    : DEFAULT_GREEN_SECONDS
  const next = {
    ...signal,
    eastWestGreen: bounded(signal.eastWestGreen),
    northSouthGreen: bounded(signal.northSouthGreen),
  }
  const offset = Number.isFinite(signal.offset) ? Math.round(signal.offset) : 0
  return { ...next, offset: modulo(offset, signalCycleLength(next)) }
}

export function signalStatus(signal: CitySignal | undefined, time: number): { phase: SignalPhase; remaining: number } | null {
  if (!signal?.enabled) return null
  const cycle = signalCycleLength(signal)
  const position = modulo(time - signal.offset, cycle)
  return position < signal.eastWestGreen
    ? { phase: 'east-west', remaining: signal.eastWestGreen - position }
    : { phase: 'north-south', remaining: cycle - position }
}

export function greenPhase(signal: CitySignal | undefined, time: number): SignalPhase | null {
  return signalStatus(signal, time)?.phase ?? null
}

/** Signals gate outgoing roads by axis, independent of the road used to arrive. */
export function signalWait(signal: CitySignal | undefined, phase: SignalPhase, time: number): number {
  const status = signalStatus(signal, time)
  return status && status.phase !== phase ? status.remaining : 0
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

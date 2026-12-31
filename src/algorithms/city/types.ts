export type SignalPhase = 'east-west' | 'north-south'
export type Traffic = 'free' | 'busy' | 'heavy'
export type CityAlgorithm = 'dijkstra' | 'astar'

export interface CitySignal {
  readonly enabled: boolean
  readonly eastWestGreen: number
  readonly northSouthGreen: number
  /** Virtual second when the east–west green phase begins, modulo the cycle length. */
  readonly offset: number
}

export interface Intersection {
  readonly id: string
  readonly name: string
  readonly x: number
  readonly y: number
  readonly signal?: CitySignal
}

export interface CityRoad {
  readonly id: string
  readonly name: string
  readonly from: string
  readonly to: string
  readonly phase: SignalPhase
  readonly distance: number
  readonly speedKph: number
  readonly traffic: Traffic
  readonly closed: boolean
}

export interface CityNetwork {
  readonly nodes: readonly Intersection[]
  readonly roads: readonly CityRoad[]
}

export interface CityTrip {
  readonly network: CityNetwork
  readonly start: string
  readonly goal: string
  readonly departure: number
}

export interface CityLeg {
  readonly road: CityRoad
  readonly readyAt: number
  readonly entersAt: number
  readonly arrivesAt: number
  readonly wait: number
  readonly travel: number
}

export interface CityRoute {
  readonly legs: readonly CityLeg[]
  readonly arrival: number
  readonly wait: number
  readonly travel: number
  readonly distance: number
}

export type CityStep =
  | { kind: 'ready' }
  | { kind: 'seed' | 'expand'; node: string; arrival: number; remaining: number }
  | { kind: 'evaluate'; road: CityRoad; leg: CityLeg | null }
  | { kind: 'relax'; leg: CityLeg }
  | { kind: 'found'; route: CityRoute }
  | { kind: 'unreachable' }

export interface CitySearch {
  steps: CityStep[]
  route: CityRoute | null
  visits: number
}

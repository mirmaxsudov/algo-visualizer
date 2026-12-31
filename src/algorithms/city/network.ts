import type { CityNetwork, CityRoad, CitySignal, CityTrip, Intersection } from './types.ts'
import { DEFAULT_GREEN_SECONDS, normalizeSignal } from './timing.ts'

const signal = (offset: number): CitySignal => Object.freeze({
  enabled: true, offset,
  eastWestGreen: DEFAULT_GREEN_SECONDS, northSouthGreen: DEFAULT_GREEN_SECONDS,
})

const nodes = Object.freeze<Intersection[]>([
  { id: 'west', name: 'West Gate', x: 75, y: 95 },
  { id: 'market', name: 'Market', x: 280, y: 95, signal: signal(12) },
  { id: 'museum', name: 'Museum', x: 510, y: 95 },
  { id: 'hill', name: 'Hilltop', x: 735, y: 95, signal: signal(18) },
  { id: 'depot', name: 'Depot', x: 75, y: 260 },
  { id: 'civic', name: 'Civic Center', x: 280, y: 260, signal: signal(0) },
  { id: 'library', name: 'Library', x: 510, y: 260 },
  { id: 'east', name: 'East Gate', x: 735, y: 260 },
  { id: 'harbor', name: 'Harbor', x: 75, y: 425 },
  { id: 'old', name: 'Old Town', x: 280, y: 425 },
  { id: 'park', name: 'Park Gate', x: 510, y: 425, signal: signal(34) },
  { id: 'river', name: 'Riverside', x: 735, y: 425 },
].map((node) => Object.freeze(node)))

interface Street {
  name: string
  from: string
  to: string
  speed: number
  oneWay?: true
}

const streets: Street[] = [
  { name: 'Market Street', from: 'west', to: 'market', speed: 40 },
  { name: 'Market Street', from: 'market', to: 'museum', speed: 40, oneWay: true },
  { name: 'Hill Road', from: 'museum', to: 'hill', speed: 42 },
  { name: 'Central Avenue', from: 'depot', to: 'civic', speed: 54 },
  { name: 'Central Avenue', from: 'civic', to: 'library', speed: 50 },
  { name: 'Central Avenue', from: 'library', to: 'east', speed: 54 },
  { name: 'Harbor Drive', from: 'harbor', to: 'old', speed: 40 },
  { name: 'Harbor Drive', from: 'old', to: 'park', speed: 40 },
  { name: 'Riverside Drive', from: 'park', to: 'river', speed: 48, oneWay: true },
  { name: 'West Boulevard', from: 'west', to: 'depot', speed: 42 },
  { name: 'West Boulevard', from: 'depot', to: 'harbor', speed: 48 },
  { name: 'Civic Street', from: 'market', to: 'civic', speed: 40 },
  { name: 'Civic Street', from: 'old', to: 'civic', speed: 38, oneWay: true },
  { name: 'Museum Lane', from: 'museum', to: 'library', speed: 36, oneWay: true },
  { name: 'Park Road', from: 'library', to: 'park', speed: 42 },
  { name: 'East Boulevard', from: 'hill', to: 'east', speed: 40 },
  { name: 'East Boulevard', from: 'east', to: 'river', speed: 44 },
]

function road(street: Street, from: string, to: string): CityRoad {
  const a = nodes.find((node) => node.id === from)!
  const b = nodes.find((node) => node.id === to)!
  return Object.freeze({
    id: `${from}-${to}`, name: street.name, from, to,
    phase: a.y === b.y ? 'east-west' : 'north-south',
    distance: Math.hypot(a.x - b.x, a.y - b.y), speedKph: street.speed, traffic: 'free', closed: false,
  })
}

export const cityNetwork: CityNetwork = Object.freeze({
  nodes,
  roads: Object.freeze(streets.flatMap((street) => [
    road(street, street.from, street.to),
    ...(street.oneWay ? [] : [road(street, street.to, street.from)]),
  ])),
})

export const presets = [
  { id: 'commute', label: 'Red light commute' },
  { id: 'roadworks', label: 'Central Avenue works' },
  { id: 'free', label: 'Free flow' },
] as const

export type CityPreset = (typeof presets)[number]['id']

export function cityPreset(preset: CityPreset): CityTrip {
  let network = cityNetwork
  if (preset === 'roadworks') network = updateRoad(network, 'civic-library', { closed: true })
  if (preset === 'free') {
    network = Object.freeze({
      ...network,
      nodes: Object.freeze(network.nodes.map((node) => node.signal
        ? Object.freeze({ ...node, signal: Object.freeze({ ...node.signal, enabled: false }) })
        : node)),
    })
  }
  return Object.freeze({ network, start: 'depot', goal: 'east', departure: 8 * 3600 + 40 })
}

export function updateRoad(
  network: CityNetwork, id: string, patch: Partial<Pick<CityRoad, 'closed' | 'speedKph' | 'traffic'>>,
): CityNetwork {
  const roads = network.roads.map((edge) => edge.id === id ? Object.freeze({ ...edge, ...patch }) : edge)
  return Object.freeze({ ...network, roads: Object.freeze(roads) })
}

export function updateSignal(network: CityNetwork, id: string, patch: Partial<CitySignal>): CityNetwork {
  const next = network.nodes.map((node) => node.id === id && node.signal
    ? Object.freeze({ ...node, signal: Object.freeze(normalizeSignal({ ...node.signal, ...patch })) })
    : node)
  return Object.freeze({ ...network, nodes: Object.freeze(next) })
}

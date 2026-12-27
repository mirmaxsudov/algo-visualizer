import { traverse } from './timing.ts'
import type { CityAlgorithm, CityLeg, CityRoute, CitySearch, CityStep, CityTrip } from './types.ts'

function assembleRoute(parent: ReadonlyMap<string, CityLeg>, goal: string, arrival: number): CityRoute {
  const legs: CityLeg[] = []
  for (let leg = parent.get(goal); leg; leg = parent.get(leg.road.from)) legs.push(leg)
  legs.reverse()
  return {
    legs, arrival,
    wait: legs.reduce((sum, leg) => sum + leg.wait, 0),
    travel: legs.reduce((sum, leg) => sum + leg.travel, 0),
    distance: legs.reduce((sum, leg) => sum + leg.road.distance, 0),
  }
}

/** FIFO travel times let the earliest arrival dominate all later labels at a node. */
export function planCity(trip: CityTrip, algorithm: CityAlgorithm): CitySearch {
  const { network, start, goal, departure } = trip
  const steps: CityStep[] = [{ kind: 'ready' }]
  const nodes = new Map(network.nodes.map((node) => [node.id, node]))
  const target = nodes.get(goal)
  const outgoing = new Map(network.nodes.map((node) => [node.id, [] as (typeof network.roads)[number][]]))
  for (const road of network.roads) outgoing.get(road.from)?.push(road)
  const maxMetersPerSecond = Math.max(1, ...network.roads.map((road) => road.speedKph / 3.6))
  const estimate = (id: string) => {
    if (algorithm === 'dijkstra' || !target) return 0
    const node = nodes.get(id)!
    return Math.hypot(node.x - target.x, node.y - target.y) / maxMetersPerSecond
  }

  if (!nodes.has(start) || !target) {
    steps.push({ kind: 'unreachable' })
    return { steps, route: null, visits: 0 }
  }

  const best = new Map([[start, departure]])
  const frontier = new Set([start])
  const parent = new Map<string, CityLeg>()
  let visits = 0
  steps.push({ kind: 'seed', node: start, arrival: departure, remaining: estimate(start) })

  while (frontier.size) {
    // This small graph uses a linear minimum selection with stable insertion order.
    let current = ''
    let lowest = Infinity
    for (const node of frontier) {
      const priority = best.get(node)! + estimate(node)
      if (priority < lowest) {
        current = node
        lowest = priority
      }
    }
    frontier.delete(current)
    const arrival = best.get(current)!
    visits++
    steps.push({ kind: 'expand', node: current, arrival, remaining: estimate(current) })
    if (current === goal) {
      const route = assembleRoute(parent, goal, arrival)
      steps.push({ kind: 'found', route })
      return { steps, route, visits }
    }

    for (const road of outgoing.get(current)!) {
      const leg = traverse(road, nodes.get(current)?.signal, arrival)
      steps.push({ kind: 'evaluate', road, leg })
      if (!leg || leg.arrivesAt >= (best.get(road.to) ?? Infinity)) continue
      best.set(road.to, leg.arrivesAt)
      parent.set(road.to, leg)
      frontier.add(road.to)
      steps.push({ kind: 'relax', leg })
    }
  }
  steps.push({ kind: 'unreachable' })
  return { steps, route: null, visits }
}

export function cityFrame(steps: readonly CityStep[], index: number) {
  const frontier = new Set<string>()
  const visited = new Set<string>()
  const labels = new Map<string, number>()
  let current: string | null = null
  let road: string | null = null
  for (const step of steps.slice(1, index + 1)) {
    switch (step.kind) {
      case 'seed':
        frontier.add(step.node)
        labels.set(step.node, step.arrival)
        break
      case 'expand':
        current = step.node
        frontier.delete(step.node)
        visited.add(step.node)
        road = null
        break
      case 'evaluate':
        road = step.road.id
        break
      case 'relax':
        frontier.add(step.leg.road.to)
        labels.set(step.leg.road.to, step.leg.arrivesAt)
        break
      case 'found':
      case 'unreachable':
        current = null
        road = null
        break
    }
  }
  return { current, road, frontier, visited, labels }
}

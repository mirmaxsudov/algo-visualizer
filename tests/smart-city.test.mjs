import assert from 'node:assert/strict'
import test from 'node:test'
import { advanceDrive, carPosition, createDrive, pauseDrive, reviseDrive, startDrive } from '../src/algorithms/city/driving.ts'
import { cityPreset, updateRoad, updateSignal } from '../src/algorithms/city/network.ts'
import { cityFrame, planCity } from '../src/algorithms/city/routing.ts'
import { greenPhase, signalCycleLength, signalStatus, signalWait, traverse } from '../src/algorithms/city/timing.ts'

const algorithms = ['dijkstra', 'astar']
const closeTo = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} differs from ${expected}`)
const roadIds = (route) => route.legs.map((leg) => leg.road.id)

function twoPaths(offset, eastWestGreen = 30, northSouthGreen = 30) {
  const nodes = [
    { id: 's', x: 0, y: 0 },
    { id: 'j', x: 50, y: 0, signal: { enabled: true, offset, eastWestGreen, northSouthGreen } },
    { id: 'g', x: 100, y: 0 },
    { id: 'a', x: 0, y: 50 },
    { id: 'b', x: 100, y: 50 },
  ]
  const byId = new Map(nodes.map((node) => [node.id, node]))
  function road(from, to) {
    const a = byId.get(from)
    const b = byId.get(to)
    return {
      id: `${from}-${to}`, from, to, phase: a.y === b.y ? 'east-west' : 'north-south',
      distance: Math.hypot(a.x - b.x, a.y - b.y), speedKph: 36, traffic: 'free', closed: false,
    }
  }
  return {
    network: { nodes, roads: [road('s', 'j'), road('j', 'g'), road('s', 'a'), road('a', 'b'), road('b', 'g')] },
    start: 's', goal: 'g', departure: 0,
  }
}

test('earliest arrival prefers a 20 s detour over 10 s + 25 s wait, but prefers 10 s + 3 s wait', () => {
  for (const algorithm of algorithms) {
    const late = planCity(twoPaths(30), algorithm)
    assert.deepEqual(roadIds(late.route), ['s-a', 'a-b', 'b-g'])
    assert.equal(late.route.arrival, 20)
    assert.equal(late.route.wait, 0)
    assert.equal(late.route.travel, 20)
    const evaluation = late.steps.find((step) => step.kind === 'evaluate' && step.road.id === 'j-g')
    assert.equal(evaluation.leg.wait, 25)

    const early = planCity(twoPaths(8), algorithm)
    assert.deepEqual(roadIds(early.route), ['s-j', 'j-g'])
    assert.equal(early.route.arrival, 13)
    assert.equal(early.route.wait, 3)
    assert.equal(early.route.travel, 10)
  }
})

test('the route checks the actual predicted intersection arrival, including exact phase boundaries', () => {
  const trip = twoPaths(0)
  const signal = trip.network.nodes[1].signal
  assert.equal(greenPhase(signal, 25), 'east-west')
  assert.equal(greenPhase(signal, 30), 'north-south')
  assert.equal(signalWait(signal, 'east-west', 30), 30)
  assert.equal(signalWait(signal, 'north-south', 30), 0)
  assert.equal(signalWait(signal, 'east-west', 60), 0)
  assert.equal(signalWait(signal, 'north-south', 60), 30)
  for (const algorithm of algorithms) {
    const late = planCity({ ...trip, departure: 25 }, algorithm)
    const evaluation = late.steps.find((step) => step.kind === 'evaluate' && step.road.id === 'j-g')
    assert.equal(evaluation.leg.readyAt, 30)
    assert.equal(evaluation.leg.wait, 30)
    assert.equal(late.route.arrival, 45)
    const early = planCity({ ...trip, departure: 55 }, algorithm)
    assert.equal(early.route.legs[1].readyAt, 60)
    assert.equal(early.route.wait, 0)
    assert.equal(early.route.arrival, 65)
  }
})

test('road directions, closures and coincident endpoints are respected', () => {
  const trip = twoPaths(8)
  for (const algorithm of algorithms) {
    assert.equal(planCity({ ...trip, start: 'g', goal: 's' }, algorithm).route, null)
    const closed = updateRoad(trip.network, 'j-g', { closed: true })
    assert.deepEqual(roadIds(planCity({ ...trip, network: closed }, algorithm).route), ['s-a', 'a-b', 'b-g'])
    const unreachable = updateRoad(closed, 'b-g', { closed: true })
    assert.equal(planCity({ ...trip, network: unreachable }, algorithm).route, null)
    const arrived = planCity({ ...trip, goal: 's', departure: 12 }, algorithm)
    assert.deepEqual(arrived.route.legs, [])
    assert.equal(arrived.route.arrival, 12)
    assert.equal(arrived.route.distance, 0)
  }
})

test('fixed signals and traffic preserve FIFO and complementary phases across offsets', () => {
  const trip = twoPaths(0)
  for (const [eastWestGreen, northSouthGreen] of [[30, 30], [17, 11], [5, 120]]) {
    for (const offset of [0, 13, eastWestGreen + northSouthGreen - 1]) {
      for (const phase of ['north-south', 'east-west']) {
        const road = { ...trip.network.roads[1], phase, traffic: 'heavy' }
        let previous = -Infinity
        for (let time = -5; time <= 130; time += 0.25) {
          const signal = { enabled: true, offset, eastWestGreen, northSouthGreen }
          const leg = traverse(road, signal, time)
          assert.ok(leg.arrivesAt >= previous && leg.wait >= 0 && leg.travel > 0)
          assert.equal(greenPhase(signal, leg.entersAt), phase)
          assert.notEqual(signalWait(signal, 'east-west', time) === 0, signalWait(signal, 'north-south', time) === 0)
          previous = leg.arrivesAt
        }
      }
    }
  }
})

test('an asymmetric cycle switches at exact boundaries and counts down to the next green', () => {
  const { network } = twoPaths(8, 17, 11)
  const signal = network.nodes[1].signal
  assert.equal(signalCycleLength(signal), 28)
  assert.deepEqual(signalStatus(signal, 7), { phase: 'north-south', remaining: 1 })
  assert.deepEqual(signalStatus(signal, 8), { phase: 'east-west', remaining: 17 })
  assert.deepEqual(signalStatus(signal, 24.75), { phase: 'east-west', remaining: 0.25 })
  assert.deepEqual(signalStatus(signal, 25), { phase: 'north-south', remaining: 11 })
  assert.equal(signalWait(signal, 'east-west', 25), 11)
  assert.equal(signalWait(signal, 'north-south', 25), 0)
  assert.deepEqual(signalStatus(signal, 36), { phase: 'east-west', remaining: 17 })
})

test('signal edits bound durations and wrap the offset within the new per-intersection cycle', () => {
  const { network } = cityPreset('commute')
  const before = network.nodes.find(({ id }) => id === 'park').signal
  assert.deepEqual(before, { enabled: true, offset: 34, eastWestGreen: 30, northSouthGreen: 30 })
  const edited = updateSignal(network, 'park', { eastWestGreen: 0, northSouthGreen: 7.2 })
  assert.deepEqual(edited.nodes.find(({ id }) => id === 'park').signal,
    { enabled: true, offset: 10, eastWestGreen: 5, northSouthGreen: 7 })
  assert.equal(edited.nodes.find(({ id }) => id === 'civic'), network.nodes.find(({ id }) => id === 'civic'))
  assert.equal(network.nodes.find(({ id }) => id === 'park').signal, before)
  const wrapped = updateSignal(edited, 'park', { offset: -1, northSouthGreen: 999 })
  assert.deepEqual(wrapped.nodes.find(({ id }) => id === 'park').signal,
    { enabled: true, offset: 124, eastWestGreen: 5, northSouthGreen: 120 })
})

test('A* and Dijkstra match over departure times, presets, and edited traffic', () => {
  const commute = cityPreset('commute')
  const edited = updateSignal(updateRoad(commute.network, 'depot-civic', { speedKph: 25, traffic: 'heavy' }), 'civic',
    { offset: 19, eastWestGreen: 22, northSouthGreen: 13 })
  const inputs = [commute, cityPreset('roadworks'), cityPreset('free'), { ...commute, network: edited }]
  for (const trip of inputs) {
    for (let offset = 0; offset < 120; offset += 3) {
      const snapshot = { ...trip, departure: trip.departure + offset }
      const dijkstra = planCity(snapshot, 'dijkstra')
      const aStar = planCity(snapshot, 'astar')
      closeTo(dijkstra.route.arrival, aStar.route.arrival)
      assert.deepEqual(planCity(snapshot, 'astar'), aStar)
      for (const { route } of [dijkstra, aStar]) {
        let arrival = snapshot.departure
        let at = snapshot.start
        for (const leg of route.legs) {
          assert.equal(leg.road.from, at)
          assert.equal(leg.road.closed, false)
          closeTo(leg.readyAt, arrival)
          const signal = trip.network.nodes.find((node) => node.id === at).signal
          closeTo(traverse(leg.road, signal, arrival).arrivesAt, leg.arrivesAt)
          arrival = leg.arrivesAt
          at = leg.road.to
        }
        assert.equal(at, snapshot.goal)
        closeTo(route.arrival - snapshot.departure, route.wait + route.travel)
      }
    }
  }
})

test('search trace can be replayed and does not change the departure clock', () => {
  const trip = cityPreset('commute')
  const { steps } = planCity(trip, 'astar')
  const seeded = cityFrame(steps, 1)
  assert.ok(seeded.frontier.has(trip.start))
  assert.equal(seeded.labels.get(trip.start), trip.departure)
  const expanded = cityFrame(steps, 2)
  assert.equal(expanded.current, trip.start)
  assert.ok(expanded.visited.has(trip.start))
  assert.deepEqual(cityFrame(steps, 1), seeded)
})

test('the car waits at the red intersection, continues on green, and pauses and resets', () => {
  const trip = cityPreset('commute')
  const route = planCity(trip, 'dijkstra').route
  closeTo(route.arrival, 28891.56)
  const red = route.legs[1]
  let drive = startDrive(createDrive(trip, 'dijkstra', route))
  drive = advanceDrive(drive, red.readyAt - drive.clock + 1)
  assert.equal(drive.intersection, 'civic')
  assert.equal(drive.active, null)
  closeTo(drive.wait, 1)
  assert.deepEqual(carPosition(drive), { x: 280, y: 260, heading: 0 })

  const paused = pauseDrive(drive)
  assert.equal(advanceDrive(paused, 30), paused)
  drive = advanceDrive(startDrive(paused), red.entersAt - drive.clock + 1)
  assert.equal(drive.active.road.id, 'civic-library')
  assert.ok(carPosition(drive).x > 280)
  drive = advanceDrive(drive, 100)
  assert.equal(drive.status, 'arrived')
  closeTo(drive.clock, route.arrival)
  closeTo(drive.wait, route.wait)
  closeTo(drive.travel, route.travel)
  closeTo(drive.distance, route.distance)

  const reset = createDrive(trip, 'dijkstra')
  assert.equal(reset.clock, trip.departure)
  assert.equal(reset.intersection, trip.start)
  assert.equal(reset.wait + reset.travel + reset.distance, 0)
  assert.equal(reset.status, 'ready')
})

test('asymmetric timing stops the car until green and a phase-duration edit replans a waiting car', () => {
  const trip = twoPaths(8, 17, 11)
  for (const algorithm of algorithms) {
    const route = planCity(trip, algorithm).route
    assert.equal(route.wait, 3)
    assert.equal(route.arrival, 13)
    const red = advanceDrive(startDrive(createDrive(trip, algorithm, route)), 6)
    assert.equal(red.intersection, 'j')
    assert.equal(red.active, null)
    assert.equal(red.wait, 1)
    assert.equal(red.route.legs[red.nextLeg].entersAt - red.clock, 2)
    const green = advanceDrive(red, 2)
    assert.equal(green.active.road.id, 'j-g')
    assert.equal(green.clock, 8)
    const arrived = advanceDrive(green, 5)
    assert.equal(arrived.status, 'arrived')
    assert.equal(arrived.wait, 3)
    assert.equal(arrived.clock, route.arrival)
  }

  const editedTrip = twoPaths(0, 5, 8)
  const waiting = advanceDrive(startDrive(createDrive(editedTrip, 'astar')), 6)
  assert.equal(waiting.route.legs[waiting.nextLeg].entersAt, 13)
  const network = updateSignal(editedTrip.network, 'j', { eastWestGreen: 10 })
  const replanned = reviseDrive(waiting, network)
  assert.equal(replanned.clock, 6)
  assert.deepEqual(carPosition(replanned), carPosition(waiting))
  assert.deepEqual(replanned.lastReplan, { intersection: 'j', clock: 6 })
  assert.equal(replanned.route.legs[0].entersAt, 6)
  const arrived = advanceDrive(replanned, 5)
  assert.equal(arrived.status, 'arrived')
  assert.equal(arrived.wait, 1)
  assert.equal(arrived.clock, 11)
})

test('closing the active and next edges retains position and replans exactly at the endpoint', () => {
  const trip = cityPreset('commute')
  let drive = advanceDrive(startDrive(createDrive(trip, 'astar')), 5)
  const oldLeg = drive.active
  const before = carPosition(drive)
  const changed = updateRoad(updateRoad(trip.network, 'depot-civic', { closed: true }), 'civic-library', { closed: true })
  drive = reviseDrive(drive, changed)
  assert.deepEqual(carPosition(drive), before)
  assert.equal(drive.active, oldLeg)
  assert.equal(drive.needsReplan, true)
  drive = advanceDrive(drive, oldLeg.arrivesAt - drive.clock)
  assert.equal(drive.intersection, 'civic')
  assert.deepEqual(carPosition(drive), { x: 280, y: 260, heading: 0 })
  assert.deepEqual(drive.lastReplan, { intersection: 'civic', clock: oldLeg.arrivesAt })
  assert.equal(drive.needsReplan, false)
  assert.ok(!drive.route.legs.some((leg) => ['depot-civic', 'civic-library'].includes(leg.road.id)))
  drive = advanceDrive(drive, 400)
  assert.equal(drive.status, 'arrived')
  assert.equal(drive.intersection, trip.goal)
})

test('edits while waiting replan immediately and reopening a route allows safe resumption', () => {
  const trip = cityPreset('commute')
  let drive = advanceDrive(startDrive(createDrive(trip, 'dijkstra')), 15)
  assert.equal(drive.intersection, 'civic')
  assert.equal(drive.active, null)
  const at = carPosition(drive)
  const clock = drive.clock
  const closed = trip.network.roads.filter((road) => road.from === 'civic')
    .reduce((network, road) => updateRoad(network, road.id, { closed: true }), trip.network)
  drive = reviseDrive(drive, closed)
  assert.equal(drive.status, 'blocked')
  assert.equal(advanceDrive(drive, 60).clock, clock)
  assert.deepEqual(carPosition(drive), at)
  const reopen = updateRoad(closed, 'civic-library', { closed: false })
  drive = reviseDrive(drive, updateSignal(reopen, 'civic', { enabled: false }))
  assert.equal(drive.status, 'paused')
  assert.equal(drive.route.legs[0].entersAt, clock)
  assert.equal(advanceDrive(startDrive(drive), 120).status, 'arrived')
})

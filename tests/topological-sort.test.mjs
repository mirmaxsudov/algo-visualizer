import assert from 'node:assert/strict'
import test from 'node:test'
import { graphGroups } from '../src/algorithms/graph/index.ts'
import { CANVAS } from '../src/algorithms/graph/presets.ts'
import { topologicalPresets, topologicalSort } from '../src/algorithms/graph/topologicalSort.ts'

const [courses, cycle, partial] = topologicalPresets
const { code, generate } = topologicalSort
const last = (frames) => frames.at(-1)
const inPhase = (frames, phase) => frames.filter((frame) => frame.phase === phase)

function deepFreeze(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze)
    Object.freeze(value)
  }
  return value
}

function makeGraph(ids, arcs) {
  return {
    vertices: [...ids].map((id) => ({ id, x: 0, y: 0 })),
    edges: arcs.map(([from, to]) => ({ id: from + to, from, to })),
  }
}

/** Vertices on a cycle or downstream of one, found without using in-degrees. */
function expectedBlocked({ vertices, edges }) {
  const reach = new Map(vertices.map(({ id }) => {
    const seen = new Set()
    const stack = [id]
    while (stack.length) {
      const at = stack.pop()
      for (const { from, to } of edges) {
        if (from === at && !seen.has(to)) {
          seen.add(to)
          stack.push(to)
        }
      }
    }
    return [id, seen]
  }))
  const onCycle = [...reach].filter(([id, seen]) => seen.has(id)).map(([id]) => id)
  return vertices.map(({ id }) => id).filter((id) => onCycle.some((c) => c === id || reach.get(c).has(id)))
}

/** Check a whole trace and return it. */
function assertTrace(graph) {
  deepFreeze(graph)
  const frames = generate(graph)
  assert.deepEqual(generate(graph), frames, 'traces are deterministic')
  const ids = graph.vertices.map(({ id }) => id)
  const counted = new Set()

  for (const [i, frame] of frames.entries()) {
    assert.ok(code[frame.codeLine]?.trim(), `frame ${i} highlights a real line`)
    assert.ok(frame.note)
    assert.equal(frame.result !== null, i === frames.length - 1, 'only the last frame has a result')
    if (frame.phase === 'count') counted.add(frame.edge)
    // Recompute each count from the frame alone. Later steps cannot have changed it.
    for (const id of ids) {
      const waiting = graph.edges.filter((edge) => edge.to === id && counted.has(edge.id) && !frame.processed.includes(edge.id))
      assert.equal(frame.inDegree[id], waiting.length, `in-degree of ${id} in frame ${i}`)
    }
    assert.equal(new Set([...frame.queue, ...frame.order]).size, frame.queue.length + frame.order.length)
    for (const id of frame.queue) assert.equal(frame.inDegree[id], 0)
    if (i > 0) {
      const before = frames[i - 1]
      assert.deepEqual(frame.order.slice(0, before.order.length), before.order)
      if (frame.change) {
        assert.equal(before.inDegree[frame.change.vertex], frame.change.from)
        assert.equal(frame.inDegree[frame.change.vertex], frame.change.to)
      }
    }
  }

  // Every edge is counted once, and followed at most once.
  assert.deepEqual(inPhase(frames, 'count').map(({ edge }) => edge), graph.edges.map(({ id }) => id))
  const followed = inPhase(frames, 'decrement').map(({ edge }) => edge)
  assert.equal(new Set(followed).size, followed.length)

  const { complete, order, blocked } = last(frames).result
  assert.deepEqual(blocked, expectedBlocked(graph))
  assert.equal(complete, blocked.length === 0)
  assert.deepEqual([...order, ...blocked].sort(), [...ids].sort())
  for (const { from, to } of graph.edges) {
    if (order.includes(to)) assert.ok(order.indexOf(from) !== -1 && order.indexOf(from) < order.indexOf(to), `${from} before ${to}`)
  }
  assert.match(code[last(frames).codeLine], complete ? /return success/ : /return cycle/)
  return frames
}

test('course prerequisites: C becomes ready only after A and B', () => {
  const frames = assertTrace(courses.graph)
  assert.deepEqual(inPhase(frames, 'initial-queue')[0].queue, ['A', 'B'])
  assert.deepEqual(last(frames).result, { complete: true, order: ['A', 'B', 'C', 'D'], blocked: [] })
  const changes = inPhase(frames, 'decrement').filter(({ change }) => change.vertex === 'C')
  assert.deepEqual(changes.map(({ change }) => [change.from, change.to]), [[2, 1], [1, 0]])
  assert.ok(!changes[0].queue.includes('C'))
  const [enqueued] = inPhase(frames, 'enqueue')
  assert.deepEqual(enqueued.order, ['A', 'B'])
  assert.deepEqual(enqueued.queue, ['C'])
})

test('directed cycle: nothing can start and everything is blocked', () => {
  const frames = assertTrace(cycle.graph)
  assert.deepEqual(inPhase(frames, 'initial-queue')[0].queue, [])
  assert.equal(inPhase(frames, 'dequeue').length, 0)
  assert.deepEqual(last(frames).result, { complete: false, order: [], blocked: ['A', 'B', 'C'] })
})

test('partial progress: E is blocked although it is outside the cycle', () => {
  const frames = assertTrace(partial.graph)
  assert.deepEqual(inPhase(frames, 'initial-queue')[0].queue, ['A', 'F'])
  assert.deepEqual(last(frames).result, { complete: false, order: ['A', 'F', 'B'], blocked: ['C', 'D', 'E'] })
  assert.match(last(frames).note, /downstream/)
  assert.doesNotMatch(last(frames).note, /E is (on|in|part of)/)
})

test('a decrement and the enqueue it causes are separate steps', () => {
  const frames = generate(courses.graph)
  for (const [i, frame] of frames.entries()) {
    if (frame.phase !== 'enqueue') continue
    const before = frames[i - 1]
    assert.equal(before.phase, 'decrement')
    assert.equal(before.change.to, 0)
    assert.equal(frame.change, null)
    assert.deepEqual(frame.inDegree, before.inDegree)
    assert.deepEqual(frame.queue, [...before.queue, before.change.vertex])
  }
})

test('dequeuing moves the front of the queue to the end of the order', () => {
  const frames = generate(partial.graph)
  for (const [i, frame] of frames.entries()) {
    if (frame.phase !== 'dequeue') continue
    const [front, ...rest] = frames[i - 1].queue
    assert.equal(frame.current, front)
    assert.deepEqual(frame.queue, rest)
    assert.deepEqual(frame.order, [...frames[i - 1].order, front])
  }
})

test('the queue follows vertex order at first, then edge order', () => {
  // D and C start ready in vertex order. D's edges are listed Z before Y.
  const graph = makeGraph('DCYZ', [['D', 'Z'], ['C', 'Y'], ['D', 'Y']])
  assert.deepEqual(last(assertTrace(graph)).result.order, ['D', 'C', 'Z', 'Y'])
  const fan = makeGraph('ABCD', [['A', 'D'], ['A', 'B'], ['A', 'C']])
  assert.deepEqual(last(assertTrace(fan)).result.order, ['A', 'D', 'B', 'C'])
})

test('a single isolated vertex is a complete order', () => {
  const frames = assertTrace(makeGraph('A', []))
  assert.deepEqual(last(frames).result, { complete: true, order: ['A'], blocked: [] })
})

test('earlier frames keep their queue, in-degrees, and order', () => {
  const frames = generate(courses.graph)
  const initial = inPhase(frames, 'initial-queue')[0]
  assert.deepEqual(frames[0].inDegree, { A: 0, B: 0, C: 0, D: 0 })
  assert.deepEqual(initial.inDegree, { A: 0, B: 0, C: 2, D: 1 })
  assert.deepEqual(initial.queue, ['A', 'B'])
  assert.deepEqual(initial.order, [])
  assert.deepEqual(last(frames).inDegree, { A: 0, B: 0, C: 0, D: 0 })
  assert.deepEqual(last(frames).queue, [])
})

test('varied graphs, with and without cycles', () => {
  const pairs = []
  for (const from of 'ABCDE') for (const to of 'ABCDE') if (from !== to) pairs.push([from, to])
  let complete = 0
  const runs = 200
  for (let seed = 1; seed <= runs; seed++) {
    let state = seed
    const random = () => (state = (state * 48271) % 2147483647) / 2147483647
    random()
    const { result } = last(assertTrace(makeGraph('ABCDE', pairs.filter(() => random() < 0.2))))
    if (result.complete) complete++
  }
  assert.ok(complete > 20 && complete < runs - 20, `both outcomes are covered (${complete} complete)`)
})

test('presets fit the canvas and the page is listed in the section', () => {
  for (const { graph, lesson } of topologicalPresets) {
    const ids = graph.vertices.map(({ id }) => id)
    assert.ok(lesson)
    assert.equal(new Set(ids).size, ids.length)
    for (const { from, to } of graph.edges) assert.ok(ids.includes(from) && ids.includes(to))
    for (const { x, y } of graph.vertices) assert.ok(x > 0 && x < CANVAS.width && y > 0 && y < CANVAS.height)
  }
  const slugs = graphGroups.flatMap(({ metas }) => metas.map(({ slug }) => slug))
  assert.deepEqual(slugs, ['kruskal', 'prim', 'topological-sort'])
})

import assert from 'node:assert/strict'
import test from 'node:test'
import { edgeName, findPath, resultName, withWeights } from '../src/algorithms/graph/graph.ts'
import { graphAlgorithms } from '../src/algorithms/graph/index.ts'
import { parseWeight } from '../src/algorithms/graph/input.ts'
import { createDisjointSets, kruskal } from '../src/algorithms/graph/kruskal.ts'
import { CANVAS, graphPresets } from '../src/algorithms/graph/presets.ts'
import { prim } from '../src/algorithms/graph/prim.ts'

const [cycle, ties, disconnected] = graphPresets
const last = (frames) => frames.at(-1)
const inPhase = (frames, phase) => frames.filter((frame) => frame.phase === phase)
const sortSets = (sets) => sets.map((set) => [...set].sort()).sort()

function deepFreeze(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze)
    Object.freeze(value)
  }
  return value
}

function makeGraph(ids, edges) {
  return {
    vertices: [...ids].map((id) => ({ id, x: 0, y: 0 })),
    edges: edges.map(([from, to, weight]) => ({ id: from + to, from, to, weight })),
  }
}

/** Flood fill, independent of the code under test. */
function componentsOf(graph, edges) {
  const seen = new Set()
  return graph.vertices.flatMap(({ id }) => {
    if (seen.has(id)) return []
    const group = [id]
    seen.add(id)
    for (const vertex of group) {
      for (const { from, to } of edges) {
        const next = from === vertex ? to : to === vertex ? from : null
        if (next !== null && !seen.has(next)) {
          seen.add(next)
          group.push(next)
        }
      }
    }
    return [group.sort()]
  }).sort()
}

/** Lowest total over every subset of edges that spans the original components. */
function bruteForceTotal(graph) {
  const target = componentsOf(graph, graph.edges)
  const size = graph.vertices.length - target.length
  let best = Infinity
  for (let mask = 0; mask < 2 ** graph.edges.length; mask++) {
    const chosen = graph.edges.filter((_, i) => mask & (1 << i))
    if (chosen.length !== size || componentsOf(graph, chosen).length !== target.length) continue
    best = Math.min(best, chosen.reduce((sum, { weight }) => sum + weight, 0))
  }
  return best
}

/** Check a whole trace and return it. */
function assertTrace(algorithm, graph, start) {
  deepFreeze(graph)
  const frames = algorithm.generate(graph, start)
  assert.deepEqual(algorithm.generate(graph, start), frames, 'traces are deterministic')
  const byId = new Map(graph.edges.map((edge) => [edge.id, edge]))

  for (const [i, frame] of frames.entries()) {
    assert.ok(algorithm.code[frame.codeLine]?.trim(), `frame ${i} highlights a real line`)
    assert.ok(frame.note)
    assert.equal(frame.result !== null, i === frames.length - 1, 'only the last frame has a result')
    // Each frame agrees with itself, so later steps cannot have changed it.
    const accepted = frame.accepted.map((id) => byId.get(id))
    assert.equal(frame.total, accepted.reduce((sum, { weight }) => sum + weight, 0), `total in frame ${i}`)
    const shown = new Set(frame.components.flat())
    assert.deepEqual(
      sortSets(frame.components),
      componentsOf({ vertices: graph.vertices.filter(({ id }) => shown.has(id)) }, accepted),
      `components in frame ${i}`,
    )
    if (algorithm === kruskal) assert.equal(shown.size, graph.vertices.length)
    else {
      assert.deepEqual([...frame.visited].sort(), [...shown].sort(), `visited vertices in frame ${i}`)
      if (frame.phase === 'candidates' || frame.phase === 'select') {
        const crossing = graph.edges.filter(({ from, to }) => shown.has(from) !== shown.has(to))
        assert.deepEqual(frame.candidates, crossing.map(({ id }) => id), `candidates in frame ${i}`)
      }
    }
  }

  const { edges, total, components } = last(frames).result
  const original = componentsOf(graph, graph.edges)
  assert.deepEqual(sortSets(components), original, 'spans every original component')
  assert.equal(edges.length, graph.vertices.length - original.length, 'has no cycle')
  assert.equal(new Set(edges).size, edges.length)
  assert.equal(total, bruteForceTotal(graph), 'has the minimum total')
  return frames
}

const expected = [
  { preset: cycle, total: 12, components: 1, kruskal: ['AB', 'BC', 'CD', 'DE'], prim: ['DE', 'CD', 'BC', 'AB'] },
  { preset: ties, total: 3, components: 1, kruskal: ['AB', 'BC', 'CD'], prim: ['CD', 'BC', 'AB'] },
  { preset: disconnected, total: 6, components: 3, kruskal: ['AB', 'BC', 'DE'], prim: ['AB', 'BC', 'DE'] },
]

for (const { preset, total, components, ...orders } of expected) {
  for (const algorithm of graphAlgorithms) {
    test(`${algorithm.meta.slug}: ${preset.label}`, () => {
      const { result } = last(assertTrace(algorithm, preset.graph, preset.start))
      assert.deepEqual(result.edges, orders[algorithm.meta.slug])
      assert.equal(result.total, total)
      assert.equal(result.components.length, components)
      assert.equal(resultName(result.components.length), components === 1 ? 'Minimum spanning tree' : 'Minimum spanning forest')
    })
  }
}

test('kruskal considers each edge in sorted order before deciding on it', () => {
  const frames = kruskal.generate(cycle.graph, cycle.start)
  assert.deepEqual(inPhase(frames, 'consider').map(({ edge }) => edge), ['AB', 'BC', 'AC', 'CD', 'DE', 'BD', 'CE'])
  for (const [i, frame] of frames.entries()) {
    if (frame.phase !== 'accept' && frame.phase !== 'reject') continue
    const before = frames[i - 1]
    assert.equal(before.phase, 'consider')
    assert.equal(before.edge, frame.edge)
    assert.ok(!before.accepted.includes(frame.edge) && !before.rejected.includes(frame.edge))
    assert.match(kruskal.code[frame.codeLine], frame.phase === 'accept' ? /union/ : /skip/)
  }
})

test('kruskal rejects A–C because A and C are connected through B', () => {
  const frames = kruskal.generate(cycle.graph, cycle.start)
  const [first, ...others] = inPhase(frames, 'reject')
  assert.equal(first.edge, 'AC')
  assert.deepEqual(first.path, ['AB', 'BC'])
  assert.deepEqual(first.accepted, ['AB', 'BC'])
  assert.deepEqual(others.map(({ edge }) => edge), ['BD', 'CE'])
  assert.deepEqual(last(frames).rejected, ['AC', 'BD', 'CE'])
})

test('disjoint sets are named after their first vertex whatever the union order', () => {
  const sets = createDisjointSets(['A', 'B', 'C', 'D'])
  sets.union('D', 'C')
  sets.union('C', 'B')
  assert.equal(sets.find('D'), 'B')
  assert.deepEqual(sets.groups(), [['A'], ['B', 'C', 'D']])
  assert.throws(() => sets.find('Z'))
})

test('prim starts at the selected vertex and reaches the same total from any of them', () => {
  for (const { graph } of graphPresets) {
    const totals = graph.vertices.map(({ id }) => {
      const frames = assertTrace(prim, graph, id)
      assert.deepEqual(frames[0].visited, [])
      assert.equal(frames[0].root, id)
      assert.deepEqual(frames[1].visited, [id])
      return last(frames).total
    })
    assert.equal(new Set(totals).size, 1)
  }
  assert.throws(() => prim.generate(cycle.graph, 'Z'))
})

test('prim shows candidates, then the minimum, then accepts it', () => {
  const frames = prim.generate(cycle.graph, cycle.start)
  for (const [i, frame] of frames.entries()) {
    if (frame.phase !== 'accept') continue
    assert.deepEqual([frames[i - 2].phase, frames[i - 1].phase], ['candidates', 'select'])
    assert.equal(frames[i - 1].edge, frame.edge)
    assert.ok(!frames[i - 1].accepted.includes(frame.edge))
    assert.equal(frame.visited.length, frames[i - 1].visited.length + 1)
  }
})

test('prim restarts at D and then at the isolated vertex F', () => {
  const starts = inPhase(prim.generate(disconnected.graph, 'A'), 'start')
  assert.deepEqual(starts.map(({ root }) => root), ['A', 'D', 'F'])
  assert.deepEqual(starts.map(({ total }) => total), [0, 3, 6])
  assert.deepEqual(starts[2].accepted, ['AB', 'BC', 'DE'])
  // A later start takes the remaining vertices from the beginning of the order.
  assert.deepEqual(inPhase(prim.generate(disconnected.graph, 'E'), 'start').map(({ root }) => root), ['E', 'A', 'F'])
})

test('negative and zero weights', () => {
  const graph = makeGraph('ABCD', [['A', 'B', 0], ['B', 'C', -4], ['C', 'A', -1], ['C', 'D', 0], ['D', 'B', 3]])
  for (const algorithm of graphAlgorithms) {
    const { result } = last(assertTrace(algorithm, graph, 'D'))
    assert.equal(result.total, -5)
    assert.deepEqual([...result.edges].sort(), ['BC', 'CA', 'CD'])
  }
})

test('one vertex and no edges is a complete tree of weight 0', () => {
  for (const algorithm of graphAlgorithms) {
    const { result } = last(assertTrace(algorithm, makeGraph('A', []), 'A'))
    assert.deepEqual(result, { edges: [], total: 0, components: [['A']] })
  }
})

test('both algorithms match brute force on varied graphs', () => {
  const pairs = [['A', 'B'], ['C', 'D'], ['B', 'C'], ['A', 'D'], ['E', 'A'], ['B', 'E'], ['D', 'E'], ['A', 'C']]
  for (let seed = 1; seed <= 40; seed++) {
    const edges = pairs
      .filter((_, i) => (seed * 7 + i * 5) % 4 !== 0)
      .map(([from, to], i) => [from, to, ((seed * 13 + i * 11) % 7) - 3])
    const graph = makeGraph('ABCDEF', edges)
    for (const algorithm of graphAlgorithms) assertTrace(algorithm, graph, 'ABCDEF'[seed % 6])
  }
})

test('weight edits copy the graph and keep its topology', () => {
  const edited = withWeights(cycle.graph, { AC: -2 })
  assert.equal(cycle.graph.edges[2].weight, 3)
  assert.deepEqual(edited.edges.map(edgeName), cycle.graph.edges.map(edgeName))
  assert.deepEqual(edited.edges.map(({ weight }) => weight), [1, 2, -2, 4, 5, 6, 7])
  assert.deepEqual(last(kruskal.generate(edited, 'A')).accepted, ['AC', 'AB', 'CD', 'DE'])
})

test('weight input keeps blank and zero distinct and stays bounded', () => {
  for (const [text, value] of [['0', 0], ['-0', 0], [' -12 ', -12], ['999', 999], ['-999', -999]]) {
    assert.deepEqual(parseWeight(text), { ok: true, value })
  }
  for (const text of ['', '  ', '-', '1.5', '1e3', 'abc', '1000', '-1000', '99999999999999999999']) {
    assert.equal(parseWeight(text).ok, false, text)
  }
})

test('presets have unique ids, known endpoints, and positions inside the canvas', () => {
  for (const { graph, start } of graphPresets) {
    const ids = graph.vertices.map(({ id }) => id)
    assert.deepEqual(ids, [...new Set(ids)].sort())
    assert.ok(ids.includes(start))
    assert.equal(new Set(graph.edges.map(({ id }) => id)).size, graph.edges.length)
    for (const { from, to } of graph.edges) assert.ok(ids.includes(from) && ids.includes(to))
    for (const { x, y } of graph.vertices) assert.ok(x > 0 && x < CANVAS.width && y > 0 && y < CANVAS.height)
  }
})

test('findPath returns nothing for vertices that are not joined', () => {
  assert.deepEqual(findPath(disconnected.graph.edges, 'A', 'F'), [])
  assert.deepEqual(findPath(disconnected.graph.edges, 'C', 'A').map(({ id }) => id), ['BC', 'AB'])
})

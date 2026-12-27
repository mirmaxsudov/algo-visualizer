import assert from 'node:assert/strict'
import test from 'node:test'
import { pathfindingAlgorithms } from '../src/algorithms/pathfinding/index.ts'
import { createBoard, defaultMazeGeneration, generateMaze, withTerrain } from '../src/algorithms/pathfinding/board.ts'
import { replayTrace } from '../src/algorithms/pathfinding/replay.ts'

const open = createBoard(3, 5, 5, 9)
const blocked = withTerrain(open, [
  1, 1, 0, 1, 1,
  1, 1, 0, 1, 1,
  1, 1, 0, 1, 1,
])
const weighted = withTerrain(open, [
  1, 1, 1, 1, 1,
  1, 5, 5, 5, 1,
  1, 1, 1, 1, 1,
])

function assertLegal(board, run) {
  assert.equal(run.metrics.found, run.path !== null)
  assert.equal(run.metrics.stepCount, run.events.length - 1)
  assert.equal(run.metrics.uniqueVisits, new Set(run.events.filter(({ kind }) => kind === 'visit').map(({ cell }) => cell)).size)
  if (!run.path) {
    assert.equal(run.metrics.pathLength, null)
    assert.equal(run.metrics.pathCost, null)
    assert.equal(run.events.at(-1).kind, 'no-path')
    return
  }
  assert.equal(run.path[0], board.start)
  assert.equal(run.path.at(-1), board.goal)
  assert.equal(run.metrics.pathLength, run.path.length - 1)
  assert.equal(run.metrics.pathCost, run.path.slice(1).reduce((sum, cell) => sum + board.terrain[cell], 0))
  assert.equal(new Set(run.path).size, run.path.length)
  for (const [index, cell] of run.path.entries()) {
    assert.ok(board.terrain[cell] > 0)
    if (index === 0) continue
    const previous = run.path[index - 1]
    const rowDelta = Math.floor(cell / board.columns) - Math.floor(previous / board.columns)
    const columnDelta = (cell % board.columns) - (previous % board.columns)
    assert.equal(Math.abs(rowDelta) + Math.abs(columnDelta), 1)
  }
  assert.equal(run.events.at(-1).kind, 'path')
}

for (const { meta, run, lines, code } of pathfindingAlgorithms) {
  test(`${meta.name} finds legal routes and handles blocked and coincident endpoints`, () => {
    for (const board of [open, weighted, blocked, createBoard(3, 5, 5, 5)]) {
      const first = run(board)
      assertLegal(board, first)
      assert.equal(first.metrics.found, board !== blocked)
      assert.deepEqual(run(board), first)
      for (const { kind } of first.events) {
        if (kind !== 'ready') assert.ok(lines[kind] >= 0 && lines[kind] < code.length)
      }
      if (board.start === board.goal) {
        assert.deepEqual(first.path, [board.start])
        assert.equal(first.metrics.pathCost, 0)
      }
    }
  })
}

test('minimum moves can differ from minimum movement cost', () => {
  for (const { meta, run } of pathfindingAlgorithms) {
    const onOpen = run(open).metrics
    const onWeighted = run(weighted).metrics
    if (['bfs', 'bidirectional-bfs'].includes(meta.slug)) {
      assert.equal(onOpen.pathLength, 4)
      assert.equal(onWeighted.pathLength, 4)
      assert.equal(onWeighted.pathCost, 16)
    }
    if (['astar', 'dijkstra'].includes(meta.slug)) {
      assert.equal(onOpen.pathCost, 4)
      assert.equal(onWeighted.pathLength, 6)
      assert.equal(onWeighted.pathCost, 6)
    }
  }
})

test('weighted expansion cost survives frontier updates and is restored when stepping back', () => {
  const board = withTerrain(createBoard(1, 4, 0, 3), [5, 3, 5, 1])
  for (const { meta, run } of pathfindingAlgorithms) {
    if (!['dijkstra', 'astar'].includes(meta.slug)) continue
    const { events, metrics } = run(board)
    const expand3 = events.findIndex((event) => event.kind === 'visit' && event.cell === 1)
    assert.ok(expand3 > 0)
    assert.equal(replayTrace(events, 2).expansionDistance, 0)
    assert.equal(replayTrace(events, expand3).expansionDistance, 3)
    assert.equal(events[expand3 + 1].kind, 'frontier')
    assert.equal(replayTrace(events, expand3 + 1).expansionDistance, 3)
    const next = replayTrace(events, expand3 + 2)
    assert.equal(next.current, 2)
    assert.equal(next.expansionDistance, 8)
    assert.equal(replayTrace(events, expand3 + 1).current, 1)
    assert.equal(replayTrace(events, expand3 + 1).expansionDistance, 3)
    assert.equal(replayTrace(events, events.length - 1).expansionDistance, null)
    assert.equal(metrics.pathCost, 9)
  }
})

test('a wall at either endpoint cannot participate in a search', () => {
  for (const endpoint of [open.start, open.goal]) {
    const terrain = open.terrain.slice()
    terrain[endpoint] = 0
    const board = withTerrain(open, terrain)
    for (const { run } of pathfindingAlgorithms) {
      const result = run(board)
      assertLegal(board, result)
      assert.equal(result.metrics.uniqueVisits, 0)
      assert.equal(result.path, null)
    }
  }
})

function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
}

test('searches agree on reachability and optimal pairs agree across mixed terrain', () => {
  const random = seeded(49)
  const sample = createBoard(7, 9, 0, 62)
  const costs = [0, 1, 3, 5]
  const [bfs, , dijkstra, aStar, bidirectional] = pathfindingAlgorithms
  for (let i = 0; i < 100; i++) {
    const terrain = sample.terrain.map(() => costs[Math.floor(random() * costs.length)])
    terrain[sample.start] = 1
    terrain[sample.goal] = 5
    const board = withTerrain(sample, terrain)
    const runs = new Map(pathfindingAlgorithms.map((algo) => [algo, algo.run(board)]))
    for (const run of runs.values()) {
      assertLegal(board, run)
      assert.equal(run.metrics.found, runs.get(bfs).metrics.found)
    }
    assert.equal(runs.get(bfs).metrics.pathLength, runs.get(bidirectional).metrics.pathLength)
    assert.equal(runs.get(dijkstra).metrics.pathCost, runs.get(aStar).metrics.pathCost)
  }
})

test('maze generation connects endpoints without modifying the original board', () => {
  const random = seeded(39)
  for (const board of [createBoard(), createBoard(20, 30, 0, 599), createBoard(1, 9, 0, 8)]) {
    const before = board.terrain.slice()
    const maze = generateMaze(board, random)
    assert.equal(maze.start, board.start)
    assert.equal(maze.goal, board.goal)
    assert.ok(maze.terrain.includes(0) || maze.rows === 1)
    assert.ok(pathfindingAlgorithms[0].run(maze).metrics.found)
    assert.deepEqual(board.terrain, before)
    assert.ok(Object.isFrozen(maze) && Object.isFrozen(maze.terrain))
  }
})

test('all generation option combinations create fresh, connected boards with only selected terrain', () => {
  const empty = createBoard(20, 30, 0, 599)
  const board = withTerrain(empty, empty.terrain.map((_, cell) => [1, 0, 3, 5][cell % 4]))
  const keys = Object.keys(defaultMazeGeneration)
  for (let mask = 0; mask < 2 ** keys.length; mask++) {
    const options = Object.fromEntries(keys.map((key, index) => [key, Boolean(mask & (1 << index))]))
    const maze = generateMaze(board, seeded(140 + mask), options)
    assert.equal(maze.terrain.includes(0), options.walls)
    assert.equal(maze.terrain.includes(3), options.weight3)
    assert.equal(maze.terrain.includes(5), options.weight5)
    assert.ok(maze.terrain.filter((cost) => cost === 1).length > 100)
    assert.equal(maze.start !== board.start, options.randomizeStart)
    assert.equal(maze.goal !== board.goal, options.randomizeGoal)
    assert.notEqual(maze.start, maze.goal)
    assert.equal(maze.terrain[maze.start], 1)
    assert.equal(maze.terrain[maze.goal], 1)
    const run = pathfindingAlgorithms[0].run(maze)
    assert.equal(run.metrics.found, true)
    assertLegal(maze, run)
  }
  assert.equal(board.terrain[1], 0)
  assert.equal(board.terrain[2], 3)
  assert.equal(board.terrain[3], 5)
})

test('seeded generation is repeatable and both endpoints can randomize on a two-cell board', () => {
  const options = { walls: true, weight3: true, weight5: true, randomizeStart: true, randomizeGoal: true }
  const board = createBoard()
  const first = generateMaze(board, seeded(12), options)
  assert.deepEqual(generateMaze(board, seeded(12), options), first)
  assert.notDeepEqual(generateMaze(board, seeded(13), options), first)

  for (const tiny of [createBoard(1, 2), createBoard(2, 1, 0, 1)]) {
    const maze = generateMaze(tiny, seeded(12), options)
    assert.equal(maze.start, tiny.goal)
    assert.equal(maze.goal, tiny.start)
    assert.deepEqual(maze.terrain, [1, 1])
  }
})

test('replaying the same trace prefix restores grid states after seeking backwards', () => {
  const { events, path, metrics } = pathfindingAlgorithms[4].run(weighted)
  const first = replayTrace(events, 1)
  assert.equal(first.cells.get(weighted.start), 'frontier')
  assert.equal(first.uniqueVisits, 0)
  assert.equal(first.frontierSize, 1)
  const second = replayTrace(events, 2)
  assert.equal(second.cells.get(weighted.goal), 'frontier-goal')
  assert.equal(second.frontierSize, 2)

  const final = replayTrace(events, events.length - 1)
  assert.equal(final.current, null)
  assert.equal(final.uniqueVisits, metrics.uniqueVisits)
  for (const cell of path) assert.equal(final.cells.get(cell), 'path')
  assert.deepEqual(replayTrace(events, 1), first)
  assert.equal(replayTrace(events, 0).cells.size, 0)
})

test('DFS backtracks from a dead end and restores the correct frame when seeking', () => {
  const board = withTerrain(createBoard(3, 4, 5, 7), [
    0, 1, 0, 0,
    0, 1, 1, 1,
    0, 0, 0, 0,
  ])
  const dfs = pathfindingAlgorithms.find(({ meta }) => meta.slug === 'dfs')
  const { events, path } = dfs.run(board)
  const index = events.findIndex(({ kind }) => kind === 'backtrack')
  assert.ok(index > 0)
  assert.deepEqual(events[index], { kind: 'backtrack', from: 1, to: 5 })
  assert.equal(dfs.code[dfs.lines[events[index].kind]].trim(), 'else: stack.pop()')
  assert.deepEqual(path, [5, 6, 7])

  const before = replayTrace(events, index - 1)
  const after = replayTrace(events, index)
  assert.equal(before.current, 1)
  assert.equal(after.current, 5)
  assert.equal(after.uniqueVisits, 2)
  assert.equal(after.frontierSize, 0)
  assert.deepEqual(after.cells, before.cells)
  assert.deepEqual(replayTrace(events, index - 1), before)

  const isolated = withTerrain(board, board.terrain.map((value, cell) => cell === 5 || cell === 7 ? value : 0))
  const exhausted = dfs.run(isolated).events
  assert.deepEqual(exhausted.at(-2), { kind: 'backtrack', from: 5, to: null })
  assert.equal(replayTrace(exhausted, exhausted.length - 2).current, null)
})

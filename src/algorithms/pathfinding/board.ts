import type { Board, Terrain } from './types.ts'

export function createBoard(
  rows = 20,
  columns = 30,
  start = Math.floor(rows / 2) * columns + Math.floor(columns / 5),
  goal = Math.floor(rows / 2) * columns + Math.floor(columns * 4 / 5),
): Board {
  return withTerrain({ rows, columns, start, goal, terrain: [] }, Array<Terrain>(rows * columns).fill(1))
}

export function withTerrain(board: Board, terrain: Terrain[]): Board {
  return Object.freeze({ ...board, terrain: Object.freeze(terrain) })
}

export function hasOpenEndpoints(board: Board): boolean {
  return board.terrain[board.start] > 0 && board.terrain[board.goal] > 0
}

/** Deterministic tie order: up, right, down, left. */
export function neighbors(board: Board, cell: number): number[] {
  const { columns, rows, terrain } = board
  const column = cell % columns
  const candidates = []
  if (cell >= columns) candidates.push(cell - columns)
  if (column < columns - 1) candidates.push(cell + 1)
  if (cell < (rows - 1) * columns) candidates.push(cell + columns)
  if (column > 0) candidates.push(cell - 1)
  return candidates.filter((next) => terrain[next] > 0)
}

export function manhattan(board: Board, a: number, b: number): number {
  return Math.abs(a % board.columns - b % board.columns)
    + Math.abs(Math.floor(a / board.columns) - Math.floor(b / board.columns))
}

export interface MazeGenerationOptions {
  walls: boolean
  weight3: boolean
  weight5: boolean
  randomizeStart: boolean
  randomizeGoal: boolean
}

export const defaultMazeGeneration: Readonly<MazeGenerationOptions> = Object.freeze({
  walls: true,
  weight3: false,
  weight5: false,
  randomizeStart: false,
  randomizeGoal: false,
})

function carveMaze(rows: number, columns: number, random: () => number): Terrain[] {
  const terrain = Array<Terrain>(rows * columns).fill(0)
  const firstRow = rows > 1 ? 1 : 0
  const firstColumn = columns > 1 ? 1 : 0
  const first = firstRow * columns + firstColumn
  const stack = [first]
  terrain[first] = 1

  while (stack.length) {
    const cell = stack[stack.length - 1]
    const row = Math.floor(cell / columns)
    const column = cell % columns
    const candidates = []
    if (row >= 2) candidates.push(cell - 2 * columns)
    if (column + 2 < columns) candidates.push(cell + 2)
    if (row + 2 < rows) candidates.push(cell + 2 * columns)
    if (column >= 2) candidates.push(cell - 2)
    const uncarved = candidates.filter((next) => terrain[next] === 0)
    if (uncarved.length === 0) {
      stack.pop()
      continue
    }

    const next = uncarved[Math.floor(random() * uncarved.length)]
    terrain[(cell + next) / 2] = 1
    terrain[next] = 1
    stack.push(next)
  }

  return terrain
}

/** Connect a fixed endpoint to the nearest row and column in the carved lattice. */
function connectEndpoint(terrain: Terrain[], rows: number, columns: number, endpoint: number) {
  const row = Math.floor(endpoint / columns)
  const column = endpoint % columns
  const targetRow = row % 2 === 1 || rows === 1 ? row : Math.max(1, row - 1)
  const targetColumn = column % 2 === 1 || columns === 1 ? column : Math.max(1, column - 1)
  terrain[endpoint] = 1
  terrain[targetRow * columns + column] = 1
  terrain[targetRow * columns + targetColumn] = 1
}

function randomEndpoint(
  open: readonly number[], previous: number, other: number | null, random: () => number,
) {
  const choices = open.filter((cell) => cell !== other && cell !== previous)
  if (choices.length) return choices[Math.floor(random() * choices.length)]
  return open.find((cell) => cell !== other) ?? previous
}

/** Start with fresh terrain, then place endpoints and scatter the selected weights. */
export function generateMaze(
  board: Board,
  random = Math.random,
  options: Readonly<MazeGenerationOptions> = defaultMazeGeneration,
): Board {
  const { rows, columns } = board
  let { start, goal } = board
  const terrain = options.walls ? carveMaze(rows, columns, random) : Array<Terrain>(rows * columns).fill(1)

  if (options.walls) {
    if (!options.randomizeStart) connectEndpoint(terrain, rows, columns, start)
    if (!options.randomizeGoal) connectEndpoint(terrain, rows, columns, goal)
    // On a tiny board, the lattice can contain only one cell.
    if (terrain.length > 1 && terrain.indexOf(1) === terrain.lastIndexOf(1)) {
      const only = terrain.indexOf(1)
      terrain[columns > 1 ? only - 1 : only - columns] = 1
    }
  }

  const open = terrain.flatMap((cost, cell) => cost === 1 ? [cell] : [])
  if (options.randomizeStart) start = randomEndpoint(open, start, options.randomizeGoal ? null : goal, random)
  if (options.randomizeGoal) goal = randomEndpoint(open, goal, start, random)

  const candidates = open.filter((cell) => cell !== start && cell !== goal)
  const weights = [{ cost: 3, density: 0.20 }, { cost: 5, density: 0.12 }] as const
  let assigned = 0
  for (const { cost, density } of weights) {
    if (!(cost === 3 ? options.weight3 : options.weight5)) continue
    const count = Math.min(candidates.length - assigned, Math.max(1, Math.round(candidates.length * density)))
    for (let i = 0; i < count; i++) {
      const choice = assigned + Math.floor(random() * (candidates.length - assigned))
      const cell = candidates[choice]
      candidates[choice] = candidates[assigned]
      candidates[assigned++] = cell
      terrain[cell] = cost
    }
  }

  return withTerrain({ ...board, start, goal }, terrain)
}

import { useMemo, useState } from 'react'
import { pathfindingAlgorithms } from '../algorithms/pathfinding'
import { createBoard, defaultMazeGeneration, generateMaze, manhattan, withTerrain } from '../algorithms/pathfinding/board'
import type { MazeGenerationOptions } from '../algorithms/pathfinding/board'
import { replayTrace } from '../algorithms/pathfinding/replay'
import type { Board, TraceEvent } from '../algorithms/pathfinding/types'
import { CodePanel } from '../components/CodePanel'
import { MazeComparison } from '../components/pathfinding/MazeComparison'
import { MazeGrid } from '../components/pathfinding/MazeGrid'
import type { Brush } from '../components/pathfinding/MazeGrid'
import { MazePlayback } from '../components/pathfinding/MazePlayback'
import { usePlayer } from '../engine/usePlayer'
import { usePlayerHotkeys } from '../engine/usePlayerHotkeys'
import '../components/pathfinding/maze.css'

const button = 'rounded-lg border border-border px-2.5 py-2 text-xs hover:bg-surface-2'
const panel = 'min-w-0 rounded-xl border border-border bg-surface'

const brushes: { value: Brush; label: string }[] = [
  { value: 0, label: 'Wall' },
  { value: 1, label: 'Erase' },
  { value: 3, label: 'Weight 3' },
  { value: 5, label: 'Weight 5' },
  { value: 'start', label: 'Move start' },
  { value: 'goal', label: 'Move goal' },
]

const generationOptions: { key: keyof MazeGenerationOptions; label: string }[] = [
  { key: 'walls', label: 'Walls' },
  { key: 'weight3', label: 'Weight 3' },
  { key: 'weight5', label: 'Weight 5' },
  { key: 'randomizeStart', label: 'Randomize start' },
  { key: 'randomizeGoal', label: 'Randomize goal' },
]

const legend = [
  ['start', 'Start', 'S'], ['goal', 'Goal', 'G'], ['wall', 'Wall', ''],
  ['weight3', 'Cost 3', '3'], ['weight5', 'Cost 5', '5'], ['frontier', 'Frontier', ''],
  ['visited', 'Visited', ''], ['current', 'Current', ''], ['path', 'Path', ''],
]

function editBoard(board: Board, brush: Brush, cells: number[]): Board {
  if (brush === 'start' || brush === 'goal') {
    const cell = cells[cells.length - 1]
    if (cell === board.start || cell === board.goal) return board
    const next = { ...board, [brush]: cell }
    if (board.terrain[cell] !== 0) return Object.freeze(next)
    const terrain = board.terrain.slice()
    terrain[cell] = 1
    return withTerrain(next, terrain)
  }

  const changed = cells.filter((cell) => cell !== board.start && cell !== board.goal && board.terrain[cell] !== brush)
  if (!changed.length) return board
  const terrain = board.terrain.slice()
  for (const cell of changed) terrain[cell] = brush
  return withTerrain(board, terrain)
}

function describeCell(cell: number, columns: number) {
  return `row ${Math.floor(cell / columns) + 1}, column ${cell % columns + 1}`
}

function explain(event: TraceEvent, columns: number, weighted: boolean) {
  if (event.kind === 'ready') return 'Press Play or step forward to start the search.'
  if (event.kind === 'seed') return `Add the ${event.side} to the frontier.`
  if (event.kind === 'no-path') return 'No path found. Erase walls or move an endpoint to try another route.'
  if (event.kind === 'path') {
    const moves = event.path.length - 1
    return `Path found in ${moves} ${moves === 1 ? 'move' : 'moves'}, with a total cost of ${event.cost}. The start adds 0.`
  }
  if (event.kind === 'backtrack') {
    const from = describeCell(event.from, columns)
    return event.to === null
      ? `Finished exploring ${from}. No branches remain.`
      : `Backtrack from ${from} to ${describeCell(event.to, columns)}.`
  }

  const cell = describeCell(event.cell, columns)
  if (event.kind === 'meet') return `The searches meet at ${cell}. Join the two routes here.`
  const verb = event.kind === 'visit' ? 'Visit' : 'Add the cell to the frontier at'
  const moves = event.distance === 1 ? 'move' : 'moves'
  const distance = weighted ? `cost ${event.distance} from the start` : `${event.distance} ${moves} from the ${event.side}`
  return `${verb} ${cell} (${distance}).`
}

export function MazeVisualizer() {
  const [board, setBoard] = useState(createBoard)
  const [algorithm, setAlgorithm] = useState(pathfindingAlgorithms[0])
  const [brush, setBrush] = useState<Brush>(0)
  const [generation, setGeneration] = useState(defaultMazeGeneration)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [codeOpen, setCodeOpen] = useState(false)
  const run = useMemo(() => algorithm.run(board), [algorithm, board])
  const player = usePlayer(run.events, 48)
  usePlayerHotkeys(player, true)
  const frame = useMemo(() => replayTrace(run.events, player.index), [run, player.index])
  const event = player.current ?? run.events[0]
  const { meta } = algorithm
  const usesHeuristic = meta.slug === 'astar'
  const weighted = usesHeuristic || meta.slug === 'dijkstra'
  const g = frame.expansionDistance
  const entry = frame.current === null ? null : frame.current === board.start ? 0 : board.terrain[frame.current]
  const h = frame.current === null ? null : manhattan(board, frame.current, board.goal)
  const canGenerate = Object.values(generation).some(Boolean)

  function replaceBoard(next: Board) {
    player.reset()
    setBoard(next)
  }

  return (
    <div className="mx-auto max-w-[90rem] px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
      <header className="mb-5">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Maze Visualizer</h1>
        <p className="mt-1 text-sm text-text-muted">Build a maze and step through how each search finds a route.</p>
      </header>

      <div className="grid items-start gap-3 lg:grid-cols-[12rem_minmax(0,1fr)_minmax(15.5rem,24%)] xl:grid-cols-[13rem_minmax(0,1fr)_minmax(19rem,25%)]">
        <aside className={panel} aria-label="Search settings">
          <button type="button" aria-expanded={settingsOpen} aria-controls="maze-settings" onClick={() => setSettingsOpen(!settingsOpen)} className="flex w-full items-center justify-between p-3 text-left text-sm font-semibold lg:hidden">
            <span>Search settings <span className="ml-1 font-normal text-text-muted">· {meta.name}</span></span>
            <span aria-hidden="true">{settingsOpen ? '−' : '+'}</span>
          </button>
          <div id="maze-settings" className={`${settingsOpen ? 'block' : 'hidden'} space-y-4 p-3 lg:block`}>
            <div role="group" aria-label="Choose algorithm">
              <h2 className="mb-2 text-sm font-semibold">Algorithms</h2>
              <div className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
                {pathfindingAlgorithms.map((choice) => (
                  <button
                    key={choice.meta.slug}
                    type="button"
                    aria-pressed={choice === algorithm}
                    onClick={() => {
                      if (choice === algorithm) return
                      player.reset()
                      setAlgorithm(choice)
                    }}
                    className={`rounded-lg border px-2.5 py-2 text-left text-xs font-medium ${choice === algorithm
                      ? 'border-accent/50 bg-accent/15 text-text'
                      : 'border-transparent text-text-muted hover:bg-surface-2 hover:text-text'}`}
                  >{choice.meta.name}</button>
                ))}
              </div>
            </div>
            <div className="space-y-2 border-t border-border pt-3 text-xs">
              <p className="leading-relaxed text-text-muted">{meta.description}</p>
              <p className="leading-relaxed">{algorithm.guarantee}</p>
              <dl className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-1">
                <dt className="text-text-muted">Time</dt><dd className="font-mono text-accent-soft">{meta.timeComplexity}</dd>
                <dt className="text-text-muted">Space</dt><dd className="font-mono text-accent-soft">{meta.spaceComplexity}</dd>
              </dl>
            </div>
            <div role="group" aria-label="Board settings" className="flex flex-wrap gap-2 border-t border-border pt-3 lg:grid lg:grid-cols-2">
              <fieldset className="w-full min-w-0 lg:col-span-2">
                <legend className="mb-1 text-xs font-semibold">Generate options</legend>
                <div className="flex flex-wrap gap-x-3 lg:gap-x-2">
                  {generationOptions.map(({ key, label }) => (
                    <label key={key} className="flex min-h-7 cursor-pointer items-center gap-1.5 text-xs text-text-muted has-checked:text-text">
                      <input
                        type="checkbox"
                        checked={generation[key]}
                        onChange={(event) => {
                          const { checked } = event.target
                          setGeneration((previous) => ({ ...previous, [key]: checked }))
                        }}
                        className="size-3.5 accent-accent"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>
              {!canGenerate && <p className="w-full text-xs text-text-muted lg:col-span-2">Select at least one generate option.</p>}
              <button
                type="button"
                className={`${button} border-accent/50 text-accent-soft disabled:opacity-40 lg:col-span-2`}
                disabled={!canGenerate}
                onClick={() => replaceBoard(generateMaze(board, Math.random, generation))}
              >Generate maze</button>
              <button type="button" className={button} onClick={() => replaceBoard(withTerrain(board, board.terrain.map((cost) => cost === 0 ? 1 : cost)))}>Clear walls</button>
              <button type="button" className={button} onClick={() => replaceBoard(withTerrain(board, board.terrain.map((cost) => cost > 1 ? 1 : cost)))}>Clear weights</button>
              <button type="button" className={button} onClick={() => replaceBoard(createBoard(board.rows, board.columns, board.start, board.goal))}>Clear terrain</button>
              <button type="button" className={button} onClick={() => replaceBoard(createBoard())}>Reset board</button>
            </div>
          </div>
        </aside>

        <section className={`${panel} p-2.5 sm:p-4`} aria-labelledby="maze-board-title">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="maze-board-title" className="font-semibold">Maze board <span className="ml-1 font-mono text-xs font-normal text-text-muted">{board.columns} × {board.rows}</span></h2>
            <span role="status" className={`text-xs font-semibold ${event.kind === 'no-path' ? 'text-compare' : 'text-sorted'}`}>
              {event.kind === 'no-path' ? 'No path found' : event.kind === 'path' ? 'Path found' : ''}
            </span>
          </div>
          <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Board brushes">
            {brushes.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={value === brush}
                onClick={() => setBrush(value)}
                className={`${button} ${value === brush ? 'border-accent/60 bg-accent/15 text-text' : 'text-text-muted'}`}
              >{label}</button>
            ))}
          </div>
          <div className="overflow-hidden rounded-md border border-border">
            <MazeGrid
              board={board}
              brush={brush}
              cells={frame.cells}
              current={frame.current}
              onEditStart={player.reset}
              onEdit={(tool, cells) => setBoard((previous) => editBoard(previous, tool, cells))}
            />
          </div>
          <p id="maze-grid-help" className="mt-2 text-xs leading-relaxed text-text-muted">
            Drag to paint or move S and G. With a keyboard, use arrow keys and press Enter to apply the selected tool.
          </p>
          <ul aria-label="Maze legend" className="mt-3 flex flex-wrap gap-x-3 gap-y-2 border-t border-border pt-3 text-xs text-text-muted">
            {(meta.slug === 'bidirectional-bfs' ? [...legend, ['goal-wave', 'Goal wave', '']] : legend).map(([style, label, symbol]) => (
              <li key={style} className="flex items-center gap-1.5">
                <span aria-hidden="true" className={`maze-legend maze-legend-${style}`}>{symbol}</span>{label}
              </li>
            ))}
          </ul>
          <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3 text-xs sm:grid-cols-5">
            {[
              ['Unique visits', frame.uniqueVisits],
              ['Frontier', frame.frontierSize],
              ['Trace steps', player.index],
              ['Path length', event.kind === 'path' ? event.path.length - 1 : '–'],
              ['Path cost', event.kind === 'path' ? event.cost : '–'],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-text-muted">{label}</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          {weighted && (
            <dl aria-label="Current expansion costs" className="mt-2 flex flex-wrap gap-x-4 gap-y-1 border-t border-border pt-2 text-xs">
              {[
                ['Cost from start (g)', g],
                ['Entry weight', entry],
                ...(usesHeuristic ? [
                  ['Estimate (h)', h],
                  ['Priority (f = g + h)', g !== null && h !== null ? g + h : null],
                ] : []),
              ].map(([label, value]) => (
                <div key={label} className="flex items-baseline gap-1.5">
                  <dt className="text-text-muted">{label}</dt>
                  <dd className="font-mono font-semibold tabular-nums text-accent-soft">{value ?? '–'}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>

        <section className={`${panel} overflow-hidden`} aria-label="Algorithm code">
          <h2 className="hidden px-3 pt-3 text-sm font-semibold lg:block">Search code</h2>
          <button type="button" aria-expanded={codeOpen} aria-controls="maze-code" onClick={() => setCodeOpen(!codeOpen)} className="flex w-full justify-between p-3 text-left text-sm font-semibold lg:hidden">
            Search code <span aria-hidden="true">{codeOpen ? '−' : '+'}</span>
          </button>
          <div id="maze-code" className={`${codeOpen ? 'block' : 'hidden'} p-2 lg:block`}>
            <CodePanel code={algorithm.code} activeLine={algorithm.lines[event.kind]} syntax />
          </div>
        </section>
      </div>

      <div className="mt-3 space-y-3">
        <MazePlayback player={player} note={explain(event, board.columns, weighted)} />
        <MazeComparison board={board} />
      </div>
    </div>
  )
}

import { useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import type { CellPhase } from '../../algorithms/pathfinding/replay'
import type { Board, Terrain } from '../../algorithms/pathfinding/types'

export type Brush = Terrain | 'start' | 'goal'

const phaseLabels: Record<CellPhase, string> = {
  frontier: 'frontier',
  'frontier-goal': 'goal-side frontier',
  visited: 'visited',
  'visited-goal': 'goal-side visit',
  path: 'path',
}

function cellsBetween(from: number, to: number, columns: number) {
  const row = Math.floor(from / columns)
  const column = from % columns
  const dy = Math.floor(to / columns) - row
  const dx = to % columns - column
  const count = Math.max(Math.abs(dx), Math.abs(dy))
  return Array.from({ length: count }, (_, i) => {
    const fraction = (i + 1) / count
    return Math.round(row + fraction * dy) * columns + Math.round(column + fraction * dx)
  })
}

interface GridProps {
  board: Board
  brush: Brush
  cells: ReadonlyMap<number, CellPhase>
  current: number | null
  onEditStart: () => void
  onEdit: (brush: Brush, cells: number[]) => void
}

export function MazeGrid({ board, brush, cells, current, onEditStart, onEdit }: GridProps) {
  const { columns, rows, terrain, start, goal } = board
  const [focused, setFocused] = useState(start)
  const gesture = useRef<{ pointer: number; brush: Brush; cell: number } | null>(null)

  function cellAt(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect()
    const column = Math.floor((event.clientX - bounds.left) / bounds.width * columns)
    const row = Math.floor((event.clientY - bounds.top) / bounds.height * rows)
    return column >= 0 && column < columns && row >= 0 && row < rows ? row * columns + column : null
  }

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || gesture.current) return
    const cell = cellAt(event)
    if (cell === null) return
    event.preventDefault()
    const activeBrush = cell === start ? 'start' : cell === goal ? 'goal' : brush
    gesture.current = { pointer: event.pointerId, brush: activeBrush, cell }
    event.currentTarget.setPointerCapture(event.pointerId)
    setFocused(cell)
    onEditStart()
    onEdit(activeBrush, [cell])
  }

  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const active = gesture.current
    if (active?.pointer !== event.pointerId) return
    const cell = cellAt(event)
    if (cell === null || active.cell === cell) return
    const updates = typeof active.brush === 'number' ? cellsBetween(active.cell, cell, columns) : [cell]
    active.cell = cell
    onEdit(active.brush, updates)
  }

  function endGesture(event: PointerEvent<HTMLDivElement>) {
    if (gesture.current?.pointer === event.pointerId) gesture.current = null
  }

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    const row = Math.floor(focused / columns)
    const column = focused % columns
    let next = focused
    switch (event.key) {
      case 'ArrowLeft': if (column > 0) next--; break
      case 'ArrowRight': if (column + 1 < columns) next++; break
      case 'ArrowUp': if (row > 0) next -= columns; break
      case 'ArrowDown': if (row + 1 < rows) next += columns; break
      case 'Home': next = row * columns; break
      case 'End': next = row * columns + columns - 1; break
      default: return
    }
    event.preventDefault()
    event.currentTarget.querySelector<HTMLButtonElement>(`[data-cell="${next}"]`)?.focus()
  }

  return (
    <div
      className="maze-grid"
      role="grid"
      aria-label="Maze board"
      aria-describedby="maze-grid-help"
      aria-rowcount={rows}
      aria-colcount={columns}
      onKeyDown={navigate}
      onPointerDown={pointerDown}
      onPointerMove={pointerMove}
      onPointerUp={(event) => { pointerMove(event); endGesture(event) }}
      onPointerCancel={endGesture}
      onLostPointerCapture={endGesture}
    >
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} role="row" className="maze-row" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {Array.from({ length: columns }, (_, column) => {
            const cell = row * columns + column
            const weight = terrain[cell]
            const phase = cells.get(cell)
            const marker = cell === start ? 'start' : cell === goal ? 'goal' : undefined
            const label = weight === 0 ? 'wall' : `${marker ? `${marker}, ` : ''}cost ${weight}`
            return (
              <div key={cell} role="gridcell">
                <button
                  type="button"
                  className="maze-cell"
                  data-cell={cell}
                  data-terrain={weight}
                  data-phase={phase}
                  data-current={current === cell || undefined}
                  data-marker={marker}
                  aria-label={`${row + 1}, ${column + 1}, ${label}${phase ? `, ${phaseLabels[phase]}` : ''}${current === cell ? ', current' : ''}`}
                  tabIndex={cell === focused ? 0 : -1}
                  onFocus={() => setFocused(cell)}
                  onClick={(event) => {
                    // Pointer edits use capture; keyboard and assistive technology activate here.
                    if (event.detail !== 0) return
                    onEditStart()
                    onEdit(brush, [cell])
                  }}
                >
                  {marker ? (
                    <span className="maze-marker" aria-hidden="true">
                      {marker === 'start' ? 'S' : 'G'}
                      {weight > 1 && <span className="maze-weight">{weight}</span>}
                    </span>
                  ) : weight > 1 && <span className="maze-weight" aria-hidden="true">{weight}</span>}
                </button>
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}

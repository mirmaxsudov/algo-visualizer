import { useMemo } from 'react'
import { buildTree, placeNodes } from '../../algorithms/searching/bstLookup'
import type { BstFrame, BstInput } from '../../algorithms/searching/bstLookup'
import { ScrollPanel } from './ScrollPanel'

const ROW = 72
const NODE = 36
const TOP = 46

/** The whole tree at fixed positions, with the lookup path drawn over it. */
export function TreeStage({ frame, input }: { frame: BstFrame; input: BstInput }) {
  const { values } = input
  const nodes = useMemo(() => placeNodes(buildTree(values)), [values])
  const byValue = new Map(nodes.map((node) => [node.value, node]))
  const nodeWidth = Math.max(44, ...nodes.map(({ value }) => String(value).length * 9 + 20))
  const column = nodeWidth + 28
  const depth = Math.max(0, ...nodes.map((node) => node.depth))
  const width = (nodes.length + 1) * column
  const height = TOP + (depth + 1) * ROW + NODE
  const x = (at: number) => (at + 1) * column
  const y = (level: number) => TOP + level * ROW

  const travelled = new Set(frame.path)
  const ruledOut = new Set(frame.ruledOut)
  const { chosen, emptyAt, outcome } = frame
  const chosenChild = chosen && nodes.find(({ parent, side }) => parent === chosen.from && side === chosen.side)
  // A decision can lead to a missing child. Draw the slot as soon as it is chosen.
  const empty = emptyAt ?? (chosen && !chosenChild ? { parent: chosen.from, side: chosen.side } : null)
  const emptyParent = empty?.parent == null ? null : byValue.get(empty.parent) ?? null
  const slot = empty && {
    x: emptyParent ? x(emptyParent.column + (empty.side === 'left' ? -0.5 : 0.5)) : width / 2,
    y: emptyParent ? y(emptyParent.depth + 1) : y(0),
  }
  const current = frame.current === null ? null : byValue.get(frame.current) ?? null
  const root = nodes.find(({ parent }) => parent === null)
  const focus = slot ?? (current ? { x: x(current.column), y: y(current.depth) } : { x: root ? x(root.column) : 0, y: 0 })

  return (
    <div>
      <div className="search-line mb-2 flex items-center gap-3 text-sm">
        <span className="search-target">target {input.target}</span>
        <span className="font-mono text-text-muted">
          {frame.path.length ? `path: ${frame.path.join(' → ')}${emptyAt ? ' → empty' : ''}` : 'path: not started'}
        </span>
      </div>
      <ScrollPanel label="Binary search tree" focusX={focus.x} focusY={focus.y} className="max-h-[30rem]">
        <svg
          width={width}
          height={height}
          className="mx-auto block"
          role="img"
          aria-label={nodes.length
            ? `Tree with ${nodes.length} ${nodes.length === 1 ? 'node' : 'nodes'} and root ${root?.value}. ${frame.note}`
            : 'Empty tree'}
        >
          {nodes.map((node) => {
            const parent = node.parent === null ? undefined : byValue.get(node.parent)
            if (!parent) return null
            const isChosen = chosen?.from === parent.value && chosen.side === node.side
            const onPath = travelled.has(node.value)
            const state = isChosen ? 'chosen' : onPath ? 'path' : ruledOut.has(node.value) ? 'eliminated' : 'idle'
            return (
              <g key={node.value}>
                <line className="search-edge" data-state={state} x1={x(parent.column)} y1={y(parent.depth)} x2={x(node.column)} y2={y(node.depth)} />
                {isChosen && <EdgeLabel x={(x(parent.column) + x(node.column)) / 2} y={(y(parent.depth) + y(node.depth)) / 2} text={`go ${node.side}`} />}
              </g>
            )
          })}
          {slot && (
            <g>
              {emptyParent && (
                <>
                  <line className="search-edge" data-state="chosen" x1={x(emptyParent.column)} y1={y(emptyParent.depth)} x2={slot.x} y2={slot.y} />
                  {chosen && <EdgeLabel x={(x(emptyParent.column) + slot.x) / 2} y={(y(emptyParent.depth) + slot.y) / 2} text={`go ${chosen.side}`} />}
                </>
              )}
              <rect className="search-empty-node" x={slot.x - 26} y={slot.y - 14} width={52} height={28} rx={6} />
              <text className="search-node-text" x={slot.x} y={slot.y} fontSize={12}>empty</text>
            </g>
          )}
          {nodes.map(({ value, column: at, depth: level }) => {
            const found = outcome?.found && outcome.value === value
            const order = frame.path.indexOf(value)
            const state = found ? 'match'
              : value === frame.current ? 'active'
                : order !== -1 ? 'checked'
                  : ruledOut.has(value) ? 'eliminated' : 'idle'
            return (
              <g key={value} className="search-node" data-state={state}>
                <rect x={x(at) - nodeWidth / 2} y={y(level) - NODE / 2} width={nodeWidth} height={NODE} rx={NODE / 2} />
                <text className="search-node-text" x={x(at)} y={y(level)}>{value}</text>
                {(found || value === frame.current) && (
                  <text className="search-node-tag" x={x(at)} y={y(level) - NODE / 2 - 9}>{found ? '✓ found' : '▼ node'}</text>
                )}
                {order !== -1 && !found && value !== frame.current && (
                  <text className="search-node-tag" x={x(at)} y={y(level) - NODE / 2 - 9}>visit {order + 1}</text>
                )}
              </g>
            )
          })}
        </svg>
      </ScrollPanel>
    </div>
  )
}

function EdgeLabel({ x, y, text }: { x: number; y: number; text: string }) {
  return <text className="search-edge-label" x={x} y={y}>{text}</text>
}

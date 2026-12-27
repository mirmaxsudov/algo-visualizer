import { useMemo } from 'react'
import type { QuickSortStep } from './types'
import type { TreeNode } from './tree'

interface QuickSortTreeProps {
  root: TreeNode | null
  step: QuickSortStep
}

/** Node box + row/column spacing (SVG units). */
const NODE_W = 68
const NODE_H = 40
const COL_W = 80
const ROW_H = 72
const PAD = 16

type Status = 'done' | 'current' | 'active' | 'pending'

interface Placed {
  node: TreeNode
  cx: number
  cy: number
}

/** Leaf-packing layout: leaves get sequential columns, parents center on kids. */
function layout(root: TreeNode): { placed: Placed[]; cols: number; rows: number } {
  const placed: Placed[] = []
  const xOf = new Map<string, number>()
  let nextLeaf = 0
  let maxDepth = 0

  const visit = (n: TreeNode): number => {
    maxDepth = Math.max(maxDepth, n.depth)
    let col: number
    if (n.children.length === 0) {
      col = nextLeaf++
    } else {
      const kids = n.children.map(visit)
      col = (kids[0] + kids[kids.length - 1]) / 2
    }
    xOf.set(n.id, col)
    placed.push({
      node: n,
      cx: PAD + col * COL_W + COL_W / 2,
      cy: PAD + n.depth * ROW_H + NODE_H / 2,
    })
    return col
  }

  visit(root)
  return { placed, cols: Math.max(1, nextLeaf), rows: maxDepth + 1 }
}

function statusOf(
  node: TreeNode,
  sorted: Set<number>,
  activeIds: Set<string>,
  currentId: string | null,
): Status {
  let allSorted = true
  for (let k = node.lo; k <= node.hi; k++) {
    if (!sorted.has(k)) {
      allSorted = false
      break
    }
  }
  if (allSorted) return 'done'
  if (node.id === currentId) return 'current'
  if (activeIds.has(node.id)) return 'active'
  return 'pending'
}

const STROKE: Record<Status, string> = {
  done: 'var(--color-sorted)',
  current: 'var(--color-accent)',
  active: 'var(--color-accent-soft)',
  pending: 'var(--color-border)',
}

/**
 * Renders the Quick Sort recursion as a binary tree. Each node is a
 * `quickSort(lo, hi)` call; the edges are the left/right sub-array splits. Nodes
 * light up as the algorithm descends — pending (dim), active (on the call
 * stack), current (being partitioned now), or done (fully sorted). A node's
 * pivot is revealed only once it has been visited.
 */
export function QuickSortTree({ root, step }: QuickSortTreeProps) {
  const { placed, cols, rows } = useMemo(
    () => (root ? layout(root) : { placed: [], cols: 1, rows: 1 }),
    [root],
  )

  const sorted = useMemo(() => new Set(step.sorted), [step.sorted])
  const activeIds = useMemo(
    () => new Set(step.callStack.map((f) => `${f.lo}:${f.hi}`)),
    [step.callStack],
  )
  const currentId =
    step.callStack.length > 0
      ? (() => {
          const f = step.callStack[step.callStack.length - 1]
          return `${f.lo}:${f.hi}`
        })()
      : null

  const width = cols * COL_W + PAD * 2
  const height = rows * ROW_H + PAD * 2
  const byId = new Map(placed.map((p) => [p.node.id, p]))

  return (
    <div className="rounded-xl border border-border bg-surface p-3 sm:p-4">
      <div className="mb-2 text-xs font-semibold tracking-wide text-text-muted uppercase">
        Recursion tree
      </div>
      {!root ? (
        <p className="text-sm text-text-muted">Nothing to sort.</p>
      ) : (
        <div className="overflow-auto">
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            className="max-w-none"
            role="img"
            aria-label="Quick sort recursion tree"
          >
            {/* Edges first, so nodes paint on top. */}
            {placed.map((p) =>
              p.node.children.map((child) => {
                const c = byId.get(child.id)
                if (!c) return null
                return (
                  <line
                    key={`${p.node.id}->${child.id}`}
                    x1={p.cx}
                    y1={p.cy + NODE_H / 2}
                    x2={c.cx}
                    y2={c.cy - NODE_H / 2}
                    stroke="var(--color-border)"
                    strokeWidth={1.5}
                  />
                )
              }),
            )}

            {placed.map(({ node, cx, cy }) => {
              const status = statusOf(node, sorted, activeIds, currentId)
              const revealed = status !== 'pending'
              const textColor =
                status === 'pending' ? 'var(--color-text-muted)' : 'var(--color-text)'
              return (
                <g key={node.id} opacity={status === 'pending' ? 0.55 : 1}>
                  <rect
                    x={cx - NODE_W / 2}
                    y={cy - NODE_H / 2}
                    width={NODE_W}
                    height={NODE_H}
                    rx={7}
                    fill={status === 'current' ? 'var(--color-accent)' : 'var(--color-surface-2)'}
                    fillOpacity={status === 'current' ? 0.18 : 1}
                    stroke={STROKE[status]}
                    strokeWidth={status === 'current' ? 2 : 1.25}
                  />
                  <text
                    x={cx}
                    y={cy - 3}
                    textAnchor="middle"
                    fontSize={11}
                    fontFamily="ui-monospace, monospace"
                    fill={textColor}
                  >
                    [{node.lo}..{node.hi}]
                  </text>
                  <text
                    x={cx}
                    y={cy + 11}
                    textAnchor="middle"
                    fontSize={10}
                    fontFamily="ui-monospace, monospace"
                    fill={revealed ? 'var(--color-pivot)' : 'var(--color-text-muted)'}
                  >
                    {node.leaf
                      ? revealed
                        ? `= ${node.pivotValue}`
                        : '•'
                      : revealed
                        ? `piv ${node.pivotValue}`
                        : '…'}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>
      )}
    </div>
  )
}

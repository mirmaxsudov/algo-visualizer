import {AnimatePresence, motion} from 'framer-motion'
import {useMemo} from 'react'
import type {CellRole} from './Cell'
import type {MergeNode, MergeStep} from '../../algorithms/sorting/mergeSortViz'

/** Pixel geometry. Columns are keyed to array indices so the tree lines up
 * vertically with the bar chart below it. */
const COL_W = 26
const ROW_H = 68
const BOX_H = 40

const ROLE_BG: Record<CellRole, string> = {
  default: 'var(--color-bar)',
  left: 'var(--color-pivot)',
  right: 'var(--color-accent)',
  compare: 'var(--color-compare)',
  write: 'var(--color-swap)',
  placed: 'var(--color-sorted)',
  empty: 'var(--color-bar)',
}

/** Flatten the tree to a list for rendering. */
function flatten(node: MergeNode, out: MergeNode[] = []): MergeNode[] {
  out.push(node)
  if (node.left) flatten(node.left, out)
  if (node.right) flatten(node.right, out)
  return out
}

/** Role of one value within the currently-active merging node. */
function cellRole(absIndex: number, step: MergeStep): CellRole {
  const head = step.k >= 0 ? step.k : step.hi
  if (absIndex < head) return 'placed'
  if (absIndex === step.k) return 'write'
  return absIndex < step.mid ? 'left' : 'right'
}

export function MergeTree({
                            tree,
                            step,
                            index,
                          }: {
  tree: MergeNode
  step: MergeStep
  /** Current player step index, used to reveal nodes as splits happen. */
  index: number
}) {
  const nodes = useMemo(() => flatten(tree), [tree])
  const n = tree.hi
  const maxDepth = nodes.reduce((m, nd) => Math.max(m, nd.depth), 0)
  const width = n * COL_W
  const height = (maxDepth + 1) * ROW_H

  const centerX = (nd: MergeNode) => ((nd.lo + nd.hi) / 2) * COL_W
  const topY = (nd: MergeNode) => nd.depth * ROW_H

  return (
    <div className="h-full w-full overflow-auto">
      <div className="relative mx-auto" style={{width, height, minWidth: '100%'}}>
        {/* Connector layer. */}
        <svg
          className="pointer-events-none absolute inset-0"
          width={width}
          height={height}
        >
          {nodes.map((nd) =>
            [nd.left, nd.right].map((child) => {
              if (!child) return null
              const visible = index >= child.enterStep
              return (
                <motion.line
                  key={child.id}
                  x1={centerX(nd)}
                  y1={topY(nd) + BOX_H}
                  x2={centerX(child)}
                  y2={topY(child)}
                  stroke="var(--color-border)"
                  strokeWidth={1.5}
                  initial={{opacity: 0}}
                  animate={{opacity: visible ? 1 : 0}}
                  transition={{duration: 0.25}}
                />
              )
            }),
          )}
        </svg>

        {/* Node layer. */}
        <AnimatePresence>
          {nodes.map((nd) => {
            if (index < nd.enterStep) return null
            const isLeaf = nd.hi - nd.lo === 1
            const isActive = step.activeId === nd.id
            const isMerged =
              isLeaf || (nd.mergeEndStep >= 0 && index >= nd.mergeEndStep)
            const isMerging =
              nd.mergeStartStep >= 0 &&
              index >= nd.mergeStartStep &&
              index < nd.mergeEndStep
            const values = step.array.slice(nd.lo, nd.hi)

            return (
              <motion.div
                key={nd.id}
                layout
                initial={{opacity: 0, scale: 0.8, y: -8}}
                animate={{opacity: 1, scale: 1, y: 0}}
                exit={{opacity: 0, scale: 0.8}}
                transition={{duration: 0.25, ease: 'easeOut'}}
                className="absolute flex items-center gap-0.5 rounded-lg border p-1"
                style={{
                  left: nd.lo * COL_W,
                  top: topY(nd),
                  width: (nd.hi - nd.lo) * COL_W,
                  height: BOX_H,
                  borderColor: isActive
                    ? 'var(--color-accent)'
                    : 'var(--color-border)',
                  backgroundColor: isActive
                    ? 'color-mix(in srgb, var(--color-accent) 12%, var(--color-surface))'
                    : 'var(--color-surface)',
                  boxShadow: isActive
                    ? '0 0 0 2px color-mix(in srgb, var(--color-accent) 40%, transparent)'
                    : 'none',
                }}
              >
                {values.map((value, offset) => {
                  const abs = nd.lo + offset
                  const role: CellRole = isMerging
                    ? cellRole(abs, step)
                    : isMerged
                      ? 'placed'
                      : 'default'
                  return (
                    <div
                      key={offset}
                      className="flex h-full flex-1 items-center justify-center rounded-sm font-mono text-[10px] font-semibold tabular-nums text-white transition-colors duration-200"
                      style={{backgroundColor: ROLE_BG[role]}}
                      title={String(value)}
                    >
                      {nd.hi - nd.lo <= 20 ? value : ''}
                    </div>
                  )
                })}
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </div>
  )
}

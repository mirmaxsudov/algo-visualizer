import {AnimatePresence, motion} from 'framer-motion'
import type {MergeStep} from '../../algorithms/sorting/mergeSortViz'
import {Cell} from './Cell'

/**
 * The "merge table": the two sorted source runs (left/right) with the i and j
 * read pointers, and the output buffer that fills as elements are picked. This
 * is the part the recursion tree and bar chart can't show — where you actually
 * see *why* each element is chosen.
 */
export function MergeBuffer({step}: {step: MergeStep}) {
  const merging =
    (step.phase === 'compare' ||
      step.phase === 'write' ||
      step.phase === 'merged') &&
    step.mid >= 0

  return (
    <div className="flex h-full flex-col rounded-xl border border-border bg-surface p-3 sm:p-4">
      <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-text-muted">
        Merge buffer
      </div>
      <AnimatePresence mode="wait">
        {merging ? (
          <motion.div
            key={step.activeId ?? 'merge'}
            initial={{opacity: 0, y: 6}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -6}}
            transition={{duration: 0.2}}
            className="flex min-h-0 flex-1 flex-col justify-center gap-4"
          >
            <Run label="Left run" values={step.left} pointer={step.li} />
            <Run label="Right run" values={step.right} pointer={step.rj} />
            <div className="h-px bg-border" />
            <Output step={step} />
          </motion.div>
        ) : (
          <div className="flex flex-1 items-center justify-center text-center text-sm text-text-muted">
            The merge buffer appears while two sorted halves are being combined.
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** One source run with its read pointer (i or j) marked below the chosen cell. */
function Run({
  label,
  values,
  pointer,
}: {
  label: string
  values: number[]
  pointer: number
}) {
  const isLeft = label.startsWith('Left')
  return (
    <div>
      <div className="mb-1 text-[11px] font-semibold text-text-muted">
        {label}
      </div>
      <div className="flex flex-wrap gap-1">
        {values.map((value, idx) => {
          const active = idx === pointer
          const consumed = pointer >= 0 && idx < pointer
          return (
            <div key={idx} className="flex flex-col items-center">
              <Cell
                value={value}
                role={active ? 'compare' : consumed ? 'placed' : isLeft ? 'left' : 'right'}
              />
              <span className="mt-0.5 h-3 text-[10px] font-semibold leading-none text-accent-soft">
                {active ? (isLeft ? 'i' : 'j') : ''}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** The output buffer, with the next write slot (k) highlighted. */
function Output({step}: {step: MergeStep}) {
  const writeSlot = step.phase === 'compare' && step.k >= 0 ? step.k - step.lo : -1
  return (
    <div>
      <div className="mb-1 text-[11px] font-semibold text-text-muted">
        Output → written back to positions [{step.lo}, {step.hi})
      </div>
      <div className="flex flex-wrap gap-1">
        {step.out.map((value, idx) => (
          <div key={idx} className="flex flex-col items-center">
            <Cell
              value={value}
              role={idx === writeSlot ? 'write' : value === null ? 'empty' : 'placed'}
            />
            <span className="mt-0.5 h-3 text-[10px] font-semibold leading-none text-accent-soft">
              {idx === writeSlot ? 'k' : ''}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

import type { AlgorithmMeta } from '../../engine/types'
import { GraphSwitcher } from './GraphSwitcher'

/** Section navigation, title, and complexity for a graph visualizer. */
export function GraphHeader({ meta }: { meta: AlgorithmMeta }) {
  return (
    <>
      <GraphSwitcher activeSlug={meta.slug} />

      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold sm:text-2xl">{meta.name}</h1>
          <p className="mt-1 max-w-2xl text-sm text-text-muted">{meta.description}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-md border border-border bg-surface px-2.5 py-1">
            Time <span className="font-mono text-accent-soft">{meta.timeComplexity}</span>
          </span>
          <span className="rounded-md border border-border bg-surface px-2.5 py-1">
            Space <span className="font-mono text-accent-soft">{meta.spaceComplexity}</span>
          </span>
        </div>
      </div>
    </>
  )
}

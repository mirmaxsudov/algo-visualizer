import { Link } from '@tanstack/react-router'
import { graphGroups } from '../../algorithms/graph'

/** Row of links between the graph visualizers; highlights the active slug. */
export function GraphSwitcher({ activeSlug }: { activeSlug: string }) {
  return (
    <nav aria-label="Graph algorithms" className="mb-6 flex flex-wrap gap-2">
      {graphGroups.flatMap(({ metas }) => metas).map(({ slug, name }) => (
        <Link
          key={slug}
          // Every slug in the registry has a matching route file.
          to={`/graph/${slug}` as '/graph/kruskal'}
          className={`rounded-lg border px-3 py-1.5 text-sm ${
            slug === activeSlug
              ? 'border-accent bg-accent/15 text-text'
              : 'border-border text-text-muted hover:bg-surface-2'
          }`}
        >
          {name}
        </Link>
      ))}
    </nav>
  )
}

import {Link} from '@tanstack/react-router'
import {sortingAlgorithms} from '../algorithms/sorting'

/** Row of links to every sorting algorithm; highlights the active slug. */
export function AlgorithmSwitcher({activeSlug}: {activeSlug: string}) {
  return (
    <div className="mb-6 flex flex-wrap gap-2">
      {sortingAlgorithms.map((a) => (
        <Link
          key={a.meta.slug}
          // Every registry slug has a matching generated route, so this
          // template is always a valid path — assert it to the typed union.
          to={`/sorting/${a.meta.slug}` as '/sorting/bubble-sort'}
          className={`rounded-lg border px-3 py-1.5 text-sm ${
            a.meta.slug === activeSlug
              ? 'border-accent bg-accent/15 text-text'
              : 'border-border text-text-muted hover:bg-surface-2'
          }`}
        >
          {a.meta.name}
        </Link>
      ))}
    </div>
  )
}

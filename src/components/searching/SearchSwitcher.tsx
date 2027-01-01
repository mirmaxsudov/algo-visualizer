import { Link } from '@tanstack/react-router'
import { searchingMetas } from '../../algorithms/searching'

/** Row of links to every searching algorithm; highlights the active slug. */
export function SearchSwitcher({ activeSlug }: { activeSlug: string }) {
  return (
    <nav aria-label="Searching algorithms" className="mb-6 flex flex-wrap gap-2">
      {searchingMetas.map(({ slug, name }) => (
        <Link
          key={slug}
          // Every slug in the registry has a matching route file.
          to={`/searching/${slug}` as '/searching/linear-search'}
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

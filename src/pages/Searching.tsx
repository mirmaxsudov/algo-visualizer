import { Link } from '@tanstack/react-router'
import { searchingGroups } from '../algorithms/searching'

/** Landing page that links to every searching visualizer. */
export function Searching() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <h1 className="text-2xl font-semibold sm:text-3xl">Searching</h1>
      <p className="mt-2 max-w-2xl text-text-muted">
        Pick an algorithm, choose what to look for, and step through each
        decision until the target is found or ruled out.
      </p>
      {searchingGroups.map(({ name, algorithms }) => (
        <section key={name} className="mt-8">
          <h2 className="mb-3 text-lg font-semibold">{name}</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {algorithms.map((meta) => (
              <li key={meta.slug}>
                <Link
                  to={`/searching/${meta.slug}` as '/searching/linear-search'}
                  className="flex h-full flex-col rounded-xl border border-border bg-surface p-5 transition hover:border-accent hover:bg-surface-2"
                >
                  <h3 className="font-semibold">{meta.name}</h3>
                  <p className="mt-2 flex-1 text-sm text-text-muted">{meta.description}</p>
                  <p className="mt-4 text-xs text-text-muted">
                    Time <span className="font-mono text-accent-soft">{meta.timeComplexity}</span>
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

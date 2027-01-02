import { Link } from '@tanstack/react-router'
import { graphGroups } from '../algorithms/graph'

/** Landing page that links to every graph visualizer. */
export function GraphAlgorithms() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <h1 className="text-2xl font-semibold sm:text-3xl">Graph Algorithms</h1>
      <p className="mt-2 max-w-2xl text-text-muted">
        Connect vertices for the lowest total weight, or put tasks in an order
        that respects their prerequisites. Step through each decision.
      </p>
      {graphGroups.map(({ name, metas }) => (
        <section key={name} className="mt-8">
          <h2 className="mb-3 text-lg font-semibold">{name}</h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {metas.map((meta) => (
              <li key={meta.slug}>
                <Link
                  to={`/graph/${meta.slug}` as '/graph/kruskal'}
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

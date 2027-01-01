import { Link } from '@tanstack/react-router'

const categories = [
  {
    name: 'Sorting',
    blurb: 'Bubble, merge, quick & more — watch the bars settle into place.',
    to: '/sorting/bubble-sort',
    ready: true,
  },
  {
    name: 'Searching',
    blurb: 'Follow probes through arrays, trees, hash tables, and text to find a target.',
    to: '/searching',
    ready: true,
  },
  {
    name: 'Pathfinding',
    blurb: 'Compare searches in a maze or route a car through timed city traffic.',
    to: '/pathfinding',
    ready: true,
  },
  {
    name: 'Graph Algorithms',
    blurb: 'Build minimum spanning trees with Kruskal and Prim, one edge at a time.',
    to: '/graph',
    ready: true,
  },
  {
    name: 'Dynamic Programming',
    blurb: 'Watch tables fill for knapsack, LCS, and edit distance.',
    to: '#',
    ready: false,
  },
]

export function Home() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      {/* Hero */}
      <section className="py-14 text-center sm:py-20">
        <p className="mb-3 text-sm font-medium text-accent-soft">
          Interactive algorithm visualizations
        </p>
        <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
          See how algorithms <span className="text-accent">actually think</span>.
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-text-muted">
          See how sorting, searching, pathfinding, and other algorithms work.
          Follow each step as the code lights up line by line.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            to="/sorting/bubble-sort"
            className="rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
          >
            Start with Sorting →
          </Link>
          <Link
            to="/about"
            className="rounded-lg border border-border px-5 py-3 text-sm hover:bg-surface-2"
          >
            About this project
          </Link>
        </div>
      </section>

      {/* Category grid */}
      <section className="grid gap-4 pb-20 sm:grid-cols-2">
        {categories.map((c) => {
          const card = (
            <div
              className={`h-full rounded-xl border border-border bg-surface p-6 transition ${
                c.ready ? 'hover:border-accent hover:bg-surface-2' : 'opacity-60'
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">{c.name}</h2>
                {!c.ready && (
                  <span className="rounded-full border border-border px-2 py-0.5 text-xs text-text-muted">
                    Coming soon
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm text-text-muted">{c.blurb}</p>
            </div>
          )
          return c.ready ? (
            <Link key={c.name} to={c.to}>
              {card}
            </Link>
          ) : (
            <div key={c.name}>{card}</div>
          )
        })}
      </section>
    </div>
  )
}

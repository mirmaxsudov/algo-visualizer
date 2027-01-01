import { Link, useRouterState } from '@tanstack/react-router'

export function Navbar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  // Highlight each visualizer across its algorithm routes.
  const links = [
    { to: '/', label: 'Home', active: pathname === '/' },
    {
      to: '/sorting/bubble-sort',
      label: 'Sorting',
      active: pathname.startsWith('/sorting'),
    },
    { to: '/searching', label: 'Searching', active: pathname.startsWith('/searching') },
    { to: '/pathfinding', label: 'Pathfinding', active: pathname.startsWith('/pathfinding') },
    { to: '/graph', label: 'Graphs', active: pathname.startsWith('/graph') },
    { to: '/about', label: 'About', active: pathname === '/about' },
  ]

  return (
    <header className="sticky top-0 z-10 border-b border-border bg-bg/80 backdrop-blur">
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-2 font-semibold">
          <img src="/logo.png" alt="AlgoViz logo" className="h-7 w-7 rounded-md" />
          <span>AlgoViz</span>
        </Link>
        <div className="flex flex-wrap items-center justify-end gap-1 text-xs sm:text-sm">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`rounded-lg px-1.5 py-1.5 sm:px-3 ${
                l.active
                  ? 'bg-surface-2 text-text'
                  : 'text-text-muted hover:text-text'
              }`}
            >
              {l.label}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  )
}

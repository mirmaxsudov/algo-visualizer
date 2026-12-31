import { Link } from '@tanstack/react-router'

export function PathfindingScenarios({ active }: { active: 'maze' | 'city' }) {
  const tab = (selected: boolean) => `rounded-lg px-3 py-1.5 text-sm font-medium ${selected ? 'bg-accent/20 text-accent-soft' : 'text-text-muted hover:bg-surface-2 hover:text-text'}`
  return (
    <nav aria-label="Pathfinding scenarios" className="mx-auto flex max-w-[90rem] gap-1 px-3 pt-4 sm:px-6 lg:px-8">
      <Link to="/pathfinding" activeOptions={{ exact: true }} className={tab(active === 'maze')}>Maze</Link>
      <Link to="/pathfinding/city" activeOptions={{ exact: true }} className={tab(active === 'city')}>Smart City</Link>
    </nav>
  )
}

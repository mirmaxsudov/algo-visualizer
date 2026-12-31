import { useState } from 'react'
import { planCity } from '../../algorithms/city/routing'
import type { CityAlgorithm, CitySearch, CityTrip } from '../../algorithms/city/types'
import { cityButton } from './CitySettings'
import { clockText, duration, meters } from './cityFormat'

const algorithms: { id: CityAlgorithm; name: string }[] = [{ id: 'dijkstra', name: 'Dijkstra' }, { id: 'astar', name: 'A*' }]

export function CityComparison({ trip }: { trip: CityTrip }) {
  const [comparison, setComparison] = useState<{ trip: CityTrip; searches: CitySearch[] }>()
  const results = comparison?.trip === trip ? comparison.searches : undefined
  return (
    <section aria-labelledby="city-compare-title" className="rounded-xl border border-border bg-surface p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="city-compare-title" className="font-semibold">Compare route searches</h2>
          <p className="mt-1 text-xs text-text-muted">Both searches use the same trip, departure time, road settings, and signal schedules.</p>
        </div>
        <button type="button" className={cityButton} onClick={() => setComparison({ trip, searches: algorithms.map(({ id }) => planCity(trip, id)) })}>
          Run comparison
        </button>
      </div>
      {results && (
        <div className="mt-3 overflow-x-auto" role="region" aria-label="Route comparison results" tabIndex={0}>
          <table className="w-full min-w-[33rem] border-collapse text-left text-sm">
            <thead className="text-xs text-text-muted">
              <tr>{['Algorithm', 'Arrival', 'Trip time', 'Signal wait', 'Visits', 'Distance'].map((heading) => <th key={heading} scope="col" className="p-2">{heading}</th>)}</tr>
            </thead>
            <tbody>
              {results.map(({ route, visits }, index) => (
                <tr key={algorithms[index].id} className="border-t border-border">
                  <th scope="row" className="p-2 font-medium">{algorithms[index].name}</th>
                  <td className="p-2 font-mono">{route ? clockText(route.arrival) : 'No route'}</td>
                  <td className="p-2 font-mono">{route ? duration(route.arrival - trip.departure) : '–'}</td>
                  <td className="p-2 font-mono">{route ? duration(route.wait) : '–'}</td>
                  <td className="p-2 font-mono">{visits}</td>
                  <td className="p-2 font-mono">{route ? meters(route.distance) : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

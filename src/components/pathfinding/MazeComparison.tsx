import { useState } from 'react'
import { pathfindingAlgorithms } from '../../algorithms/pathfinding'
import type { Board, SearchMetrics } from '../../algorithms/pathfinding/types'

interface Comparison {
  board: Board
  rows: { name: string; metrics: SearchMetrics }[]
}

export function MazeComparison({ board }: { board: Board }) {
  const [comparison, setComparison] = useState<Comparison>()
  const results = comparison?.board === board ? comparison.rows : undefined

  function compare() {
    setComparison({
      board,
      rows: pathfindingAlgorithms.map(({ meta, run }) => ({ name: meta.name, metrics: run(board).metrics })),
    })
  }

  return (
    <section aria-labelledby="maze-comparison-title" className="rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="maze-comparison-title" className="font-semibold">Compare algorithms</h2>
          <p className="mt-1 text-xs text-text-muted">Run all six searches on the current maze. Path length counts moves, and cost adds the terrain entered.</p>
        </div>
        <button type="button" onClick={compare} className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-surface-2">
          {results ? 'Run again' : 'Run comparison'}
        </button>
      </div>
      {results && (
        <div className="mt-4 overflow-x-auto" role="region" aria-label="Comparison results" tabIndex={0}>
          <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
            <thead className="text-xs text-text-muted">
              <tr>
                <th scope="col" className="p-2">Algorithm</th>
                <th scope="col" className="p-2">Status</th>
                <th scope="col" className="p-2 text-right">Unique visits</th>
                <th scope="col" className="p-2 text-right">Trace steps</th>
                <th scope="col" className="p-2 text-right">Path length</th>
                <th scope="col" className="p-2 text-right">Path cost</th>
              </tr>
            </thead>
            <tbody>
              {results.map(({ name, metrics }) => (
                <tr key={name} className="border-t border-border">
                  <th scope="row" className="p-2 font-medium">{name}</th>
                  <td className={`p-2 ${metrics.found ? 'text-sorted' : 'text-compare'}`}>{metrics.found ? 'Found' : 'No path'}</td>
                  <td className="p-2 text-right font-mono">{metrics.uniqueVisits}</td>
                  <td className="p-2 text-right font-mono">{metrics.stepCount}</td>
                  <td className="p-2 text-right font-mono">{metrics.pathLength ?? '–'}</td>
                  <td className="p-2 text-right font-mono">{metrics.pathCost ?? '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

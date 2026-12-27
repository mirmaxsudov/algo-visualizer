import type { TraceEvent } from '../../algorithms/pathfinding/types'
import type { Player } from '../../engine/usePlayer'

const control = 'rounded-lg border border-border px-3 py-2 text-sm hover:bg-surface-2 disabled:opacity-40'

export function MazePlayback({ player, note }: { player: Player<TraceEvent>; note: string }) {
  const { index, steps, speed, isPlaying, isFinished } = player
  const last = steps.length - 1
  return (
    <section aria-label="Playback" className="rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-4">
        <label htmlFor="maze-timeline" className="text-sm font-medium">Search timeline</label>
        <span className="shrink-0 font-mono text-xs tabular-nums text-text-muted">{index} / {last}</span>
      </div>
      <input
        id="maze-timeline"
        type="range"
        min={0}
        max={last}
        value={index}
        aria-valuetext={`Step ${index} of ${last}`}
        onChange={(event) => player.goTo(Number(event.target.value))}
        className="my-2 w-full accent-accent"
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={control} onClick={player.reset}>Reset</button>
          <button type="button" className={control} onClick={player.stepBack} disabled={index === 0} aria-label="Step back">◀</button>
          <button type="button" className="min-w-20 rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-bg hover:bg-accent-soft" onClick={player.toggle}>
            {isPlaying ? 'Pause' : isFinished ? 'Replay' : 'Play'}
          </button>
          <button type="button" className={control} onClick={player.stepForward} disabled={isFinished} aria-label="Step forward">▶</button>
        </div>
        <label className="flex items-center gap-2 text-sm text-text-muted">
          Speed
          <select value={speed} onChange={(event) => player.setSpeed(Number(event.target.value))} className={`${control} bg-bg text-text`}>
            {[0.5, 1, 2, 4, 8, 16].map((value) => <option key={value} value={value}>{value}×</option>)}
          </select>
        </label>
      </div>
      <p aria-live={isPlaying ? 'off' : 'polite'} className="mt-3 min-h-9 border-t border-border pt-3 text-sm text-text-muted">{note}</p>
    </section>
  )
}

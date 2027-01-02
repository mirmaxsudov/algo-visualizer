import type { Player } from '../../engine/usePlayer'
import { Controls } from '../Controls'

/** The shared controls with their shortcuts. Spans both columns below the graph on wide screens. */
export function PlaybackBar<TStep>({ player }: { player: Player<TStep> }) {
  return (
    <div className="min-w-0 md:order-last md:col-span-2">
      <Controls player={player} />
      <p className="mt-3 text-center text-xs text-text-muted">
        Shortcuts: <kbd className="font-mono">Space</kbd> play/pause ·{' '}
        <kbd className="font-mono">←</kbd> / <kbd className="font-mono">→</kbd> step ·{' '}
        <kbd className="font-mono">R</kbd> reset
      </p>
    </div>
  )
}

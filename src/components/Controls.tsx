import type { Player } from '../engine/usePlayer'

interface ControlsProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  player: Player<any>
  /** Omit for visualizers whose input is not random. */
  onShuffle?: () => void
}

const SPEEDS = [0.5, 1, 2, 4]

/** Playback control bar: step/play/scrub/speed, plus an optional reshuffle. */
export function Controls({ player, onShuffle }: ControlsProps) {
  const {
    index,
    steps,
    isPlaying,
    isFinished,
    speed,
    toggle,
    stepForward,
    stepBack,
    goTo,
    reset,
    setSpeed,
  } = player

  const lastIndex = Math.max(0, steps.length - 1)

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-3 sm:p-4">
      {/* Scrubber */}
      <input
        type="range"
        min={0}
        max={lastIndex}
        value={index}
        onChange={(e) => goTo(Number(e.target.value))}
        className="w-full accent-accent"
        aria-label="Scrub steps"
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-center gap-2 sm:justify-start">
          <button
            type="button"
            onClick={reset}
            className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-surface-2"
            title="Reset"
            aria-label="Reset"
          >
            ⏮
          </button>
          <button
            type="button"
            onClick={stepBack}
            disabled={index === 0}
            className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-surface-2 disabled:opacity-40"
            title="Step back"
            aria-label="Step back"
          >
            ◀
          </button>
          <button
            type="button"
            onClick={toggle}
            className="rounded-lg bg-accent px-5 py-2 text-sm font-semibold text-white hover:opacity-90"
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? '⏸ Pause' : isFinished ? '↻ Replay' : '▶ Play'}
          </button>
          <button
            type="button"
            onClick={stepForward}
            disabled={isFinished}
            className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-surface-2 disabled:opacity-40"
            title="Step forward"
            aria-label="Step forward"
          >
            ▶
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-text-muted sm:justify-end">
          <span className="tabular-nums">
            {index} / {lastIndex}
          </span>
          <span className="mx-1 h-4 w-px bg-border" />
          <span>Speed</span>
          <div className="flex overflow-hidden rounded-lg border border-border">
            {SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSpeed(s)}
                aria-pressed={speed === s}
                className={`px-2.5 py-1 text-xs ${
                  speed === s
                    ? 'bg-accent text-white'
                    : 'hover:bg-surface-2'
                }`}
              >
                {s}×
              </button>
            ))}
          </div>
          {onShuffle && (
            <button
              type="button"
              onClick={onShuffle}
              className="ml-2 rounded-lg border border-border px-3 py-1.5 text-xs hover:bg-surface-2"
              title="Generate a new random array"
            >
              🔀 Shuffle
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

import {useCallback, useEffect, useState} from 'react'

/**
 * A generic "step player". Given a precomputed list of steps (of any shape),
 * it drives playback: play / pause / step / scrub / speed. Every visualization
 * in the app reuses this — algorithms only need to *produce* a step list, the
 * player handles all timing and controls.
 */
export interface Player<TStep> {
  /** The full, immutable list of steps. */
  steps: TStep[]
  /** Index of the currently displayed step. */
  index: number
  /** The currently displayed step (undefined only if steps is empty). */
  current: TStep | undefined
  isPlaying: boolean
  isFinished: boolean
  /** Playback speed multiplier (1 = base speed). */
  speed: number

  play: () => void
  pause: () => void
  toggle: () => void
  stepForward: () => void
  stepBack: () => void
  /** Jump to an arbitrary step (used by the scrubber). */
  goTo: (index: number) => void
  /** Back to the first step and pause. */
  reset: () => void
  setSpeed: (speed: number) => void
}

/** Base delay between auto-advanced steps, in ms (at speed = 1). */
const BASE_DELAY_MS = 350

export function usePlayer<TStep>(steps: TStep[], delayMs = BASE_DELAY_MS): Player<TStep> {
  const [playback, setPlayback] = useState({ steps, index: 0, playing: false })
  const [speed, setSpeed] = useState(1)

  const lastIndex = Math.max(0, steps.length - 1)
  const { index, playing: isPlaying } = playback.steps === steps
    ? playback
    : { index: 0, playing: false }
  const isFinished = index >= lastIndex

  // Switch traces before rendering a frame from the new input.
  if (playback.steps !== steps) setPlayback({ steps, index: 0, playing: false })

  const play = useCallback(() => {
    if (lastIndex === 0) return
    setPlayback((state) => ({
      ...state, index: state.index >= lastIndex ? 0 : state.index, playing: true,
    }))
  }, [lastIndex])

  const pause = useCallback(() => {
    setPlayback((state) => state.playing ? { ...state, playing: false } : state)
  }, [])

  const toggle = useCallback(() => {
    if (lastIndex === 0) return
    setPlayback((state) => state.playing
      ? { ...state, playing: false }
      : { ...state, index: state.index >= lastIndex ? 0 : state.index, playing: true })
  }, [lastIndex])

  const clamp = useCallback(
    (i: number) => Math.max(0, Math.min(i, lastIndex)),
    [lastIndex],
  )

  const stepForward = useCallback(() => {
    setPlayback((state) => ({ ...state, index: clamp(state.index + 1), playing: false }))
  }, [clamp])

  const stepBack = useCallback(() => {
    setPlayback((state) => ({ ...state, index: clamp(state.index - 1), playing: false }))
  }, [clamp])

  const goTo = useCallback(
    (i: number) => {
      setPlayback((state) => ({ ...state, index: clamp(i), playing: false }))
    },
    [clamp],
  )

  const reset = useCallback(() => {
    setPlayback((state) => ({ ...state, index: 0, playing: false }))
  }, [])

  // Auto-advance timer, re-armed after each step while playing.
  useEffect(() => {
    if (!isPlaying || index >= lastIndex) return
    const timer = setTimeout(() => {
      const nextIndex = index + 1
      setPlayback((state) => state === playback
        ? { ...state, index: nextIndex, playing: nextIndex < lastIndex }
        : state)
    }, delayMs / speed)
    return () => clearTimeout(timer)
  }, [isPlaying, index, lastIndex, speed, delayMs, playback])

  return {
    steps,
    index,
    current: steps[index],
    isPlaying,
    isFinished,
    speed,
    play,
    pause,
    toggle,
    stepForward,
    stepBack,
    goTo,
    reset,
    setSpeed,
  }
}

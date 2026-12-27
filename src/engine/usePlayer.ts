import {useCallback, useEffect, useRef, useState} from 'react'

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

export function usePlayer<TStep>(steps: TStep[]): Player<TStep> {
  const [index, setIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)

  const lastIndex = Math.max(0, steps.length - 1)
  const isFinished = index >= lastIndex

  // Whenever a new step list is loaded (e.g. a reshuffle or a different
  // algorithm), rewind to the start and stop playing.
  useEffect(() => {
    setIndex(0)
    setIsPlaying(false)
  }, [steps])

  const play = useCallback(() => {
    if (steps.length <= 1) return
    // If we're at the end, restart from the beginning.
    setIndex((i) => (i >= steps.length - 1 ? 0 : i))
    setIsPlaying(true)
  }, [steps.length])

  const pause = useCallback(() => setIsPlaying(false), [])
  const toggle = useCallback(() => {
    setIsPlaying((p) => {
      if (!p && steps.length > 1) {
        setIndex((i) => (i >= steps.length - 1 ? 0 : i))
        return true
      }
      return false
    })
  }, [steps.length])

  const clamp = useCallback(
    (i: number) => Math.max(0, Math.min(i, lastIndex)),
    [lastIndex],
  )

  const stepForward = useCallback(() => {
    setIsPlaying(false)
    setIndex((i) => clamp(i + 1))
  }, [clamp])

  const stepBack = useCallback(() => {
    setIsPlaying(false)
    setIndex((i) => clamp(i - 1))
  }, [clamp])

  const goTo = useCallback(
    (i: number) => {
      setIsPlaying(false)
      setIndex(clamp(i))
    },
    [clamp],
  )

  const reset = useCallback(() => {
    setIsPlaying(false)
    setIndex(0)
  }, [])

  // Auto-advance timer, re-armed after each step while playing.
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    if (!isPlaying) return
    if (index >= lastIndex) {
      setIsPlaying(false)
      return
    }
    timer.current = setTimeout(() => {
      setIndex((i) => Math.min(i + 1, lastIndex))
    }, BASE_DELAY_MS / speed)

    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [isPlaying, index, lastIndex, speed])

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

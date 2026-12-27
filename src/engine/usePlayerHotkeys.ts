import { useHotkeys } from 'react-hotkeys-hook'
import type { Player } from './usePlayer'

/**
 * Binds the standard playback shortcuts to a `Player`:
 *   Space — play/pause · → step forward · ← step back · R reset.
 *
 * Built on react-hotkeys-hook, which by default ignores key events originating
 * from form fields (`enableOnFormTags` is off), so typing in the custom-array
 * input or nudging the size slider with the arrow keys won't hijack playback.
 * Shared by every visualizer so the behavior stays identical across algorithms.
 */
export function usePlayerHotkeys<TStep>(player: Player<TStep>) {
  const { toggle, stepForward, stepBack, reset } = player

  // preventDefault on Space/arrows stops the page from scrolling on key press.
  useHotkeys('space', () => toggle(), { preventDefault: true }, [toggle])
  useHotkeys('right', () => stepForward(), { preventDefault: true }, [stepForward])
  useHotkeys('left', () => stepBack(), { preventDefault: true }, [stepBack])
  useHotkeys('r', () => reset(), undefined, [reset])
}

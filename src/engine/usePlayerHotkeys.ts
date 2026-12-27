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
export function usePlayerHotkeys<TStep>(player: Player<TStep>, respectControls = false) {
  const { toggle, stepForward, stepBack, reset } = player
  const ignoreEventWhen = (event: KeyboardEvent) => respectControls
    && event.target instanceof Element
    && Boolean(event.target.closest('button, a, summary, [role="grid"]'))

  // preventDefault on Space/arrows stops the page from scrolling on key press.
  useHotkeys('space', () => toggle(), { preventDefault: true, ignoreEventWhen }, [toggle])
  useHotkeys('right', () => stepForward(), { preventDefault: true, ignoreEventWhen }, [stepForward])
  useHotkeys('left', () => stepBack(), { preventDefault: true, ignoreEventWhen }, [stepBack])
  useHotkeys('r', () => reset(), { ignoreEventWhen }, [reset])
}

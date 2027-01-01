import { parseInteger } from '../searching/input.ts'
import type { Parsed } from '../searching/input.ts'

/** Small enough to label on the canvas, and far from any loss of precision. */
export const MAX_WEIGHT = 999

export function parseWeight(text: string): Parsed<number> {
  const parsed = parseInteger(text, 'weight')
  if (parsed.ok && Math.abs(parsed.value) > MAX_WEIGHT) {
    return { ok: false, error: `Use a weight from -${MAX_WEIGHT} to ${MAX_WEIGHT}.` }
  }
  return parsed
}

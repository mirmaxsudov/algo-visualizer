/** Split a displayed implementation into the lines the code panel expects. */
export function toLines(source: string): string[] {
  return source.trim().split('\n')
}

/**
 * Find the line starting with `text` (indentation included). Traces refer to
 * source text instead of line numbers, so editing the displayed code cannot
 * silently shift a highlight: a missing line fails as soon as the module loads.
 */
export function lineOf(code: string[], text: string, occurrence = 0): number {
  let seen = 0
  const line = code.findIndex((candidate) => candidate.startsWith(text) && seen++ === occurrence)
  if (line === -1) throw new Error(`No code line starts with "${text}"`)
  return line
}

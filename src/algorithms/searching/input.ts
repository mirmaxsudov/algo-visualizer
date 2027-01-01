/** Turns form text into algorithm input. Kept free of React so it can be tested. */
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

const fail = (error: string): { ok: false; error: string } => ({ ok: false, error })

export function parseInteger(text: string, name: string): Parsed<number> {
  const token = text.trim()
  // Number('') is 0, so a blank field has to be caught before converting.
  if (!token) return fail(`Enter a ${name}. To use zero, type 0.`)
  if (!/^[+-]?\d+$/.test(token)) return fail(`“${token}” is not a whole number.`)
  const value = Number(token)
  if (!Number.isSafeInteger(value)) return fail(`${token} is too large to represent exactly.`)
  return { ok: true, value: value === 0 ? 0 : value }
}

export function parseIntegerList(
  text: string, { max, allowEmpty = false }: { max: number; allowEmpty?: boolean },
): Parsed<number[]> {
  const trimmed = text.trim()
  if (!trimmed) return allowEmpty ? { ok: true, value: [] } : fail('Enter at least one number.')
  const tokens = trimmed.split(/\s*,\s*|\s+/)
  const values: number[] = []
  for (const token of tokens) {
    if (!token) return fail('There is a blank item between commas. Add a number or remove the comma.')
    const parsed = parseInteger(token, 'number')
    if (!parsed.ok) return parsed
    values.push(parsed.value)
  }
  if (values.length > max) return fail(`Use at most ${max} numbers. There are ${values.length}.`)
  return { ok: true, value: values }
}

/** Describe the first pair that breaks nondecreasing order, or null if sorted. */
export function findUnsorted(values: number[]): string | null {
  const at = values.findIndex((value, i) => i > 0 && value < values[i - 1])
  return at === -1
    ? null
    : `This search needs values in nondecreasing order, but ${values[at]} (index ${at}) comes after ${values[at - 1]}.`
}

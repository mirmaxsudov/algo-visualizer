import { useState } from 'react'

interface CustomArrayInputProps {
  /** Smallest allowed value. */
  minValue: number
  /** Largest allowed value. */
  maxValue: number
  /** Fewest allowed elements. */
  minCount: number
  /** Most allowed elements. */
  maxCount: number
  /** Called with the parsed values once input passes validation. */
  onApply: (values: number[]) => void
}

/**
 * Lets the user type their own array (comma- or space-separated). Validates
 * count and value bounds, surfaces a friendly error, and only emits a clean
 * number[] to the parent when valid.
 */
export function CustomArrayInput({
  minValue,
  maxValue,
  minCount,
  maxCount,
  onApply,
}: CustomArrayInputProps) {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()

    const tokens = text.split(/[\s,]+/).filter(Boolean)
    if (tokens.length === 0) {
      setError('Enter some numbers first.')
      return
    }
    if (tokens.length < minCount || tokens.length > maxCount) {
      setError(`Enter between ${minCount} and ${maxCount} numbers.`)
      return
    }

    const values: number[] = []
    for (const token of tokens) {
      const n = Number(token)
      if (!Number.isInteger(n)) {
        setError(`"${token}" is not a whole number.`)
        return
      }
      if (n < minValue || n > maxValue) {
        setError(`Values must be between ${minValue} and ${maxValue}.`)
        return
      }
      values.push(n)
    }

    setError(null)
    onApply(values)
  }

  return (
    <form
      onSubmit={submit}
      className="mb-4 rounded-xl border border-border bg-surface px-4 py-3 text-sm"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <label htmlFor="custom-array" className="shrink-0 text-text-muted">
          Custom array
        </label>
        <input
          id="custom-array"
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. 42, 17, 8, 23, 5"
          inputMode="numeric"
          aria-invalid={error != null}
          className="w-full rounded-lg border border-border bg-surface-2 px-3 py-2 font-mono text-text outline-none placeholder:text-text-muted focus:border-accent"
        />
        <button
          type="submit"
          className="shrink-0 rounded-lg bg-accent px-4 py-2 font-semibold text-white hover:opacity-90"
        >
          Apply
        </button>
      </div>
      <p
        className={`mt-2 text-xs ${error ? 'text-swap' : 'text-text-muted'}`}
        role={error ? 'alert' : undefined}
      >
        {error ??
          `Up to ${maxCount} whole numbers (${minValue}–${maxValue}), separated by commas or spaces.`}
      </p>
    </form>
  )
}

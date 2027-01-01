import { kmpSearch, toCharacters } from '../algorithms/searching/kmpSearch'
import type { KmpInput } from '../algorithms/searching/kmpSearch'
import { KmpStage } from '../components/searching/KmpStage'
import type { Draft, ParsedDraft } from '../components/searching/SearchWorkspace'
import { SearchWorkspace } from '../components/searching/SearchWorkspace'

type Key = 'text' | 'pattern'

const MAX_TEXT = 40
const MAX_PATTERN = 16

const LEGEND = [
  { state: 'idle', symbol: '', label: 'Not compared' },
  { state: 'equal', symbol: '=', label: 'Characters match' },
  { state: 'differ', symbol: '≠', label: 'Characters differ' },
  { state: 'checked', symbol: '•', label: 'Matched prefix or ready table cell' },
  { state: 'selected', symbol: '', label: 'Fallback value' },
  { state: 'match', symbol: '', label: 'Recorded match' },
]

/** Spaces are ordinary characters here, so neither field is trimmed. */
function parse({ text, pattern }: Draft<Key>): ParsedDraft<Key, KmpInput> {
  const errors: Partial<Draft<Key>> = {}
  const textLength = toCharacters(text).length
  const patternLength = toCharacters(pattern).length
  if (textLength > MAX_TEXT) errors.text = `Use at most ${MAX_TEXT} characters. There are ${textLength}.`
  if (patternLength === 0) errors.pattern = 'Enter a pattern with at least one character.'
  else if (patternLength > MAX_PATTERN) errors.pattern = `Use at most ${MAX_PATTERN} characters. There are ${patternLength}.`
  return errors.text || errors.pattern ? { errors } : { input: { text, pattern } }
}

export function KmpVisualizer() {
  return (
    <SearchWorkspace
      algorithm={kmpSearch}
      fields={[
        { key: 'text', label: 'Text', hint: `Up to ${MAX_TEXT} characters. Case and spaces count. It can be empty.` },
        { key: 'pattern', label: 'Pattern', hint: `1 to ${MAX_PATTERN} characters` },
      ]}
      toDraft={({ text, pattern }) => ({ text, pattern })}
      parse={parse}
      legend={LEGEND}
      stats={(frame) => [
        { label: 'Character comparisons', value: frame.comparisons },
        { label: 'Matches', value: frame.matches.length },
      ]}
      formatResult={(offsets) => `[${offsets.join(', ')}]`}
    >
      {(frame, input, frames) => <KmpStage frame={frame} input={input} frames={frames} />}
    </SearchWorkspace>
  )
}

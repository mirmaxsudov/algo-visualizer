import { hashLookup } from '../algorithms/searching/hashLookup'
import type { HashInput } from '../algorithms/searching/hashLookup'
import { parseInteger, parseIntegerList } from '../algorithms/searching/input'
import { HashStage } from '../components/searching/HashStage'
import type { Draft, ParsedDraft } from '../components/searching/SearchWorkspace'
import { SearchWorkspace } from '../components/searching/SearchWorkspace'

type Key = 'keys' | 'bucketCount' | 'target'

const MAX_KEYS = 20
const MAX_BUCKETS = 12

const LEGEND = [
  { state: 'idle', symbol: '', label: 'Not checked' },
  { state: 'selected', symbol: '', label: 'Selected bucket' },
  { state: 'active', symbol: '', label: 'Comparing' },
  { state: 'checked', symbol: '•', label: 'Checked' },
  { state: 'eliminated', symbol: '', label: 'Ignored' },
  { state: 'match', symbol: '✓', label: 'Match' },
]

function parse(draft: Draft<Key>): ParsedDraft<Key, HashInput> {
  const keys = parseIntegerList(draft.keys, { max: MAX_KEYS, allowEmpty: true })
  const target = parseInteger(draft.target, 'key')
  const count = parseInteger(draft.bucketCount, 'bucket count')
  const countInRange = count.ok && count.value >= 1 && count.value <= MAX_BUCKETS
  if (keys.ok && target.ok && countInRange) {
    return { input: { keys: keys.value, bucketCount: count.value, target: target.value } }
  }
  return {
    errors: {
      ...(keys.ok ? {} : { keys: keys.error }),
      ...(target.ok ? {} : { target: target.error }),
      ...(countInRange ? {} : { bucketCount: count.ok ? `Use from 1 to ${MAX_BUCKETS} buckets.` : count.error }),
    },
  }
}

export function HashSearchVisualizer() {
  return (
    <SearchWorkspace
      algorithm={hashLookup}
      fields={[
        {
          key: 'keys',
          label: 'Keys in insertion order',
          hint: `Up to ${MAX_KEYS} whole numbers. Each distinct key is stored once, so repeats are ignored. Leave this blank for an empty table.`,
        },
        { key: 'bucketCount', label: 'Buckets', hint: `From 1 to ${MAX_BUCKETS}`, short: true },
        { key: 'target', label: 'Key to find', hint: 'A whole number', short: true },
      ]}
      toDraft={({ keys, bucketCount, target }) => ({
        keys: keys.join(', '), bucketCount: String(bucketCount), target: String(target),
      })}
      parse={parse}
      legend={LEGEND}
      stats={(frame, input) => [
        { label: 'Key comparisons', value: frame.comparisons },
        { label: 'Stored keys', value: new Set(input.keys).size },
      ]}
      formatResult={String}
    >
      {(frame, input) => <HashStage frame={frame} input={input} />}
    </SearchWorkspace>
  )
}

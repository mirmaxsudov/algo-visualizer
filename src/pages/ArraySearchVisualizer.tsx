import { arraySearchAlgorithms } from '../algorithms/searching'
import type { ArraySearchInput } from '../algorithms/searching/arrayTrace'
import { findUnsorted, parseInteger, parseIntegerList } from '../algorithms/searching/input'
import { ArrayStage } from '../components/searching/ArrayStage'
import { SearchWorkspace } from '../components/searching/SearchWorkspace'
import type { Draft, ParsedDraft } from '../components/searching/SearchWorkspace'

type Key = 'values' | 'target'

const MAX_VALUES = 32

const LEGEND = [
  { state: 'idle', symbol: '', label: 'Not checked' },
  { state: 'active', symbol: '●', label: 'Checking' },
  { state: 'checked', symbol: '•', label: 'Checked' },
  { state: 'match', symbol: '✓', label: 'Match' },
]
const RULED_OUT = { state: 'eliminated', symbol: '', label: 'Ruled out' }

const toDraft = ({ values, target }: ArraySearchInput): Draft<Key> =>
  ({ values: values.join(', '), target: String(target) })

function parse(draft: Draft<Key>, requiresSorted: boolean): ParsedDraft<Key, ArraySearchInput> {
  const values = parseIntegerList(draft.values, { max: MAX_VALUES })
  const target = parseInteger(draft.target, 'target')
  const unsorted = values.ok && requiresSorted ? findUnsorted(values.value) : null
  if (values.ok && target.ok && !unsorted) return { input: { values: values.value, target: target.value } }
  return {
    errors: {
      ...(!values.ok ? { values: values.error } : unsorted ? { values: unsorted } : {}),
      ...(target.ok ? {} : { target: target.error }),
    },
  }
}

function sortValues(draft: Draft<Key>): Draft<Key> {
  const values = parseIntegerList(draft.values, { max: MAX_VALUES })
  return values.ok ? { ...draft, values: values.value.sort((a, b) => a - b).join(', ') } : draft
}

export function ArraySearchVisualizer({ slug }: { slug: string }) {
  const algorithm = arraySearchAlgorithms.find(({ meta }) => meta.slug === slug)
  // Each route passes a registered slug, so this is only a type guard.
  if (!algorithm) return null
  const { requiresSorted } = algorithm

  return (
    <SearchWorkspace
      algorithm={algorithm}
      fields={[
        {
          key: 'values',
          label: 'Array values',
          hint: `Up to ${MAX_VALUES} whole numbers, separated by commas or spaces. ${requiresSorted ? 'They must be in nondecreasing order.' : 'Any order works.'}`,
        },
        { key: 'target', label: 'Target', hint: 'A whole number', short: true },
      ]}
      toDraft={toDraft}
      parse={(draft) => parse(draft, requiresSorted)}
      action={requiresSorted
        ? { label: 'Sort input', hint: 'Sorting moves values to new indexes, so results refer to the sorted array.', apply: sortValues }
        : undefined}
      legend={requiresSorted ? [...LEGEND, RULED_OUT] : LEGEND}
      stats={(frame, input) => [
        { label: 'Probes', value: frame.probes.length },
        { label: 'Elements', value: input.values.length },
      ]}
      formatResult={String}
    >
      {(frame, input, frames) => <ArrayStage frame={frame} input={input} frames={frames} />}
    </SearchWorkspace>
  )
}

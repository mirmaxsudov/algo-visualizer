import { bstLookup } from '../algorithms/searching/bstLookup'
import type { BstInput } from '../algorithms/searching/bstLookup'
import { parseInteger, parseIntegerList } from '../algorithms/searching/input'
import type { Draft, ParsedDraft } from '../components/searching/SearchWorkspace'
import { SearchWorkspace } from '../components/searching/SearchWorkspace'
import { TreeStage } from '../components/searching/TreeStage'

type Key = 'values' | 'target'

const MAX_VALUES = 15

const LEGEND = [
  { state: 'idle', symbol: '', label: 'Not visited' },
  { state: 'active', symbol: '▼', label: 'Current node' },
  { state: 'checked', symbol: '1', label: 'Visited' },
  { state: 'eliminated', symbol: '', label: 'Ruled out' },
  { state: 'match', symbol: '✓', label: 'Match' },
]

function parse(draft: Draft<Key>): ParsedDraft<Key, BstInput> {
  const values = parseIntegerList(draft.values, { max: MAX_VALUES, allowEmpty: true })
  const target = parseInteger(draft.target, 'target')
  if (values.ok && target.ok) return { input: { values: values.value, target: target.value } }
  return {
    errors: {
      ...(values.ok ? {} : { values: values.error }),
      ...(target.ok ? {} : { target: target.error }),
    },
  }
}

export function TreeSearchVisualizer() {
  return (
    <SearchWorkspace
      algorithm={bstLookup}
      fields={[
        {
          key: 'values',
          label: 'Values in insertion order',
          hint: `Up to ${MAX_VALUES} whole numbers. A repeated value keeps its existing node and adds nothing. Leave this blank for an empty tree.`,
        },
        { key: 'target', label: 'Target', hint: 'A whole number', short: true },
      ]}
      toDraft={({ values, target }) => ({ values: values.join(', '), target: String(target) })}
      parse={parse}
      legend={LEGEND}
      stats={(frame, input) => [
        { label: 'Nodes visited', value: frame.path.length },
        { label: 'Nodes in tree', value: new Set(input.values).size },
      ]}
      formatResult={(value) => value === null ? 'null' : `node ${value}`}
    >
      {(frame, input) => <TreeStage frame={frame} input={input} />}
    </SearchWorkspace>
  )
}

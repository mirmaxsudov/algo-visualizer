import { lineOf, toLines } from './code.ts'
import type { SearchAlgorithm, SearchFrame } from './types.ts'

export type Side = 'left' | 'right'

export interface SearchNode {
  value: number
  left: SearchNode | null
  right: SearchNode | null
}

export interface BstInput {
  /** Values in insertion order. */
  values: number[]
  target: number
}

export interface BstFrame extends SearchFrame<number | null> {
  /** Value of the node being compared. Values are unique, so they identify nodes. */
  current: number | null
  /** Every node compared so far, in order. */
  path: number[]
  /** The edge taken by this frame's decision. */
  chosen: { from: number; side: Side } | null
  /** Nodes in subtrees that earlier decisions excluded. */
  ruledOut: number[]
  /** The empty child the lookup ended on. A null parent means the tree is empty. */
  emptyAt: { parent: number | null; side: Side } | null
}

const code = toLines(`
type SearchNode = {
  value: number
  left: SearchNode | null
  right: SearchNode | null
}

function findInBST(
  root: SearchNode | null,
  target: number,
): SearchNode | null {
  let node = root
  while (node !== null) {
    if (target === node.value) return node
    if (target < node.value) node = node.left
    else node = node.right
  }
  return null
}
`)

const LINE = {
  root: lineOf(code, '  let node = root'),
  loop: lineOf(code, '  while (node !== null)'),
  compare: lineOf(code, '    if (target === node.value)'),
  left: lineOf(code, '    if (target < node.value)'),
  right: lineOf(code, '    else node'),
  missing: lineOf(code, '  return null'),
}

/** Insert values in order. A repeated value keeps the node it already has. */
export function buildTree(values: number[]): SearchNode | null {
  let root: SearchNode | null = null
  for (const value of values) {
    const added: SearchNode = { value, left: null, right: null }
    if (!root) {
      root = added
      continue
    }
    let node: SearchNode = root
    while (node.value !== value) {
      const side: Side = value < node.value ? 'left' : 'right'
      const next: SearchNode | null = node[side]
      if (!next) {
        node[side] = added
        break
      }
      node = next
    }
  }
  return root
}

export interface PlacedNode {
  value: number
  /** In-order position, which keeps every left subtree to the left. */
  column: number
  depth: number
  parent: number | null
  side: Side | null
}

/** Fixed positions for drawing. They depend only on the tree, never on a frame. */
export function placeNodes(root: SearchNode | null): PlacedNode[] {
  const placed: PlacedNode[] = []
  const visit = (node: SearchNode | null, depth: number, parent: number | null, side: Side | null) => {
    if (!node) return
    visit(node.left, depth + 1, node.value, 'left')
    placed.push({ value: node.value, column: placed.length, depth, parent, side })
    visit(node.right, depth + 1, node.value, 'right')
  }
  visit(root, 0, null, null)
  return placed
}

function generate({ values, target }: BstInput): BstFrame[] {
  const root = buildTree(values)
  const frames: BstFrame[] = []
  let path: number[] = []
  let ruledOut: number[] = []
  const push = (codeLine: number, note: string, details: Partial<BstFrame> = {}) => {
    frames.push({ current: null, chosen: null, emptyAt: null, outcome: null, ...details, codeLine, note, path, ruledOut })
  }

  push(LINE.root, root ? `Look for ${target}, starting at the root, ${root.value}.` : `Look for ${target}. The tree has no root.`)

  let node = root
  let emptyAt: BstFrame['emptyAt'] = { parent: null, side: 'left' }
  while (node !== null) {
    const { value } = node
    path = [...path, value]
    if (target === value) {
      push(LINE.compare, `${target} equals the current node, ${value}.`, { current: value })
      push(LINE.compare, `Return node ${value}. The path was ${path.join(' → ')}.`, {
        current: value,
        outcome: { found: true, value, label: `Found node ${value}` },
      })
      return frames
    }

    const side: Side = target < value ? 'left' : 'right'
    const other = side === 'left' ? 'right' : 'left'
    const decision = `${target} is ${side === 'left' ? 'less' : 'greater'} than ${value}`
    push(LINE.compare, `Compare ${target} with node ${value}. ${decision}.`, { current: value })

    const excluded = placeNodes(node[other]).map((placed) => placed.value)
    ruledOut = [...ruledOut, ...excluded]
    push(
      LINE[side],
      `${decision}, so go ${side}. ${excluded.length ? `Rule out the ${other} subtree (${excluded.join(', ')}).` : `There is no ${other} subtree to rule out.`}`,
      { current: value, chosen: { from: value, side } },
    )
    emptyAt = { parent: value, side }
    node = node[side]
  }

  push(LINE.loop, emptyAt.parent === null
    ? 'The tree is empty, so the loop never starts.'
    : `The ${emptyAt.side} child of ${emptyAt.parent} is empty, so the loop ends.`, { emptyAt })
  push(LINE.missing, `Return null because ${target} is not in the tree.`, {
    emptyAt, outcome: { found: false, value: null, label: `${target} is not in the tree` },
  })
  return frames
}

const balanced = [50, 30, 70, 20, 40, 60, 80]

export const bstLookup: SearchAlgorithm<BstInput, BstFrame, number | null> = {
  meta: {
    slug: 'binary-search-tree',
    name: 'Binary Search Tree Lookup',
    category: 'Searching',
    timeComplexity: 'O(h)',
    spaceComplexity: 'O(1)',
    description:
      'Starts at the root and goes left for smaller targets or right for larger ones. The cost depends on the height h: about log n for a balanced tree, but n for a fully skewed one.',
  },
  code,
  generate,
  presets: [
    { label: 'Balanced tree', input: { values: balanced, target: 60 }, expected: 60 },
    { label: 'Missing target', input: { values: balanced, target: 65 }, expected: null },
    { label: 'Skewed tree', input: { values: [10, 20, 30, 40, 50, 60, 70], target: 60 }, expected: 60 },
    { label: 'Root match', input: { values: balanced, target: 50 }, expected: 50 },
    { label: 'Empty tree', input: { values: [], target: 5 }, expected: null },
  ],
}

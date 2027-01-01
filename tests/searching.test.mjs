import assert from 'node:assert/strict'
import { stripTypeScriptTypes } from 'node:module'
import test from 'node:test'
import { arraySearchAlgorithms, searchingMetas } from '../src/algorithms/searching/index.ts'
import { bstLookup, buildTree, placeNodes } from '../src/algorithms/searching/bstLookup.ts'
import { bucketIndex, buildBuckets, hashLookup } from '../src/algorithms/searching/hashLookup.ts'
import { kmpSearch } from '../src/algorithms/searching/kmpSearch.ts'
import { findUnsorted, parseInteger, parseIntegerList } from '../src/algorithms/searching/input.ts'

const [linear, binary, jump, exponential, interpolation] = arraySearchAlgorithms
const last = (frames) => frames.at(-1)
const result = (algorithm, input) => last(algorithm.generate(input)).outcome.value

/** Run the code shown in the panel, so the display and the trace cannot drift. */
function displayed(algorithm, name) {
  const source = stripTypeScriptTypes(algorithm.code.join('\n'))
  return new Function(`${source}\nreturn ${name}`)()
}

function recordReads(values) {
  const reads = []
  const proxy = new Proxy(values, {
    get(target, key) {
      if (typeof key === 'string' && /^-?\d+$/.test(key)) reads.push(Number(key))
      return Reflect.get(target, key)
    },
  })
  return { proxy, reads }
}

function assertTrace(algorithm, input) {
  const frames = algorithm.generate(input)
  assert.deepEqual(algorithm.generate(input), frames, 'traces are deterministic')
  for (const [index, frame] of frames.entries()) {
    assert.ok(algorithm.code[frame.codeLine]?.trim(), `frame ${index} highlights a real line`)
    assert.ok(frame.note)
    assert.equal(frame.outcome !== null, index === frames.length - 1, 'only the last frame has a result')
  }
  assert.match(algorithm.code[last(frames).codeLine], /return/)
  return frames
}

const names = ['linearSearch', 'binarySearch', 'jumpSearch', 'exponentialSearch', 'interpolationSearch']

function assertArraySearch(algorithm, run, input) {
  const frames = assertTrace(algorithm, input)
  const { proxy, reads } = recordReads(input.values)
  assert.equal(last(frames).outcome.value, run(proxy, input.target), JSON.stringify(input))
  assert.deepEqual(last(frames).probes.map(({ index }) => index), reads, `probe order for ${JSON.stringify(input)}`)
  for (const frame of frames) {
    if (frame.comparison) {
      assert.equal(frame.comparison.value, input.values[frame.comparison.index])
      assert.equal(frame.comparison.index, frame.active)
    }
    if (frame.bracket) assert.ok(frame.bracket.low >= 0 && frame.bracket.high < input.values.length)
    for (const { index } of frame.markers) assert.ok(index >= -1 && index <= input.values.length)
    // The target must never be ruled out while it is present and not yet found.
    if (frame.candidates && input.values.includes(input.target)) {
      const { low, high } = frame.candidates
      const stillThere = input.values.slice(Math.max(0, low), high + 1).includes(input.target)
      const checked = frame.probes.some(({ value }) => value === input.target)
      assert.ok(stillThere || checked, `candidates lost the target: ${frame.note}`)
    }
  }
}

for (const [index, algorithm] of arraySearchAlgorithms.entries()) {
  const run = displayed(algorithm, names[index])
  test(`${algorithm.meta.name} presets match their expected results and the displayed code`, () => {
    for (const { input, expected, label } of algorithm.presets) {
      assert.equal(result(algorithm, input), expected, label)
      if (algorithm.requiresSorted) assert.equal(findUnsorted(input.values), null)
      assertArraySearch(algorithm, run, input)
    }
  })

  test(`${algorithm.meta.name} agrees with the displayed code for edge cases and many small arrays`, () => {
    const arrays = [[], [0], [5, 5, 5, 5], [-9, -3, 0, 0, 4, 4, 12], [-Number.MAX_SAFE_INTEGER, 0, Number.MAX_SAFE_INTEGER]]
    let seed = 7
    const random = (limit) => (seed = (seed * 48271) % 2147483647) % limit
    for (let n = 1; n <= 20; n++) {
      for (let round = 0; round < 6; round++) {
        arrays.push(Array.from({ length: n }, () => random(round % 2 ? 12 : 60)).sort((a, b) => a - b))
      }
    }
    for (const values of arrays) {
      const targets = new Set([...values, ...values.map((v) => v + 1), (values[0] ?? 0) - 1, 0])
      for (const target of targets) {
        const found = result(algorithm, { values, target })
        if (values.includes(target)) assert.equal(values[found], target)
        else assert.equal(found, -1)
        assertArraySearch(algorithm, run, { values, target })
      }
    }
  })
}

test('Linear Search returns the first match in unsorted data', () => {
  assert.equal(result(linear, { values: [9, 1, 9, 0], target: 9 }), 0)
  assert.equal(result(linear, { values: [3, 0, -2, 0], target: 0 }), 1)
})

test('Binary Search compares and shrinks the range in separate frames', () => {
  const frames = binary.generate(binary.presets[0].input)
  const compare = frames.findIndex(({ comparison }) => comparison)
  assert.deepEqual(frames[compare].candidates, { low: 0, high: 8 })
  assert.equal(frames[compare + 1].comparison, null)
  assert.deepEqual(frames[compare + 1].candidates, { low: 5, high: 8 })
})

test('Jump Search shows a partial final block', () => {
  const { input } = jump.presets[1]
  const frame = last(jump.generate(input))
  assert.deepEqual(frame.blocks.at(-1), { low: 9, high: 10 })
  assert.equal(frame.selectedBlock, 3)
})

test('Exponential Search keeps its probes at handoff and does not read past the array', () => {
  const frames = exponential.generate(exponential.presets[0].input)
  const handoff = frames.findIndex(({ phase }) => phase.startsWith('Phase 2'))
  assert.deepEqual(frames[handoff].probes.map(({ index }) => index), [0, 1, 2, 4, 8, 16])
  assert.deepEqual(frames[handoff].candidates, { low: 9, high: 15 })

  const outside = exponential.generate(exponential.presets[1].input)
  const event = outside.findIndex(({ markers }) => markers.some(({ index }) => index === 12))
  assert.equal(outside[event].markers[0].label, 'bound 16')
  assert.equal(outside[event].active, null)
  assert.equal(outside[event].probes.length, outside[event - 1].probes.length)
})

test('Interpolation Search reads a shared bound once and never divides by zero', () => {
  assert.deepEqual(last(interpolation.generate({ values: [7], target: 7 })).probes, [{ index: 0, value: 7 }])
  const equal = interpolation.generate({ values: [7, 7, 7], target: 7 })
  assert.equal(last(equal).probes.length, 2)
  assert.ok(equal.every(({ scale }) => scale?.formula == null))
})

test('tree lookup follows the displayed code for balanced, skewed, and empty trees', () => {
  const run = displayed(bstLookup, 'findInBST')
  for (const { input, expected, label } of bstLookup.presets) assert.equal(result(bstLookup, input), expected, label)
  for (const values of [[], [5], [50, 30, 70, 20, 40, 60, 80], [1, 2, 3, 4, 5], [5, 4, 3], [4, 4, 2, 4, 6, 2]]) {
    for (let target = -1; target <= 81; target++) {
      const frames = assertTrace(bstLookup, { values, target })
      assert.equal(last(frames).outcome.value, run(buildTree(values), target)?.value ?? null)
      assert.ok(!last(frames).ruledOut.includes(target))
      assert.equal(last(frames).emptyAt === null, values.includes(target))
    }
  }
  assert.deepEqual(last(bstLookup.generate(bstLookup.presets[0].input)).path, [50, 70, 60])
  assert.deepEqual(placeNodes(buildTree([4, 4, 2, 4, 6, 2])).map(({ value }) => value), [2, 4, 6])
})

test('hash lookup follows the displayed code for collisions, negative keys, and empty chains', () => {
  const run = displayed(hashLookup, 'hasKey')
  for (const { input, expected, label } of hashLookup.presets) assert.equal(result(hashLookup, input), expected, label)
  const keys = [2, 7, 12, 4, -3, -5, 0, 7, -3]
  for (let bucketCount = 1; bucketCount <= 12; bucketCount++) {
    const buckets = buildBuckets(keys, bucketCount)
    assert.equal(buckets.flat().length, new Set(keys).size)
    for (let target = -15; target <= 15; target++) {
      const frames = assertTrace(hashLookup, { keys, bucketCount, target })
      assert.equal(last(frames).outcome.value, run(buckets, target))
      assert.ok(last(frames).bucket >= 0 && last(frames).bucket < bucketCount)
    }
  }
  assert.ok(Object.is(bucketIndex(-5, 5), 0))
  const collision = hashLookup.generate(hashLookup.presets[0].input)
  assert.equal(last(collision).bucket, 2)
  assert.equal(last(collision).comparisons, 3)
  assert.equal(last(hashLookup.generate(hashLookup.presets[1].input)).comparisons, 0)
})

test('KMP follows the displayed code, including overlaps and non-ASCII text', () => {
  const run = displayed(kmpSearch, 'kmpSearch')
  const buildLps = displayed(kmpSearch, 'buildLps')
  const cases = kmpSearch.presets.map(({ input, expected, label }) => {
    assert.deepEqual(result(kmpSearch, input), expected, label)
    return input
  })
  const words = (length) => length === 0 ? [''] : words(length - 1).flatMap((word) => [`${word}A`, `${word}B`])
  for (const pattern of [1, 2, 3, 4].flatMap(words)) for (const text of words(7)) cases.push({ text, pattern })
  cases.push({ text: 'AB', pattern: 'ABC' }, { text: 'né né', pattern: 'né' }, { text: '👍a👍', pattern: '👍' })

  for (const input of cases) {
    const frames = assertTrace(kmpSearch, input)
    const text = Array.from(input.text)
    const pattern = Array.from(input.pattern)
    const expected = text.flatMap((_, i) => pattern.every((c, k) => text[i + k] === c) ? [i] : [])
    assert.deepEqual(last(frames).outcome.value, expected)
    assert.deepEqual(run(input.text, input.pattern), expected)
    assert.deepEqual(last(frames).lps, buildLps(pattern))
    let previous = null
    for (const frame of frames) {
      if (previous?.phase === 'search' && frame.phase === 'search') {
        assert.ok(frame.i >= previous.i, 'the text pointer never moves backward')
        assert.ok(frame.matches.length >= previous.matches.length, 'matches stay recorded')
        if (frame.fallback) assert.equal(frame.i, previous.i)
      }
      previous = frame
    }
  }
  assert.deepEqual(result(kmpSearch, { text: 'ABC', pattern: '' }), [])
})

test('input parsing keeps blank and zero distinct and reports invalid lists', () => {
  assert.equal(parseInteger('', 'target').ok, false)
  assert.equal(parseInteger('  ', 'target').ok, false)
  assert.deepEqual(parseInteger('0', 'target'), { ok: true, value: 0 })
  assert.ok(Object.is(parseInteger('-0', 'target').value, 0))
  for (const text of ['1.5', '1e3', 'x', '-', '9007199254740992']) assert.equal(parseInteger(text, 'target').ok, false)
  assert.deepEqual(parseIntegerList(' 3, -1  0,2 ', { max: 5 }), { ok: true, value: [3, -1, 0, 2] })
  for (const text of ['', '1,,2', '1,', ',1', '1 a', '1 2 3 4']) assert.equal(parseIntegerList(text, { max: 3 }).ok, false)
  assert.deepEqual(parseIntegerList('', { max: 3, allowEmpty: true }), { ok: true, value: [] })
  assert.match(findUnsorted([1, 3, 2]), /2 \(index 2\) comes after 3/)
  assert.equal(findUnsorted([1, 1, 2]), null)
})

test('every searching algorithm has a unique slug', () => {
  assert.equal(new Set(searchingMetas.map(({ slug }) => slug)).size, 8)
})

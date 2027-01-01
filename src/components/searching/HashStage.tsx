import { useMemo } from 'react'
import { buildBuckets } from '../../algorithms/searching/hashLookup'
import type { HashFrame, HashInput } from '../../algorithms/searching/hashLookup'
import { ScrollPanel } from './ScrollPanel'

const ROW = 52
const CELL = 36
const HEADER = 44
const BUCKET = 52
const LINK = 30

/** The full table. The key slides to its bucket, then a marker walks the chain. */
export function HashStage({ frame, input }: { frame: HashFrame; input: HashInput }) {
  const { keys, bucketCount, target } = input
  const buckets = useMemo(() => buildBuckets(keys, bucketCount), [keys, bucketCount])
  const entryWidth = Math.max(48, ...keys.map((key) => String(key).length * 9 + 20))
  const keyWidth = Math.max(84, String(target).length * 9 + 56)
  const bucketX = keyWidth + 28
  const entryX = (position: number) => bucketX + BUCKET + LINK + position * (entryWidth + LINK)
  const longest = Math.max(1, ...buckets.map((chain) => chain.length))
  const width = entryX(longest) + 64
  const rowY = (bucket: number) => HEADER + bucket * ROW
  const { bucket, entry, formula, outcome } = frame
  const comparing = bucket !== null && entry !== null && entry < buckets[bucket].length

  return (
    <div>
      <div className="search-line mb-2 pt-2 text-sm">
        <span className="mr-2 text-text-muted">Hash</span>
        <span className="font-mono">{formula ?? <span className="text-text-muted">not calculated yet</span>}</span>
      </div>
      <ScrollPanel
        label="Hash table"
        focusX={entry === null ? 0 : entryX(entry) + entryWidth / 2}
        focusY={bucket === null ? 0 : rowY(bucket) + CELL / 2}
        className="max-h-[30rem]"
      >
        <div className="relative mx-auto" style={{ width, height: HEADER + bucketCount * ROW }}>
          <span className="absolute top-1 text-xs text-text-muted" style={{ left: bucketX }}>bucket</span>
          <span className="absolute top-1 text-xs text-text-muted" style={{ left: entryX(0) }}>chain</span>
          <ol aria-label="Buckets">
            {buckets.map((chain, index) => {
              const selected = bucket === index
              const muted = bucket !== null && !selected
              return (
                <li
                  key={index}
                  className="absolute left-0"
                  style={{ top: rowY(index), width, height: CELL }}
                  aria-label={`Bucket ${index}: ${chain.length ? chain.join(', ') : 'empty'}${selected ? ', selected' : ''}`}
                >
                  <div className="search-cell absolute" data-state={selected ? 'selected' : muted ? 'eliminated' : 'idle'} style={{ left: bucketX, width: BUCKET, height: CELL }}>
                    {index}
                  </div>
                  {chain.length === 0 && (
                    <span className="absolute top-2 whitespace-nowrap text-sm text-text-muted" style={{ left: bucketX + BUCKET + 12 }}>∅ empty</span>
                  )}
                  {chain.map((key, position) => {
                    const isCurrent = selected && comparing && position === entry
                    const found = isCurrent && outcome?.found
                    const checked = selected && entry !== null && position < entry
                    const state = found ? 'match' : isCurrent ? 'active' : checked ? 'checked' : muted ? 'eliminated' : 'idle'
                    return (
                      <div key={key}>
                        <span aria-hidden="true" className="search-link" style={{ left: entryX(position) - LINK, width: LINK }}>→</span>
                        <div className="search-cell absolute" data-state={state} style={{ left: entryX(position), width: entryWidth, height: CELL }}>
                          {key}
                          <span className="search-symbol">{found ? '✓' : checked ? '•' : ''}</span>
                        </div>
                      </div>
                    )
                  })}
                  {selected && entry === chain.length && chain.length > 0 && (
                    <span className="absolute top-2 whitespace-nowrap text-sm text-compare" style={{ left: entryX(chain.length) - LINK + 8 }}>∅ end of chain</span>
                  )}
                </li>
              )
            })}
          </ol>
          <div className="search-key" style={{ width: keyWidth, height: CELL, transform: `translateY(${bucket === null ? 0 : rowY(bucket)}px)` }}>
            key {target}
            {bucket !== null && <span aria-hidden="true" className="absolute left-full ml-1.5">→</span>}
          </div>
          {comparing && (
            <div
              aria-hidden="true"
              className="search-entry-marker"
              data-found={outcome?.found === true}
              style={{ width: entryWidth + 8, height: CELL + 8, transform: `translate(${entryX(entry) - 4}px, ${rowY(bucket) - 4}px)` }}
            />
          )}
        </div>
      </ScrollPanel>
      <p className="mt-3 min-h-6 font-mono text-sm">
        {comparing ? (
          <>
            entry {buckets[bucket][entry]}{' '}
            <strong className={buckets[bucket][entry] === target ? 'text-sorted' : 'text-compare'}>{buckets[bucket][entry] === target ? '=' : '≠'}</strong>{' '}
            key {target}
          </>
        ) : <span className="font-sans text-text-muted">No comparison in this step</span>}
      </p>
    </div>
  )
}

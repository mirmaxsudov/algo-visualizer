import { toCharacters } from '../../algorithms/searching/kmpSearch'
import type { KmpFrame, KmpInput } from '../../algorithms/searching/kmpSearch'
import { ScrollPanel } from './ScrollPanel'

const W = 44
const CELL = 38
const LANE = 22
const LABEL = 58

const visible = (character: string) => character === ' ' ? '␣' : character

/** Give overlapping matches separate rows, so each range stays readable. */
function matchLanes(matches: number[], length: number) {
  const ends: number[] = []
  return matches.map((start) => {
    const free = ends.findIndex((end) => end <= start)
    const lane = free === -1 ? ends.length : free
    ends[lane] = start + length
    return lane
  })
}

export function KmpStage({ frame, input, frames }: { frame: KmpFrame; input: KmpInput; frames: KmpFrame[] }) {
  const text = toCharacters(input.text)
  const pattern = toCharacters(input.pattern)
  return (
    <div className="space-y-5">
      <LpsPanel frame={frame} pattern={pattern} />
      <TextPanel frame={frame} text={text} pattern={pattern} finalMatches={frames[frames.length - 1].matches} />
    </div>
  )
}

function Marker({ label, lane, x, height, up = false, top }: {
  label: string; lane: number; x: number; height: number; up?: boolean; top: number
}) {
  return (
    <div className="search-marker" data-lane={lane} data-up={up} style={{ width: W, height, top, transform: `translateX(${x}px)` }}>
      <span>{label}</span>
    </div>
  )
}

function LpsPanel({ frame, pattern }: { frame: KmpFrame; pattern: string[] }) {
  const building = frame.phase === 'lps'
  const { i, j, comparing, equal, fallback } = frame
  const x = (index: number) => LABEL + index * W
  const cells = LANE * 2 + 12
  const bars = cells + CELL + 6
  const table = bars + 30
  const height = table + CELL + 24
  const source = fallback ? fallback.from - 1 : null

  return (
    <section aria-labelledby="kmp-lps">
      <div className="mb-1 flex h-7 items-center gap-3">
        <h2 id="kmp-lps" className="text-sm font-semibold">1. Prefix table (lps)</h2>
        {building && <span className="search-phase">active</span>}
      </div>
      <p className="mb-1 h-5 font-mono text-xs/5 text-accent-soft">
        {fallback && `fallback: lps[${fallback.from - 1}] = ${fallback.to}`}
      </p>
      <ScrollPanel label="Pattern and prefix table" focusX={x(source ?? (building ? i : j)) + W / 2} contentHeight={height}>
        <div className="relative" style={{ width: x(pattern.length + 1), height }}>
          <span className="search-row-label" style={{ top: cells + 10 }}>pattern</span>
          <span className="search-row-label" style={{ top: table + 10 }}>lps</span>
          {pattern.map((character, index) => {
            const compared = building && comparing && (index === i || index === j)
            const final = index < frame.lpsReady
            return (
              <div key={index}>
                <div
                  className="search-cell absolute"
                  data-state={compared ? equal ? 'equal' : 'differ' : 'idle'}
                  style={{ left: x(index) + 2, top: cells, width: W - 4, height: CELL }}
                >
                  {visible(character)}
                  <span className="search-symbol">{compared ? equal ? '=' : '≠' : ''}</span>
                </div>
                <div
                  className="search-cell absolute"
                  data-state={index === source ? 'selected' : final ? 'checked' : 'outside'}
                  style={{ left: x(index) + 2, top: table, width: W - 4, height: CELL }}
                  aria-label={`lps ${index}: ${final ? frame.lps[index] : 'not built yet'}`}
                >
                  {final ? frame.lps[index] : ''}
                </div>
                <div className="search-index absolute" style={{ left: x(index), top: table + CELL, width: W }}>{index}</div>
              </div>
            )
          })}
          {building && (
            <>
              <Marker label="length" lane={0} x={x(j)} top={0} height={cells - 2} />
              <Marker label="i" lane={1} x={x(i)} top={LANE} height={cells - LANE - 2} />
              {j > 0 && (
                <>
                  <div className="search-span" data-kind="prefix" style={{ left: x(0) + 3, width: j * W - 6, top: bars }} />
                  <div className="search-span" data-kind="suffix" style={{ left: x(i - j) + 3, width: j * W - 6, top: bars + 9 }} />
                </>
              )}
            </>
          )}
        </div>
      </ScrollPanel>
      <p className="mt-1 min-h-8 text-xs text-text-muted">
        {building && j > 0
          ? <><span className="text-[#93c5fd]">━ prefix</span> and <span className="text-accent-soft">╍ suffix</span> of length {j} match.</>
          : building ? 'No prefix is matched yet.' : 'The table is ready. The search reads it after a mismatch or a full match.'}
      </p>
    </section>
  )
}

function TextPanel({ frame, text, pattern, finalMatches }: {
  frame: KmpFrame; text: string[]; pattern: string[]; finalMatches: number[]
}) {
  const searching = frame.phase === 'search'
  const { i, j, comparing, equal, matches } = frame
  const m = pattern.length
  const lanes = matchLanes(finalMatches, m)
  const x = (index: number) => LABEL + index * W
  const textTop = LANE + 12
  const barsTop = textTop + CELL + 22
  const patternTop = barsTop + Math.max(0, ...lanes.map((lane) => lane + 1)) * 8 + 8
  const height = patternTop + CELL + LANE + 14
  const offset = i - j

  return (
    <section aria-labelledby="kmp-text">
      <div className="mb-1 flex h-7 items-center gap-3">
        <h2 id="kmp-text" className="text-sm font-semibold">2. Text search</h2>
        {searching && <span className="search-phase">active</span>}
      </div>
      <p className="mb-1 h-6 overflow-x-auto whitespace-nowrap font-mono text-xs/5 text-text-muted">
        matches so far: [{matches.join(', ')}]
      </p>
      <ScrollPanel label="Text and aligned pattern" focusX={searching ? x(Math.min(i, text.length)) + W / 2 : 0} contentHeight={height}>
        <div className="relative" style={{ width: x(text.length + m + 1), height }}>
          <span className="search-row-label" style={{ top: textTop + 10 }}>text</span>
          <span className="search-row-label" style={{ top: patternTop + 10 }}>pattern</span>
          {text.length === 0 && <span className="absolute text-sm text-text-muted" style={{ left: x(0), top: textTop + 8 }}>∅ empty text</span>}
          {text.map((character, index) => {
            const compared = searching && comparing && index === i
            const matched = matches.some((start) => index >= start && index < start + m)
            return (
              <div key={index}>
                <div
                  className="search-cell absolute"
                  data-state={compared ? equal ? 'equal' : 'differ' : matched ? 'match' : 'idle'}
                  style={{ left: x(index) + 2, top: textTop, width: W - 4, height: CELL }}
                >{visible(character)}</div>
                <div className="search-index absolute" style={{ left: x(index), top: textTop + CELL, width: W }}>{index}</div>
              </div>
            )
          })}
          {matches.map((start, index) => (
            <div
              key={start}
              role="img"
              aria-label={`Match at offset ${start}`}
              className="search-span"
              data-kind="match"
              style={{ left: x(start) + 3, width: m * W - 6, top: barsTop + lanes[index] * 8 }}
            />
          ))}
          {searching && (
            <>
              <Marker label="i" lane={1} x={x(i)} top={0} height={textTop - 2} />
              <div className="search-pattern" style={{ top: patternTop, width: m * W, transform: `translateX(${x(offset)}px)` }}>
                {pattern.map((character, index) => {
                  const compared = comparing && index === j
                  return (
                    <div
                      key={index}
                      className="search-cell absolute"
                      data-state={compared ? equal ? 'equal' : 'differ' : index < j ? 'checked' : 'idle'}
                      style={{ left: index * W + 2, width: W - 4, height: CELL }}
                    >
                      {visible(character)}
                      <span className="search-symbol">{compared ? equal ? '=' : '≠' : index < j ? '•' : ''}</span>
                    </div>
                  )
                })}
              </div>
              <Marker label="j" lane={0} up x={x(i)} top={patternTop + CELL + 2} height={LANE + 10} />
            </>
          )}
        </div>
      </ScrollPanel>
      <p className="mt-1 min-h-8 text-xs text-text-muted">
        {searching ? `Pattern aligned at offset ${offset}, with ${j} ${j === 1 ? 'character' : 'characters'} matched.` : 'The search starts once the table is complete.'}
      </p>
    </section>
  )
}

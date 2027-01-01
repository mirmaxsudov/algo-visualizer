import type { ArrayFrame, ArraySearchInput, ValueScale } from '../../algorithms/searching/arrayTrace'
import { ScrollPanel } from './ScrollPanel'

const LANE = 24
const CELL = 48
const INDEX_ROW = 20
const TRAIL_ROW = 22
const BRACKET_ROW = 34

/** Wide enough for the longest value, so cells never change size during playback. */
function cellWidth(values: number[]) {
  return Math.max(48, ...values.map((value) => String(value).length * 9 + 18))
}

function cellState(index: number, frame: ArrayFrame) {
  if (index === frame.match) return { state: 'match', symbol: '✓', label: 'match' }
  if (index === frame.active) return { state: 'active', symbol: '●', label: 'being checked' }
  const probed = frame.probes.some((probe) => probe.index === index)
  const { candidates } = frame
  if (candidates && (index < candidates.low || index > candidates.high)) {
    return { state: 'eliminated', symbol: probed ? '•' : '', label: probed ? 'checked and ruled out' : 'ruled out' }
  }
  return probed ? { state: 'checked', symbol: '•', label: 'checked' } : { state: 'idle', symbol: '', label: 'not checked' }
}

/** The index worth scrolling to when the array is wider than its panel. */
function focusIndex({ active, match, markers, bracket }: ArrayFrame) {
  return active ?? match
    ?? markers.find(({ label }) => label === 'mid' || label === 'guess')?.index
    ?? (bracket ? (bracket.low + bracket.high) / 2 : markers[0]?.index ?? 0)
}

/** Shared drawing for every array search: cells, markers, ranges, and blocks. */
export function ArrayStage({ frame, input, frames }: {
  frame: ArrayFrame
  input: ArraySearchInput
  frames: ArrayFrame[]
}) {
  const { values, target } = input
  const width = cellWidth(values)
  // Space is reserved for anything the trace will ever show, so nothing shifts.
  const lanes = Math.max(1, ...frames.flatMap(({ markers }) => markers.map(({ lane }) => lane + 1)))
  const hasTrail = frames.some(({ trail }) => trail.length > 0)
  const hasBracket = frames.some(({ bracket }) => bracket !== null)
  const hasScale = frames.some(({ scale }) => scale !== null)
  const hasPhase = frames.some(({ phase }) => phase !== null)
  const cellsTop = lanes * LANE + 14
  const trailTop = cellsTop + CELL + INDEX_ROW
  const bracketTop = trailTop + (hasTrail ? TRAIL_ROW : 0)
  const height = bracketTop + (hasBracket ? BRACKET_ROW : 0) + 6
  // One spare slot at each end holds markers that have moved out of bounds.
  const x = (index: number) => (index + 1) * width
  const outside = frame.markers.filter(({ index }) => index < 0 || index >= values.length)
  const { comparison, bracket } = frame

  return (
    <div>
      {hasPhase && (
        <p className="mb-2 h-6">{frame.phase && <span className="search-phase">{frame.phase}</span>}</p>
      )}
      <div className="search-line mb-2 flex items-center gap-3 text-sm">
        <span className="search-target">target {target}</span>
        {comparison ? (
          <span className="font-mono">
            values[{comparison.index}] = {comparison.value}{' '}
            <strong className={comparison.value === target ? 'text-sorted' : 'text-compare'}>
              {comparison.value === target ? '=' : comparison.value < target ? '<' : '>'}
            </strong>{' '}
            {target}
          </span>
        ) : <span className="text-text-muted">no comparison in this step</span>}
      </div>

      <ScrollPanel label="Array cells" focusX={x(focusIndex(frame)) + width / 2} contentHeight={height} className="px-1">
        <div className="relative mx-auto" style={{ width: (values.length + 2) * width, height }}>
          {frame.blocks.map(({ low, high }, block) => (
            <div
              key={low}
              aria-hidden="true"
              className="search-block"
              data-selected={block === frame.selectedBlock}
              style={{ left: x(low) + 1, width: (high - low + 1) * width - 2, top: cellsTop - 5, height: CELL + 10 }}
            />
          ))}

          <ol aria-label="Values">
            {values.map((value, index) => {
              const { state, symbol, label } = cellState(index, frame)
              return (
                <li
                  key={index}
                  aria-label={`Index ${index}, value ${value}, ${label}`}
                  className="absolute"
                  style={{ left: x(index), top: cellsTop, width }}
                >
                  <div className="search-cell mx-[3px]" data-state={state} style={{ height: CELL }}>
                    {value}
                    <span className="search-symbol">{symbol}</span>
                  </div>
                  <div className="search-index">{index}</div>
                </li>
              )
            })}
          </ol>

          {outside.length > 0 && [...new Set(outside.map(({ index }) => index < 0 ? -1 : values.length))].map((index) => (
            <div key={index} className="absolute" style={{ left: x(index), top: cellsTop, width }}>
              <div className="search-cell mx-[3px]" data-state="outside" style={{ height: CELL }}>{index < 0 ? 'start' : 'end'}</div>
            </div>
          ))}

          {frame.markers.map(({ label, index, lane }) => (
            <div
              key={lane}
              className="search-marker"
              data-lane={lane}
              style={{ width, height: cellsTop - lane * LANE - 2, top: lane * LANE, transform: `translateX(${x(index)}px)` }}
            >
              <span>{label}</span>
            </div>
          ))}

          {frame.trail.map(({ index, label }) => (
            <div key={index} className="search-trail" style={{ left: x(index), top: trailTop, width }}>{label}</div>
          ))}

          {bracket && (
            <div
              className="search-bracket"
              data-kind={frame.selectedBlock === null ? 'range' : 'block'}
              style={{ left: x(bracket.low) + 3, width: (bracket.high - bracket.low + 1) * width - 6, top: bracketTop }}
            >
              <span>{bracket.label}</span>
            </div>
          )}
          {hasBracket && !bracket && frame.candidates && frame.candidates.low > frame.candidates.high && (
            <p className="search-empty-range" style={{ top: bracketTop + 8 }}>
              no candidates left
            </p>
          )}
        </div>
      </ScrollPanel>

      {hasScale && <Scale scale={frame.scale} target={target} />}

      <div className="mt-3 flex items-center gap-3 text-xs">
        <span className="shrink-0 text-text-muted">Probes in order</span>
        <ScrollPanel label="Probes in order" focusX={frame.probes.length * 88} contentHeight={32} className="min-w-0 flex-1">
          <ol className="flex h-8 w-max items-center gap-1.5">
            {frame.probes.length === 0 && <li className="text-text-muted">none yet</li>}
            {frame.probes.map(({ index, value }, order) => (
              <li key={order} className="whitespace-nowrap rounded border border-border bg-surface-2 px-2 py-1 font-mono">
                <span className="text-text-muted">[{index}]</span> {value}
              </li>
            ))}
          </ol>
        </ScrollPanel>
      </div>
    </div>
  )
}

/** Where the target falls between the values at both bounds. */
function Scale({ scale, target }: { scale: ValueScale | null; target: number }) {
  const ready = scale !== null && scale.left !== null && scale.right !== null
  const { left, right } = scale ?? { left: null, right: null }
  const fraction = left === null || right === null || left === right ? null : (target - left) / (right - left)
  const clamped = fraction === null ? null : Math.min(1, Math.max(0, fraction))
  const outside = fraction !== null && clamped !== fraction
  const guessAt = scale && scale.guess !== null && scale.high > scale.low
    ? (scale.guess - scale.low) / (scale.high - scale.low)
    : null
  // Shifting by the same percentage keeps labels inside the scale at both ends.
  const place = (at: number) => ({ left: `${at * 100}%`, transform: `translateX(-${at * 100}%)` })

  return (
    <div className="mt-3 rounded-lg border border-border bg-bg px-4 py-3" role="group" aria-label="Value scale">
      <div className="search-scale">
        {clamped !== null && (
          <>
            <span className="search-scale-label top-0 text-[#93c5fd]" style={place(clamped)}>
              ◆ target {target}{outside ? ' (outside)' : ''}
            </span>
            <span className="search-scale-tick" style={{ left: `${clamped * 100}%` }} />
          </>
        )}
        {guessAt !== null && scale && (
          <>
            <span className="search-scale-label bottom-0 text-compare" style={place(guessAt)}>▲ index {scale.guess}</span>
            <span className="search-scale-tick" data-kind="guess" style={{ left: `${guessAt * 100}%` }} />
          </>
        )}
      </div>
      <div className="flex justify-between gap-4 font-mono text-xs text-text-muted">
        <span>{scale ? `low [${scale.low}] = ${left ?? '?'}` : 'no range'}</span>
        <span>{scale ? `high [${scale.high}] = ${right ?? '?'}` : 'no range'}</span>
      </div>
      <p className="search-line mt-2 border-t border-border pt-2 font-mono text-xs">
        {scale?.formula ?? (
          <span className="text-text-muted">
            {!scale ? 'There are no bounds left to compare.'
              : !ready ? 'Read both bounds before estimating.'
                : left === right ? 'Both bounds are equal, so there is nothing to divide.'
                  : outside ? 'The target is outside these bounds.' : 'The target is inside these bounds.'}
          </span>
        )}
      </p>
    </div>
  )
}

import type { TopologicalFrame } from '../../algorithms/graph/topologicalSort'
import { ScrollPanel } from '../searching/ScrollPanel'

interface QueueLanesProps {
  /** Every vertex id, in vertex order. */
  ids: string[]
  frame: TopologicalFrame
}

/**
 * Three lanes that always hold every vertex exactly once. A vertex moves from
 * waiting, to the queue, to the order, so each move is visible as motion and
 * can still be read from a paused frame.
 */
export function QueueLanes({ ids, frame }: QueueLanesProps) {
  const { queue, order, result } = frame
  const waiting = ids.filter((id) => !queue.includes(id) && !order.includes(id))
  const blocked = result !== null && !result.complete
  const lanes = [
    { kind: blocked ? 'blocked' : 'waiting', title: blocked ? 'Blocked' : 'Waiting', hint: blocked ? 'never ready' : 'not ready', members: waiting },
    { kind: 'queued', title: 'Queue', hint: 'front first', members: queue },
    { kind: 'ordered', title: 'Order', hint: 'result', members: order },
  ]
  const justQueued = frame.phase === 'enqueue' ? queue[queue.length - 1] : null

  return (
    <ScrollPanel label="Queue and result order" focusX={0} className="self-start">
      <div className="topo-lanes">
        {lanes.map(({ title, hint, kind, members }) => (
          <div key={title === 'Blocked' ? 'Waiting' : title} className="topo-lane" data-lane={kind}>
            <h2>{title} <span>{hint}</span></h2>
            <p>
              {members.length === 0
                ? <span className="topo-empty">empty</span>
                : <span className="sr-only">{members.join(', ')}</span>}
            </p>
          </div>
        ))}
        {ids.map((id) => {
          const lane = lanes.findIndex(({ members }) => members.includes(id))
          const { kind, members } = lanes[lane]
          return (
            <span
              key={id}
              aria-hidden="true"
              className="topo-token"
              data-token={id}
              data-lane={kind}
              data-moved={id === justQueued || (frame.phase === 'dequeue' && id === frame.current)}
              style={{ '--lane': lane, '--slot': members.indexOf(id) } as React.CSSProperties}
            >{id}</span>
          )
        })}
      </div>
    </ScrollPanel>
  )
}

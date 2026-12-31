import { greenPhase } from '../../algorithms/city/timing'
import type { CityNetwork, CityRoad, CityRoute, Intersection } from '../../algorithms/city/types'
import type { cityFrame } from '../../algorithms/city/routing'
import type { carPosition } from '../../algorithms/city/driving'
import { shortClock } from './cityFormat'
import './cityMap.css'

const blocks = [
  [99, 122, 162, 110], [304, 122, 187, 110], [534, 122, 181, 110],
  [99, 286, 162, 113], [304, 286, 187, 113],
]

const roofs = [
  [113, 139, 59, 60], [183, 138, 61, 35], [189, 184, 52, 27], [120, 204, 54, 15],
  [318, 140, 63, 38], [393, 139, 80, 55], [320, 188, 64, 31], [400, 204, 61, 17],
  [549, 137, 71, 58], [633, 139, 62, 30], [638, 181, 54, 37], [552, 203, 57, 16],
  [113, 305, 61, 31], [115, 347, 61, 35], [187, 306, 55, 72],
  [319, 305, 73, 72], [408, 304, 57, 32], [406, 350, 69, 31],
]

function Buildings() {
  return (
    <g aria-hidden="true">
      <rect x="0" y="0" width="810" height="505" fill="#101620" />
      <path d="M0 472 Q166 456 315 478 T600 474 T810 460 V505 H0Z" fill="#132e3c" />
      <path d="M0 479 Q170 463 315 485 T600 481 T810 468" fill="none" stroke="#254353" strokeWidth="1.5" />
      {blocks.map(([x, y, width, height]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={width} height={height} rx="7" fill="#222932" stroke="#333e49" />
      ))}
      {roofs.map(([x, y, width, height], i) => (
        <g key={`${x}-${y}`}>
          <rect x={x + 3} y={y + 4} width={width} height={height} rx="3" fill="#161b23" />
          <rect x={x} y={y} width={width} height={height} rx="3" fill={['#3d4650', '#46484f', '#37444d'][i % 3]} stroke="#57616a" />
          <path d={`M${x + 5} ${y + 5} H${x + width - 5} M${x + 5} ${y + 5} V${y + height - 5}`} stroke="#707881" opacity=".37" fill="none" />
        </g>
      ))}
      <rect x="534" y="286" width="181" height="113" rx="7" fill="#203c36" stroke="#375950" />
      <path d="M542 372 C581 300 648 382 706 308 M605 287 C603 324 631 370 656 396" fill="none" stroke="#688376" strokeWidth="2" opacity=".6" />
      {[[555, 312], [565, 344], [583, 373], [602, 350], [626, 307], [648, 379], [667, 321], [687, 361], [693, 381]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="7" fill="#305448" stroke="#43695b" />
      ))}
      <ellipse cx="656" cy="344" rx="24" ry="13" fill="#24515b" stroke="#426874" />
      <text x="624" y="391" className="city-district">Riverside Park</text>
      <text x="394" y="492" className="city-district">Riverfront</text>
    </g>
  )
}

function segment(road: CityRoad, nodes: ReadonlyMap<string, Intersection>, offset: number) {
  const from = nodes.get(road.from)!
  const to = nodes.get(road.to)!
  const dx = (to.x - from.x) / road.distance
  const dy = (to.y - from.y) / road.distance
  return {
    x1: from.x + dx * 15 - dy * offset, y1: from.y + dy * 15 + dx * offset,
    x2: to.x - dx * 15 - dy * offset, y2: to.y - dy * 15 + dx * offset,
    cx: (from.x + to.x) / 2 - dy * offset, cy: (from.y + to.y) / 2 + dx * offset,
    angle: Math.atan2(dy, dx) * 180 / Math.PI,
  }
}

interface CityMapProps {
  network: CityNetwork
  start: string
  goal: string
  clock: number
  frame?: ReturnType<typeof cityFrame>
  route: CityRoute | null
  car?: ReturnType<typeof carPosition>
  activeRoad?: string
  selectedRoad: string
  onRoad: (id: string) => void
}

export function CityMap({ network, start, goal, clock, frame, route, car, activeRoad, selectedRoad, onRoad }: CityMapProps) {
  const nodes = new Map(network.nodes.map((node) => [node.id, node]))
  const roadIds = new Set(network.roads.map(({ id }) => id))
  const corridors = network.roads.filter(({ from, to }) => from < to || !roadIds.has(`${to}-${from}`))
  const routeIds = new Set(route?.legs.map(({ road }) => road.id))
  return (
    <div className="city-map-scroll" role="region" aria-label="Scrollable city map" tabIndex={0}>
      <svg className="city-map" viewBox="0 0 810 505" role="img" aria-label="City street map with directed lanes, signals, route, and vehicle">
        <Buildings />
        {corridors.map((road) => {
          const from = nodes.get(road.from)!
          const to = nodes.get(road.to)!
          const coordinates = { x1: from.x, y1: from.y, x2: to.x, y2: to.y }
          return (
            <g key={road.id}>
              <line {...coordinates} className="city-curb" />
              <line {...coordinates} className="city-asphalt" />
              {roadIds.has(`${road.to}-${road.from}`) && <line {...coordinates} className="city-centerline" />}
            </g>
          )
        })}
        {network.roads.map((road) => {
          const twoWay = roadIds.has(`${road.to}-${road.from}`)
          const { x1, x2, y1, y2, cx, cy, angle } = segment(road, nodes, twoWay ? 6 : 0)
          const coordinates = { x1, y1, x2, y2 }
          return (
            <g key={road.id} data-city-road={road.id} data-closed={road.closed} data-route={routeIds.has(road.id)}>
              <line {...coordinates} className={`city-lane${road.closed ? ' city-lane-closed' : ''}${routeIds.has(road.id) ? ' city-lane-route' : ''}${frame?.road === road.id || activeRoad === road.id ? ' city-lane-current' : ''}${selectedRoad === road.id ? ' city-lane-selected' : ''}`} />
              <g transform={`translate(${cx} ${cy}) rotate(${angle})`}>
                {road.closed
                  ? <path d="M-3 -3 L3 3 M3 -3 L-3 3" className="city-closure" />
                  : <path d="M-6 0 H4 M0 -4 L4 0 L0 4" className="city-arrow" />}
              </g>
              <line {...coordinates} className="city-road-hit" onClick={() => onRoad(road.id)} />
            </g>
          )
        })}
        {network.nodes.map((node) => {
          const mark = node.id === start && node.id === goal ? 'S/G' : node.id === start ? 'S' : node.id === goal ? 'G' : null
          const state = frame?.current === node.id ? 'current' : frame?.frontier.has(node.id) ? 'frontier' : frame?.visited.has(node.id) ? 'visited' : 'idle'
          const phase = greenPhase(node.signal, clock)
          const arrival = frame?.labels.get(node.id)
          return (
            <g key={node.id} transform={`translate(${node.x} ${node.y})`} data-city-node={node.id} data-search={state}>
              <circle r="13" className={`city-node city-node-${state}`} />
              {mark && <><circle r="10" className={mark === 'G' ? 'city-goal' : 'city-start'} /><text className="city-marker" y="4">{mark}</text></>}
              {node.signal && (
                <g transform="translate(17 -24)" data-signal={node.id} data-phase={phase ?? 'off'}>
                  <rect x="-4" y="-3" width="22" height="15" rx="4" fill="#10151c" stroke="#697481" />
                  <circle cx="2" cy="4" r="3.2" className={`city-lamp ${phase === null ? 'off' : phase === 'east-west' ? 'green' : 'red'}`} />
                  <circle cx="12" cy="4" r="3.2" className={`city-lamp ${phase === null ? 'off' : phase === 'north-south' ? 'green' : 'red'}`} />
                </g>
              )}
              {arrival !== undefined && <text className="city-time" y="-19">{shortClock(arrival)}</text>}
              <text className="city-node-name" y="31">{node.name}</text>
            </g>
          )
        })}
        {car && (
          <g data-city-car="true" transform={`translate(${car.x} ${car.y}) rotate(${car.heading})`}>
            <rect x="-13" y="-7" width="26" height="14" rx="4" fill="#0b0d12" />
            <rect x="-11" y="-5" width="22" height="10" rx="3" fill="#f9d064" stroke="#132035" />
            <path d="M2 -4 L6 -3 V3 L2 4Z M-7 -3 H-5 V3 H-7Z" fill="#5a553c" />
            <path d="M10 -3 v2 m0 2 v2" stroke="#fff2c8" strokeWidth="1.6" />
          </g>
        )}
      </svg>
    </div>
  )
}

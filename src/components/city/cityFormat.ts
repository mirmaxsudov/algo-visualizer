export const duration = (seconds: number) => `${seconds.toFixed(1)} s`
export const meters = (distance: number) => `${Math.round(distance)} m`

export function clockText(seconds: number) {
  const time = Math.floor(seconds) % 86400
  const hours = Math.floor(time / 3600)
  const minutes = Math.floor(time / 60) % 60
  const secs = time % 60
  return [hours, minutes, secs].map((part) => String(part).padStart(2, '0')).join(':')
}

export function shortClock(seconds: number) {
  return clockText(seconds).slice(3)
}

export function readClock(value: string) {
  const [hours, minutes, seconds = 0] = value.split(':').map(Number)
  return hours * 3600 + minutes * 60 + seconds
}

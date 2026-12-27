import {useCallback, useEffect, useMemo, useRef} from 'react'
import type {QuickSortStep} from './types'

interface QuickSortCanvasProps {
  step: QuickSortStep
  /** Largest value in the dataset, used to scale bar heights. */
  maxValue: number
}

/** CSS custom properties we sample from the theme (src/index.css). */
const COLOR_VARS = [
  'bar',
  'compare',
  'swap',
  'sorted',
  'pivot',
  'accent-soft',
  'text',
  'text-muted',
  'border',
] as const

type ThemeColor = (typeof COLOR_VARS)[number]
type Palette = Record<ThemeColor | 'smaller' | 'larger', string>

/** Crossover / tween duration in ms. */
const ANIM_MS = 240
/** Reserved space above bars (pivot marker) and below (pointers + bracket). */
const TOP_PAD = 26
const BOTTOM_PAD = 46

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.trim().replace('#', '')
  const full =
    h.length === 3
      ? h
        .split('')
        .map((c) => c + c)
        .join('')
      : h
  const int = parseInt(full, 16)
  return [(int >> 16) & 255, (int >> 8) & 255, int & 255]
}

/** Interpolate two hex colors, returning an rgba() string. */
function mixColor(from: string, to: string, t: number, alpha: number): string {
  const [r1, g1, b1] = hexToRgb(from)
  const [r2, g2, b2] = hexToRgb(to)
  const r = Math.round(lerp(r1, r2, t))
  const g = Math.round(lerp(g1, g2, t))
  const b = Math.round(lerp(b1, b2, t))
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/** The resting fill color (hex) for a bar at `index` in a given step. */
function barHex(palette: Palette, step: QuickSortStep, index: number): string {
  if (step.sorted.includes(index)) return palette.sorted
  if (index === step.pivotIndex) return palette.pivot
  if (index === step.j) return palette.compare
  switch (step.regions[index]) {
    case 'smaller':
      return palette.smaller
    case 'larger':
      return palette.larger
    default:
      return palette.bar
  }
}

/** Opacity for a bar: dim anything outside the active sub-array window. */
function barAlpha(step: QuickSortStep, index: number): number {
  if (!step.range) return 1
  return index >= step.range.lo && index <= step.range.hi ? 1 : 0.22
}

/** Draw a bar with a rounded top, matching the DOM chart's `rounded-t-sm`. */
function roundedBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  if (h <= 0) return
  const r = Math.min(3, w / 2, h)
  ctx.beginPath()
  ctx.moveTo(x, y + h)
  ctx.lineTo(x, y + r)
  ctx.arcTo(x, y, x + r, y, r)
  ctx.lineTo(x + w - r, y)
  ctx.arcTo(x + w, y, x + w, y + r, r)
  ctx.lineTo(x + w, y + h)
  ctx.closePath()
  ctx.fill()
}

interface Geom {
  slotCenter: (i: number) => number
  slotW: number
  chartTop: number
  chartBottom: number
}

/** Pivot marker, i/j pointer labels, and the active-range bracket. */
function drawOverlays(
  ctx: CanvasRenderingContext2D,
  step: QuickSortStep,
  palette: Palette,
  g: Geom,
) {
  const {slotCenter, chartTop, chartBottom} = g
  ctx.textAlign = 'center'

  // Pivot: downward caret above its bar.
  if (step.pivotIndex != null) {
    const cx = slotCenter(step.pivotIndex)
    const y = chartTop - 14
    ctx.fillStyle = palette.pivot
    ctx.beginPath()
    ctx.moveTo(cx - 5, y)
    ctx.lineTo(cx + 5, y)
    ctx.lineTo(cx, y + 7)
    ctx.closePath()
    ctx.fill()
    ctx.font = '600 10px ui-monospace, monospace'
    ctx.fillText('pivot', cx, y - 3)
  }

  // i / j pointer labels under the bars.
  ctx.font = '700 11px ui-monospace, monospace'
  const labelY = chartBottom + 14
  if (step.i != null && step.j === step.i) {
    ctx.fillStyle = palette['accent-soft']
    ctx.fillText('i,j', slotCenter(step.i), labelY)
  } else {
    if (step.i != null) {
      ctx.fillStyle = palette['accent-soft']
      ctx.fillText('i', slotCenter(step.i), labelY)
    }
    if (step.j != null) {
      ctx.fillStyle = palette.compare
      ctx.fillText('j', slotCenter(step.j), labelY)
    }
  }

  // Active sub-array bracket.
  if (step.range) {
    const {lo, hi} = step.range
    const left = slotCenter(lo) - g.slotW / 2 + 2
    const right = slotCenter(hi) + g.slotW / 2 - 2
    const y = chartBottom + 26
    ctx.strokeStyle = palette.border
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(left, y)
    ctx.lineTo(left, y + 5)
    ctx.lineTo(right, y + 5)
    ctx.lineTo(right, y)
    ctx.stroke()
    ctx.fillStyle = palette['text-muted']
    ctx.font = '600 10px ui-monospace, monospace'
    ctx.fillText(`[${lo}..${hi}]`, (left + right) / 2, y + 16)
  }
}

/**
 * Canvas-based Quick Sort stage. Renders the array as bars and tweens between
 * consecutive steps with requestAnimationFrame: heights and colors cross-fade,
 * and a swap animates as the two bars arcing past each other. Pivot, i/j
 * pointers, and the active `[lo..hi]` bracket are drawn as overlays.
 */
export function QuickSortCanvas({step, maxValue}: QuickSortCanvasProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sizeRef = useRef({w: 0, h: 0})
  // Step we animate *from* and *to*; `to` is always the current prop.
  const fromRef = useRef<QuickSortStep>(step)
  const toRef = useRef<QuickSortStep>(step)
  const rafRef = useRef<number | null>(null)
  const startRef = useRef(0)

  // Sample theme colors once (they're static design tokens).
  const palette = useMemo<Palette>(() => {
    const root = getComputedStyle(document.documentElement)
    const read = (name: string) =>
      root.getPropertyValue(`--color-${name}`).trim() || '#ffffff'
    const base = {} as Palette
    for (const v of COLOR_VARS) base[v] = read(v)
    // Region tints not in the theme — chosen to sit in the same palette.
    base.smaller = '#22d3ee' // cyan: "< pivot"
    base.larger = '#7c8aa5' // muted slate: "≥ pivot"
    return base
  }, [])

  /** Render a single frame at eased progress `t` (0..1). */
  const draw = useCallback(
    (t: number) => {
      const ctx = canvasRef.current?.getContext('2d')
      if (!ctx) return
      const {w, h} = sizeRef.current
      const from = fromRef.current
      const to = toRef.current
      const arr = to.array
      const n = arr.length

      ctx.clearRect(0, 0, w, h)
      if (w === 0 || h === 0 || n === 0 || maxValue <= 0) return

      const slotW = w / n
      const barW = Math.max(1, slotW * 0.72)
      const chartTop = TOP_PAD
      const chartBottom = h - BOTTOM_PAD
      const areaH = Math.max(0, chartBottom - chartTop)
      const showValues = slotW >= 16
      const slotCenter = (i: number) => i * slotW + slotW / 2
      const barTop = (value: number) => chartBottom - (value / maxValue) * areaH

      ctx.textAlign = 'center'
      ctx.font = '600 10px ui-monospace, monospace'

      const swap = t < 1 ? to.swap : undefined
      const [sx, sy] = swap ?? [-1, -1]

      // In-place bars, skipping the two mid-swap slots.
      for (let i = 0; i < n; i++) {
        if (i === sx || i === sy) continue
        const value = lerp(from.array[i] ?? arr[i], arr[i], t)
        const alpha = lerp(barAlpha(from, i), barAlpha(to, i), t)
        const top = barTop(value)
        ctx.fillStyle = mixColor(
          barHex(palette, from, i),
          barHex(palette, to, i),
          t,
          alpha,
        )
        roundedBar(ctx, slotCenter(i) - barW / 2, top, barW, chartBottom - top)
        if (showValues) {
          ctx.fillStyle = `rgba(${hexToRgb(palette.text).join(', ')}, ${alpha})`
          ctx.fillText(String(Math.round(value)), slotCenter(i), top - 4)
        }
      }

      // Swapping pair: arc past each other using their pre-swap values.
      if (swap) {
        const drawMoving = (
          fromSlot: number,
          toSlot: number,
          value: number,
        ) => {
          const cx = lerp(slotCenter(fromSlot), slotCenter(toSlot), t)
          const lift = Math.sin(t * Math.PI) * (areaH * 0.12)
          const barH = (value / maxValue) * areaH
          const top = chartBottom - barH - lift
          ctx.fillStyle = `rgba(${hexToRgb(palette.swap).join(', ')}, 1)`
          roundedBar(ctx, cx - barW / 2, top, barW, barH)
          if (showValues) {
            ctx.fillStyle = palette.text
            ctx.fillText(String(value), cx, top - 4)
          }
        }
        drawMoving(sx, sy, from.array[sx])
        drawMoving(sy, sx, from.array[sy])
      }

      drawOverlays(ctx, to, palette, {
        slotCenter,
        slotW,
        chartTop,
        chartBottom,
      })
    },
    [maxValue, palette],
  )

  /** Run the from -> to tween from scratch. */
  const animate = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    startRef.current = performance.now()
    const frame = (now: number) => {
      const t = easeOut(Math.min(1, (now - startRef.current) / ANIM_MS))
      draw(t)
      if (t < 1) rafRef.current = requestAnimationFrame(frame)
    }
    rafRef.current = requestAnimationFrame(frame)
  }, [draw])

  // Keep the canvas backing store sized to its container (HiDPI-aware).
  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const resize = () => {
      const dpr = window.devicePixelRatio || 1
      const w = wrap.clientWidth
      const h = wrap.clientHeight
      sizeRef.current = {w, h}
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      draw(1) // redraw current frame at full progress
    }

    const ro = new ResizeObserver(resize)
    ro.observe(wrap)
    resize()
    return () => ro.disconnect()
  }, [draw])

  // Animate into every new step.
  useEffect(() => {
    fromRef.current = toRef.current
    toRef.current = step
    animate()
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [step, animate])

  return (
    <div ref={wrapRef} className="h-full w-full">
      <canvas ref={canvasRef} className="block"/>
    </div>
  )
}

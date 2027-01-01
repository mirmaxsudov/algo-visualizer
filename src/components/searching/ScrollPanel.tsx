import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

interface ScrollPanelProps {
  label: string
  /** Content position to keep visible, in px. Only this panel is scrolled. */
  focusX: number
  focusY?: number
  /** Height of the content. Reserves room so a scrollbar never moves what is below. */
  contentHeight?: number
  className?: string
  children: ReactNode
}

const MARGIN = 64
const SCROLLBAR = 12

/** Returns the scroll offset that centers `focus`, or the current one if it is visible. */
function follow(focus: number, offset: number, size: number) {
  const visible = focus >= offset + MARGIN && focus <= offset + size - MARGIN
  return visible ? offset : Math.max(0, focus - size / 2)
}

/** A wide or tall visualization that scrolls on its own instead of with the page. */
export function ScrollPanel({ label, focusX, focusY = 0, contentHeight, className = '', children }: ScrollPanelProps) {
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = panel.current
    if (!element) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    element.scrollTo({
      left: follow(focusX, element.scrollLeft, element.clientWidth),
      top: follow(focusY, element.scrollTop, element.clientHeight),
      behavior: reduced ? 'auto' : 'smooth',
    })
  }, [focusX, focusY])

  return (
    <div
      ref={panel}
      role="region"
      aria-label={label}
      tabIndex={0}
      data-scroll-region
      className={`search-scroll ${className}`}
      style={contentHeight === undefined ? undefined : { height: contentHeight + SCROLLBAR }}
    >
      {children}
    </div>
  )
}

import {bubbleSort} from './bubbleSort'
import {heapSort} from './heapSort'
import {insertionSort} from './insertionSort'
import {mergeSort} from './mergeSort'
import {quickSort} from './quickSort'
import {selectionSort} from './selectionSort'
import type {SortAlgorithm} from './types'

/**
 * Registry of all sorting algorithms. Add a new algorithm here, and it shows up
 * automatically in the UI — no other wiring needed.
 */
export const sortingAlgorithms: SortAlgorithm[] = [
  bubbleSort,
  insertionSort,
  selectionSort,
  mergeSort,
  quickSort,
  heapSort,
]

export function getSortAlgorithm(slug: string): SortAlgorithm | undefined {
  return sortingAlgorithms.find((a) => a.meta.slug === slug)
}

/** Generate a fresh random array for sorting demos. */
export function randomArray(size = 24, min = 5, max = 100): number[] {
  return Array.from(
    {length: size},
    () => Math.floor(Math.random() * (max - min + 1)) + min,
  )
}

export type {SortAlgorithm, SortStep, BarState} from './types'

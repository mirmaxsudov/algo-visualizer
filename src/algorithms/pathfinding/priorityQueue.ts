interface Entry {
  cell: number
  cost: number
  priority: number
  order: number
}

function comesFirst(a: Entry, b: Entry) {
  return a.priority < b.priority || (a.priority === b.priority && a.order < b.order)
}

/** A binary min-heap with FIFO tie breaking. */
export class PriorityQueue {
  private readonly heap: Entry[] = []
  private order = 0

  get size() {
    return this.heap.length
  }

  push(cell: number, cost: number, priority: number) {
    const heap = this.heap
    const entry = { cell, cost, priority, order: this.order++ }
    let index = heap.length
    heap.push(entry)
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2)
      if (!comesFirst(entry, heap[parent])) break
      heap[index] = heap[parent]
      index = parent
    }
    heap[index] = entry
  }

  pop(): Entry {
    const heap = this.heap
    const first = heap[0]
    const last = heap.pop()!
    if (heap.length === 0) return first

    let index = 0
    while (2 * index + 1 < heap.length) {
      const left = 2 * index + 1
      const right = left + 1
      const child = right < heap.length && comesFirst(heap[right], heap[left]) ? right : left
      if (!comesFirst(heap[child], last)) break
      heap[index] = heap[child]
      index = child
    }
    heap[index] = last
    return first
  }
}

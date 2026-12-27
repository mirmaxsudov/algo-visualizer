/**
 * Generic, algorithm-agnostic metadata shared by every visualization.
 * Each algorithm family (sorting, pathfinding, …) defines its own concrete
 * "step" shape, but they all surface this metadata to the UI.
 */
export interface AlgorithmMeta {
  /** URL-safe id, e.g. "bubble-sort". */
  slug: string
  /** Display name, e.g. "Bubble Sort". */
  name: string
  /** Family this algorithm belongs to, e.g. "Sorting". */
  category: string
  /** Big-O, e.g. "O(n²)". */
  timeComplexity: string
  /** Big-O, e.g. "O(1)". */
  spaceComplexity: string
  /** One-paragraph plain-language summary. */
  description: string
}

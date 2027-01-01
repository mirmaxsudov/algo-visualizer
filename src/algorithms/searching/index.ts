import { binarySearch } from './binarySearch.ts'
import { bstLookup } from './bstLookup.ts'
import { exponentialSearch } from './exponentialSearch.ts'
import { hashLookup } from './hashLookup.ts'
import { interpolationSearch } from './interpolationSearch.ts'
import { jumpSearch } from './jumpSearch.ts'
import { kmpSearch } from './kmpSearch.ts'
import { linearSearch } from './linearSearch.ts'

export const arraySearchAlgorithms = [
  linearSearch, binarySearch, jumpSearch, exponentialSearch, interpolationSearch,
]

export const searchingGroups = [
  { name: 'Search an array', algorithms: arraySearchAlgorithms.map(({ meta }) => meta) },
  { name: 'Search other structures', algorithms: [bstLookup.meta, hashLookup.meta, kmpSearch.meta] },
]

export const searchingMetas = searchingGroups.flatMap(({ algorithms }) => algorithms)

import {manhattan} from './board.ts'
import {lowestCost} from './lowestCost.ts'

export const aStar = lowestCost((board, cell) => manhattan(board, cell, board.goal))

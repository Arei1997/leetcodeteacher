import type { Lesson } from '../types'
import { arrays } from './arrays'
import { bigO } from './big-o'
import { binarySearch } from './binary-search'
import { hashMaps } from './hash-maps'
import { linkedLists } from './linked-lists'
import { pythonWarmUp } from './python-warm-up'
import { slidingWindow } from './sliding-window'
import { stacks } from './stacks'
import { trees } from './trees'
import { twoPointers } from './two-pointers'

/** In learning order. */
export const lessons: Lesson[] = [
  pythonWarmUp,
  bigO,
  arrays,
  hashMaps,
  twoPointers,
  slidingWindow,
  stacks,
  binarySearch,
  linkedLists,
  trees,
]

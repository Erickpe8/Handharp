import { distance, type Point2 } from '../lib/geometry'
import type { PinchState } from '../vision/types'

export type HarpString = {
  start: Point2
  end: Point2
  length: number
}

export function createStringFromPinches(
  pinches: readonly PinchState[],
): HarpString | null {
  const active = pinches.filter((pinch) => pinch.active)
  if (active.length < 2) {
    return null
  }

  const first = active[0]
  const second = active[1]
  if (!first || !second) {
    return null
  }

  return {
    start: first.point,
    end: second.point,
    length: distance(first.point, second.point),
  }
}

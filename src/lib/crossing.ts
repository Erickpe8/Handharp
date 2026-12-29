import { distance, segmentIntersection, sideOfLine, type Point2 } from './geometry'

export type CrossingHit = {
  point: Point2
  alongString: number
  alongPath: number
  speed: number
}

const SIDE_EPSILON = 1e-6

export function detectSegmentCrossing(
  previous: Point2,
  current: Point2,
  start: Point2,
  end: Point2,
  dtSeconds: number,
  minSpeed: number,
): CrossingHit | null {
  const previousSide = sideOfLine(start, end, previous)
  const currentSide = sideOfLine(start, end, current)
  if (Math.abs(previousSide) < SIDE_EPSILON || Math.abs(currentSide) < SIDE_EPSILON) {
    return null
  }
  if (previousSide * currentSide > 0) {
    return null
  }

  const hit = segmentIntersection(previous, current, start, end)
  if (!hit) {
    return null
  }

  const elapsed = Math.max(dtSeconds, 1 / 120)
  const speed = distance(previous, current) / elapsed
  if (speed < minSpeed) {
    return null
  }

  return {
    point: hit.point,
    alongString: hit.alongB,
    alongPath: hit.alongA,
    speed,
  }
}

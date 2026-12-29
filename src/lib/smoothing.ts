import { lerp } from './geometry'

export type SmoothablePoint = {
  x: number
  y: number
  z: number
}

export function smoothValue(previous: number, next: number, alpha: number): number {
  return lerp(previous, next, alpha)
}

export function smoothPoint(
  previous: SmoothablePoint,
  next: SmoothablePoint,
  alpha: number,
): SmoothablePoint {
  return {
    x: smoothValue(previous.x, next.x, alpha),
    y: smoothValue(previous.y, next.y, alpha),
    z: smoothValue(previous.z, next.z, alpha),
  }
}

export function smoothPoints(
  previous: readonly SmoothablePoint[] | undefined,
  next: readonly SmoothablePoint[],
  alpha: number,
): SmoothablePoint[] {
  if (!previous || previous.length !== next.length) {
    return next.map((point) => ({ ...point }))
  }

  return next.map((point, index) => {
    const prior = previous[index]
    return prior ? smoothPoint(prior, point, alpha) : { ...point }
  })
}

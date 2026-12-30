export type Point2 = {
  x: number
  y: number
}

export function distance(a: Point2, b: Point2): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

export function distanceToSegment(point: Point2, start: Point2, end: Point2): number {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const lengthSq = dx * dx + dy * dy
  if (lengthSq < 1e-12) {
    return distance(point, start)
  }
  const t = clamp(
    ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSq,
    0,
    1,
  )
  return distance(point, { x: start.x + dx * t, y: start.y + dy * t })
}

export function midpoint(a: Point2, b: Point2): Point2 {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  }
}

export function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * t
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function mirrorX(x: number): number {
  return 1 - x
}

export function subtract(a: Point2, b: Point2): Point2 {
  return { x: a.x - b.x, y: a.y - b.y }
}

export function cross(a: Point2, b: Point2): number {
  return a.x * b.y - a.y * b.x
}

export function sideOfLine(start: Point2, end: Point2, point: Point2): number {
  return cross(subtract(end, start), subtract(point, start))
}

export function segmentIntersection(
  a0: Point2,
  a1: Point2,
  b0: Point2,
  b1: Point2,
): { point: Point2; alongA: number; alongB: number } | null {
  const r = subtract(a1, a0)
  const s = subtract(b1, b0)
  const denom = cross(r, s)
  if (Math.abs(denom) < 1e-10) {
    return null
  }

  const delta = subtract(b0, a0)
  const alongA = cross(delta, s) / denom
  const alongB = cross(delta, r) / denom
  if (alongA < 0 || alongA > 1 || alongB < 0 || alongB > 1) {
    return null
  }

  return {
    point: {
      x: a0.x + r.x * alongA,
      y: a0.y + r.y * alongA,
    },
    alongA,
    alongB,
  }
}

import { describe, expect, it } from 'vitest'
import { clamp, distance, lerp, midpoint, mirrorX } from './geometry'

describe('distance', () => {
  it('returns the euclidean distance between two points', () => {
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5)
  })
})

describe('midpoint', () => {
  it('returns the center of two points', () => {
    expect(midpoint({ x: 0, y: 2 }, { x: 4, y: 6 })).toEqual({ x: 2, y: 4 })
  })
})

describe('lerp', () => {
  it('interpolates between two values', () => {
    expect(lerp(0, 10, 0.25)).toBe(2.5)
  })
})

describe('clamp', () => {
  it('keeps a value inside the given range', () => {
    expect(clamp(12, 0, 10)).toBe(10)
    expect(clamp(-2, 0, 10)).toBe(0)
    expect(clamp(4, 0, 10)).toBe(4)
  })
})

describe('mirrorX', () => {
  it('flips a normalized x coordinate', () => {
    expect(mirrorX(0.2)).toBeCloseTo(0.8)
  })
})

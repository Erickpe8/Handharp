import { describe, expect, it } from 'vitest'
import { smoothPoints, smoothValue } from './smoothing'

describe('smoothValue', () => {
  it('moves toward the next sample by alpha', () => {
    expect(smoothValue(0, 10, 0.5)).toBe(5)
  })
})

describe('smoothPoints', () => {
  it('returns a copy of the next points when there is no history', () => {
    const next = [{ x: 1, y: 2, z: 3 }]
    expect(smoothPoints(undefined, next, 0.4)).toEqual(next)
  })

  it('smooths matching landmark lists', () => {
    const previous = [{ x: 0, y: 0, z: 0 }]
    const next = [{ x: 10, y: 10, z: 10 }]
    expect(smoothPoints(previous, next, 0.5)).toEqual([{ x: 5, y: 5, z: 5 }])
  })
})

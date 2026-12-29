import { describe, expect, it } from 'vitest'
import { detectSegmentCrossing } from './crossing'

const start = { x: 0, y: 0 }
const end = { x: 1, y: 0 }

describe('detectSegmentCrossing', () => {
  it('detects a finger crossing the middle of the string', () => {
    const hit = detectSegmentCrossing(
      { x: 0.5, y: -0.2 },
      { x: 0.5, y: 0.2 },
      start,
      end,
      1 / 30,
      0.1,
    )
    expect(hit?.point.x).toBeCloseTo(0.5)
    expect(hit?.point.y).toBeCloseTo(0)
  })

  it('counts a crossing that lands on a string endpoint', () => {
    const hit = detectSegmentCrossing(
      { x: 0, y: -0.2 },
      { x: 0, y: 0.2 },
      start,
      end,
      1 / 30,
      0.1,
    )
    expect(hit?.alongString).toBeCloseTo(0)
  })

  it('ignores a crossing beyond the string endpoints', () => {
    const hit = detectSegmentCrossing(
      { x: 1.3, y: -0.2 },
      { x: 1.3, y: 0.2 },
      start,
      end,
      1 / 30,
      0.1,
    )
    expect(hit).toBeNull()
  })

  it('ignores slow movement across the string', () => {
    const hit = detectSegmentCrossing(
      { x: 0.5, y: -0.01 },
      { x: 0.5, y: 0.01 },
      start,
      end,
      1 / 30,
      1,
    )
    expect(hit).toBeNull()
  })
})

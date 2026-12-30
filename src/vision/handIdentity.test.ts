import { describe, expect, it } from 'vitest'
import { HAND_LANDMARK } from './landmarks'
import { correctHandedness, HandHold, HandStabilizer } from './handIdentity'
import type { TrackedHand } from './types'

function hand(handedness: TrackedHand['handedness'], x: number): TrackedHand {
  const landmarks = Array.from({ length: 21 }, () => ({ x, y: 0.5, z: 0 }))
  landmarks[HAND_LANDMARK.WRIST] = { x, y: 0.7, z: 0 }
  return { handedness, landmarks }
}

describe('correctHandedness', () => {
  it('swaps MediaPipe labels when the camera frame is not mirrored', () => {
    expect(correctHandedness('Left', false)).toBe('Right')
    expect(correctHandedness('Right', false)).toBe('Left')
    expect(correctHandedness('Left', true)).toBe('Left')
  })
})

describe('HandStabilizer', () => {
  it('keeps left and right identity when MediaPipe labels swap after crossing', () => {
    const stabilizer = new HandStabilizer()
    stabilizer.apply([hand('Left', 0.3), hand('Right', 0.7)])
    const crossed = stabilizer.apply([hand('Right', 0.28), hand('Left', 0.72)])
    expect(crossed.find((item) => item.landmarks[0]?.x === 0.28)?.handedness).toBe(
      'Left',
    )
    expect(crossed.find((item) => item.landmarks[0]?.x === 0.72)?.handedness).toBe(
      'Right',
    )
  })
})

describe('HandHold', () => {
  it('keeps a missing hand for two frames', () => {
    const hold = new HandHold(2)
    const right = hand('Right', 0.6)
    hold.apply([right])
    expect(hold.apply([])).toHaveLength(1)
    expect(hold.apply([])).toHaveLength(1)
    expect(hold.apply([])).toHaveLength(0)
  })
})

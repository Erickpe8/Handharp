import { describe, expect, it } from 'vitest'
import { HAND_LANDMARK } from './landmarks'
import { nextPinchActive, PinchDetector, pinchPoint, pinchRatio } from './pinch'
import type { HandLandmark, TrackedHand } from './types'

function makeHand(pinchClosed: boolean): HandLandmark[] {
  const landmarks: HandLandmark[] = Array.from({ length: 21 }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0,
  }))
  landmarks[HAND_LANDMARK.WRIST] = { x: 0.5, y: 0.8, z: 0 }
  landmarks[HAND_LANDMARK.MIDDLE_FINGER_MCP] = { x: 0.5, y: 0.5, z: 0 }
  landmarks[HAND_LANDMARK.THUMB_TIP] = pinchClosed
    ? { x: 0.49, y: 0.35, z: 0 }
    : { x: 0.35, y: 0.35, z: 0 }
  landmarks[HAND_LANDMARK.INDEX_FINGER_TIP] = pinchClosed
    ? { x: 0.51, y: 0.35, z: 0 }
    : { x: 0.58, y: 0.35, z: 0 }
  landmarks[HAND_LANDMARK.MIDDLE_FINGER_TIP] = { x: 0.7, y: 0.35, z: 0 }
  return landmarks
}

describe('pinchRatio', () => {
  it('is smaller when thumb and index tips are close', () => {
    expect(pinchRatio(makeHand(true))).toBeLessThan(pinchRatio(makeHand(false)))
  })

  it('scales with hand size instead of using a raw pixel distance', () => {
    const small = makeHand(true)
    const large = makeHand(true).map((point) => ({
      x: 0.5 + (point.x - 0.5) * 2,
      y: 0.5 + (point.y - 0.5) * 2,
      z: point.z,
    }))
    expect(pinchRatio(small)).toBeCloseTo(pinchRatio(large))
  })
})

describe('pinchPoint', () => {
  it('returns the midpoint between thumb and index tips', () => {
    expect(pinchPoint(makeHand(true))).toEqual({ x: 0.5, y: 0.35 })
  })
})

describe('nextPinchActive', () => {
  it('uses a lower threshold to close than to release', () => {
    expect(nextPinchActive(false, 0.4)).toBe(false)
    expect(nextPinchActive(false, 0.3)).toBe(true)
    expect(nextPinchActive(true, 0.45)).toBe(true)
    expect(nextPinchActive(true, 0.6)).toBe(false)
  })
})

describe('PinchDetector', () => {
  it('smooths the ratio so a one-frame spike does not immediately release', () => {
    const detector = new PinchDetector()
    const closed: TrackedHand = { handedness: 'Right', landmarks: makeHand(true) }
    const open: TrackedHand = { handedness: 'Right', landmarks: makeHand(false) }

    detector.update([closed])
    detector.update([closed])
    const afterSpike = detector.update([open]).find((pinch) => pinch.finger === 'index')
    expect(afterSpike?.active).toBe(true)
  })
})

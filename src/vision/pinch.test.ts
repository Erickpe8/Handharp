import { describe, expect, it } from 'vitest'
import { HandHold } from './handIdentity'
import { HAND_LANDMARK } from './landmarks'
import {
  closestPinchFinger,
  nextPinchActive,
  PinchDetector,
  pinchPoint,
  pinchRatio,
} from './pinch'
import type { HandLandmark, TrackedHand } from './types'

function makeHand(
  pinchClosed: boolean,
  closer: 'index' | 'middle' = 'index',
): HandLandmark[] {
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
  landmarks[HAND_LANDMARK.INDEX_FINGER_TIP] =
    closer === 'index' && pinchClosed
      ? { x: 0.51, y: 0.35, z: 0 }
      : { x: 0.58, y: 0.35, z: 0 }
  landmarks[HAND_LANDMARK.MIDDLE_FINGER_TIP] =
    closer === 'middle' && pinchClosed
      ? { x: 0.5, y: 0.35, z: 0 }
      : { x: 0.7, y: 0.35, z: 0 }
  landmarks[HAND_LANDMARK.RING_FINGER_TIP] = { x: 0.78, y: 0.38, z: 0 }
  landmarks[HAND_LANDMARK.PINKY_TIP] = { x: 0.84, y: 0.42, z: 0 }
  return landmarks
}

function tracked(landmarks: HandLandmark[]): TrackedHand {
  return { handedness: 'Right', landmarks }
}

function activate(detector: PinchDetector, hand: TrackedHand): void {
  detector.update([hand])
  detector.update([hand])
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

  it('uses frame width and height so a non-square camera does not distort the ratio', () => {
    const landmarks = makeHand(true)
    landmarks[HAND_LANDMARK.THUMB_TIP] = { x: 0.42, y: 0.35, z: 0 }
    landmarks[HAND_LANDMARK.INDEX_FINGER_TIP] = { x: 0.58, y: 0.35, z: 0 }
    const square = pinchRatio(landmarks, HAND_LANDMARK.INDEX_FINGER_TIP, {
      width: 720,
      height: 720,
    })
    const wide = pinchRatio(landmarks, HAND_LANDMARK.INDEX_FINGER_TIP, {
      width: 1280,
      height: 720,
    })
    expect(wide).toBeGreaterThan(square)
    expect(square).toBeCloseTo(0.16 / 0.3)
  })
})

describe('pinchPoint', () => {
  it('returns the midpoint between thumb and index tips', () => {
    expect(pinchPoint(makeHand(true))).toEqual({ x: 0.5, y: 0.35 })
  })
})

describe('nextPinchActive', () => {
  it('uses a lower threshold to close than to release', () => {
    expect(nextPinchActive(false, 0.45)).toBe(false)
    expect(nextPinchActive(false, 0.3)).toBe(true)
    expect(nextPinchActive(true, 0.5)).toBe(true)
    expect(nextPinchActive(true, 0.7)).toBe(false)
  })
})

describe('closestPinchFinger', () => {
  it('chooses the finger nearest the thumb', () => {
    expect(closestPinchFinger(makeHand(true, 'middle'))?.finger).toBe('middle')
  })
})

describe('PinchDetector', () => {
  it('needs confirmation frames before activating a pinch', () => {
    const detector = new PinchDetector()
    const closed = tracked(makeHand(true))
    const first = detector.update([closed]).find((pinch) => pinch.finger === 'index')
    expect(first?.active).toBe(false)
    const second = detector.update([closed]).find((pinch) => pinch.finger === 'index')
    expect(second?.active).toBe(true)
  })

  it('keeps the pinch through one noisy open frame and releases after confirmation', () => {
    const detector = new PinchDetector()
    const closed = tracked(makeHand(true))
    const open = tracked(makeHand(false))
    activate(detector, closed)
    const afterSpike = detector.update([open]).find((pinch) => pinch.finger === 'index')
    expect(afterSpike?.active).toBe(true)
    const released = detector.update([open]).find((pinch) => pinch.finger === 'index')
    expect(released?.active).toBe(false)
  })

  it('activates only the closest finger on a hand', () => {
    const detector = new PinchDetector()
    const hand = tracked(makeHand(true, 'middle'))
    activate(detector, hand)
    const states = detector.update([hand])
    expect(states.find((pinch) => pinch.finger === 'middle')?.active).toBe(true)
    expect(states.find((pinch) => pinch.finger === 'index')?.active).toBe(false)
  })

  it('keeps a pinch when the hand is held through a brief tracking loss', () => {
    const detector = new PinchDetector()
    const hold = new HandHold(2)
    const closed = tracked(makeHand(true))
    detector.update(hold.apply([closed]))
    detector.update(hold.apply([closed]))
    const duringLoss = detector.update(hold.apply([]))
    expect(duringLoss.find((pinch) => pinch.finger === 'index')?.active).toBe(true)
  })
})

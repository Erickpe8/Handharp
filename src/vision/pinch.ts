import { distance, midpoint } from '../lib/geometry'
import { smoothValue } from '../lib/smoothing'
import { HAND_LANDMARK } from './landmarks'
import type { HandLandmark, PinchFinger, PinchState, TrackedHand } from './types'

export const PINCH_CLOSE_RATIO = 0.38
export const PINCH_OPEN_RATIO = 0.52
const PINCH_SMOOTHING = 0.45
const MIN_HAND_SCALE = 0.0001

export const PINCH_FINGERS: ReadonlyArray<{
  finger: PinchFinger
  tip: number
  stringId: 1 | 2 | 3 | 4
}> = [
  { finger: 'index', tip: HAND_LANDMARK.INDEX_FINGER_TIP, stringId: 1 },
  { finger: 'middle', tip: HAND_LANDMARK.MIDDLE_FINGER_TIP, stringId: 2 },
  { finger: 'ring', tip: HAND_LANDMARK.RING_FINGER_TIP, stringId: 3 },
  { finger: 'pinky', tip: HAND_LANDMARK.PINKY_TIP, stringId: 4 },
]

export function handScale(landmarks: readonly HandLandmark[]): number {
  const wrist = landmarks[HAND_LANDMARK.WRIST]
  const middleMcp = landmarks[HAND_LANDMARK.MIDDLE_FINGER_MCP]
  if (!wrist || !middleMcp) {
    return 0
  }
  return distance(wrist, middleMcp)
}

export function pinchRatio(
  landmarks: readonly HandLandmark[],
  fingerTip: number = HAND_LANDMARK.INDEX_FINGER_TIP,
): number {
  const thumb = landmarks[HAND_LANDMARK.THUMB_TIP]
  const finger = landmarks[fingerTip]
  const scale = handScale(landmarks)
  if (!thumb || !finger || scale < MIN_HAND_SCALE) {
    return Number.POSITIVE_INFINITY
  }
  return distance(thumb, finger) / scale
}

export function pinchPoint(
  landmarks: readonly HandLandmark[],
  fingerTip: number = HAND_LANDMARK.INDEX_FINGER_TIP,
) {
  const thumb = landmarks[HAND_LANDMARK.THUMB_TIP]
  const finger = landmarks[fingerTip]
  if (!thumb || !finger) {
    return { x: 0, y: 0 }
  }
  return midpoint(thumb, finger)
}

export function nextPinchActive(
  wasActive: boolean,
  ratio: number,
  closeRatio = PINCH_CLOSE_RATIO,
  openRatio = PINCH_OPEN_RATIO,
): boolean {
  if (wasActive) {
    return ratio < openRatio
  }
  return ratio < closeRatio
}

export class PinchDetector {
  private readonly ratios = new Map<string, number>()
  private readonly active = new Map<string, boolean>()

  update(hands: readonly TrackedHand[]): PinchState[] {
    const seen = new Set<string>()
    const states: PinchState[] = []

    for (const hand of hands) {
      for (const pinchFinger of PINCH_FINGERS) {
        const key = `${hand.handedness}:${pinchFinger.finger}`
        seen.add(key)
        const rawRatio = pinchRatio(hand.landmarks, pinchFinger.tip)
        const previousRatio = this.ratios.get(key)
        const ratio =
          previousRatio === undefined
            ? rawRatio
            : smoothValue(previousRatio, rawRatio, PINCH_SMOOTHING)
        const active = nextPinchActive(this.active.get(key) ?? false, ratio)
        this.ratios.set(key, ratio)
        this.active.set(key, active)
        states.push({
          handedness: hand.handedness,
          finger: pinchFinger.finger,
          active,
          ratio,
          point: pinchPoint(hand.landmarks, pinchFinger.tip),
        })
      }
    }

    for (const key of this.ratios.keys()) {
      if (!seen.has(key)) {
        this.ratios.delete(key)
        this.active.delete(key)
      }
    }

    return states
  }
}

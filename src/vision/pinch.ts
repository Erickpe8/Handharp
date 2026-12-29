import { distance, midpoint } from '../lib/geometry'
import { smoothValue } from '../lib/smoothing'
import { HAND_LANDMARK } from './landmarks'
import type { HandLandmark, PinchState, TrackedHand } from './types'

export const PINCH_CLOSE_RATIO = 0.38
export const PINCH_OPEN_RATIO = 0.52
const PINCH_SMOOTHING = 0.45
const MIN_HAND_SCALE = 0.0001

export function handScale(landmarks: readonly HandLandmark[]): number {
  const wrist = landmarks[HAND_LANDMARK.WRIST]
  const middleMcp = landmarks[HAND_LANDMARK.MIDDLE_FINGER_MCP]
  if (!wrist || !middleMcp) {
    return 0
  }
  return distance(wrist, middleMcp)
}

export function pinchRatio(landmarks: readonly HandLandmark[]): number {
  const thumb = landmarks[HAND_LANDMARK.THUMB_TIP]
  const index = landmarks[HAND_LANDMARK.INDEX_FINGER_TIP]
  const scale = handScale(landmarks)
  if (!thumb || !index || scale < MIN_HAND_SCALE) {
    return Number.POSITIVE_INFINITY
  }
  return distance(thumb, index) / scale
}

export function pinchPoint(landmarks: readonly HandLandmark[]) {
  const thumb = landmarks[HAND_LANDMARK.THUMB_TIP]
  const index = landmarks[HAND_LANDMARK.INDEX_FINGER_TIP]
  if (!thumb || !index) {
    return { x: 0, y: 0 }
  }
  return midpoint(thumb, index)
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
    const states = hands.map((hand) => {
      const key = hand.handedness
      seen.add(key)
      const rawRatio = pinchRatio(hand.landmarks)
      const previousRatio = this.ratios.get(key)
      const ratio =
        previousRatio === undefined
          ? rawRatio
          : smoothValue(previousRatio, rawRatio, PINCH_SMOOTHING)
      const active = nextPinchActive(this.active.get(key) ?? false, ratio)
      this.ratios.set(key, ratio)
      this.active.set(key, active)
      return {
        handedness: hand.handedness,
        active,
        ratio,
        point: pinchPoint(hand.landmarks),
      }
    })

    for (const key of this.ratios.keys()) {
      if (!seen.has(key)) {
        this.ratios.delete(key)
        this.active.delete(key)
      }
    }

    return states
  }
}

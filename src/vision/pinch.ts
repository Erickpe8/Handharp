import { midpoint } from '../lib/geometry'
import { imageDistance, SQUARE_FRAME, type Size } from '../lib/viewMap'
import { HAND_LANDMARK } from './landmarks'
import type { HandLandmark, PinchFinger, PinchState, TrackedHand } from './types'

export const PINCH_CLOSE_RATIO = 0.42
export const PINCH_OPEN_RATIO = 0.6
export const PINCH_CONFIRM_FRAMES = 2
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

export type PinchFingerDebug = {
  finger: PinchFinger
  ratio: number
}

export type PinchHandDebug = {
  handedness: TrackedHand['handedness']
  closeRatio: number
  openRatio: number
  pinching: boolean
  finger: PinchFinger | null
  ratios: PinchFingerDebug[]
}

type FingerTrack = {
  active: boolean
  closeCount: number
  openCount: number
}

export function handScale(
  landmarks: readonly HandLandmark[],
  frame: Size = SQUARE_FRAME,
): number {
  const wrist = landmarks[HAND_LANDMARK.WRIST]
  const middleMcp = landmarks[HAND_LANDMARK.MIDDLE_FINGER_MCP]
  if (!wrist || !middleMcp) {
    return 0
  }
  return imageDistance(wrist, middleMcp, frame)
}

export function pinchRatio(
  landmarks: readonly HandLandmark[],
  fingerTip: number = HAND_LANDMARK.INDEX_FINGER_TIP,
  frame: Size = SQUARE_FRAME,
): number {
  const thumb = landmarks[HAND_LANDMARK.THUMB_TIP]
  const finger = landmarks[fingerTip]
  const scale = handScale(landmarks, frame)
  if (!thumb || !finger || scale < MIN_HAND_SCALE) {
    return Number.POSITIVE_INFINITY
  }
  return imageDistance(thumb, finger, frame) / scale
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

export function closestPinchFinger(
  landmarks: readonly HandLandmark[],
  frame: Size = SQUARE_FRAME,
): { finger: PinchFinger; tip: number; ratio: number } | null {
  let winner: { finger: PinchFinger; tip: number; ratio: number } | null = null
  for (const pinchFinger of PINCH_FINGERS) {
    const ratio = pinchRatio(landmarks, pinchFinger.tip, frame)
    if (!winner || ratio < winner.ratio) {
      winner = { finger: pinchFinger.finger, tip: pinchFinger.tip, ratio }
    }
  }
  return winner
}

export class PinchDetector {
  private readonly tracks = new Map<string, FingerTrack>()
  private debugHands: PinchHandDebug[] = []

  update(hands: readonly TrackedHand[], frame: Size = SQUARE_FRAME): PinchState[] {
    const seen = new Set<string>()
    const states: PinchState[] = []
    this.debugHands = []

    for (const hand of hands) {
      const closest = closestPinchFinger(hand.landmarks, frame)
      const ratios: PinchFingerDebug[] = []
      let pinching = false
      let activeFinger: PinchFinger | null = null

      for (const pinchFinger of PINCH_FINGERS) {
        const key = `${hand.handedness}:${pinchFinger.finger}`
        seen.add(key)
        const ratio = pinchRatio(hand.landmarks, pinchFinger.tip, frame)
        ratios.push({ finger: pinchFinger.finger, ratio })
        const track = this.tracks.get(key) ?? {
          active: false,
          closeCount: 0,
          openCount: 0,
        }
        const isCandidate = closest?.finger === pinchFinger.finger
        const wantsClose = isCandidate && nextPinchActive(false, ratio)
        const wantsOpen = !isCandidate || !nextPinchActive(true, ratio)

        if (track.active) {
          if (wantsOpen) {
            track.openCount += 1
            track.closeCount = 0
            if (track.openCount >= PINCH_CONFIRM_FRAMES) {
              track.active = false
              track.openCount = 0
            }
          } else {
            track.openCount = 0
          }
        } else if (wantsClose) {
          track.closeCount += 1
          track.openCount = 0
          if (track.closeCount >= PINCH_CONFIRM_FRAMES) {
            track.active = true
            track.closeCount = 0
          }
        } else {
          track.closeCount = 0
        }

        this.tracks.set(key, track)
        if (track.active) {
          pinching = true
          activeFinger = pinchFinger.finger
        }
        states.push({
          handedness: hand.handedness,
          finger: pinchFinger.finger,
          active: track.active,
          ratio,
          point: pinchPoint(hand.landmarks, pinchFinger.tip),
        })
      }

      this.debugHands.push({
        handedness: hand.handedness,
        closeRatio: PINCH_CLOSE_RATIO,
        openRatio: PINCH_OPEN_RATIO,
        pinching,
        finger: activeFinger,
        ratios,
      })
    }

    for (const key of this.tracks.keys()) {
      if (!seen.has(key)) {
        this.tracks.delete(key)
      }
    }

    return states
  }

  getDebug(): readonly PinchHandDebug[] {
    return this.debugHands
  }
}

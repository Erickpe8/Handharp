import { imageDistance, SQUARE_FRAME, type Size } from '../lib/viewMap'
import { HAND_LANDMARK } from '../vision/landmarks'
import { handScale } from '../vision/pinch'
import type { HandLandmark, TrackedHand } from '../vision/types'

function landmark(
  landmarks: readonly HandLandmark[],
  index: number,
): HandLandmark | undefined {
  return landmarks[index]
}

function extended(
  landmarks: readonly HandLandmark[],
  tipIndex: number,
  pipIndex: number,
  frame: Size,
): boolean {
  const wrist = landmark(landmarks, HAND_LANDMARK.WRIST)
  const tip = landmark(landmarks, tipIndex)
  const pip = landmark(landmarks, pipIndex)
  if (!wrist || !tip || !pip) {
    return false
  }
  return imageDistance(tip, wrist, frame) > imageDistance(pip, wrist, frame) * 1.04
}

export function isOpenPalm(hand: TrackedHand, frame: Size = SQUARE_FRAME): boolean {
  const { landmarks } = hand
  const scale = handScale(landmarks, frame)
  const indexMcp = landmark(landmarks, HAND_LANDMARK.INDEX_FINGER_MCP)
  const pinkyMcp = landmark(landmarks, HAND_LANDMARK.PINKY_MCP)
  const thumbTip = landmark(landmarks, HAND_LANDMARK.THUMB_TIP)
  if (!indexMcp || !pinkyMcp || !thumbTip || scale <= 0) {
    return false
  }

  const fingersOpen =
    extended(
      landmarks,
      HAND_LANDMARK.INDEX_FINGER_TIP,
      HAND_LANDMARK.INDEX_FINGER_PIP,
      frame,
    ) &&
    extended(
      landmarks,
      HAND_LANDMARK.MIDDLE_FINGER_TIP,
      HAND_LANDMARK.MIDDLE_FINGER_PIP,
      frame,
    ) &&
    extended(
      landmarks,
      HAND_LANDMARK.RING_FINGER_TIP,
      HAND_LANDMARK.RING_FINGER_PIP,
      frame,
    ) &&
    extended(landmarks, HAND_LANDMARK.PINKY_TIP, HAND_LANDMARK.PINKY_PIP, frame)

  const palmWidth = imageDistance(indexMcp, pinkyMcp, frame)
  const thumbOpen = imageDistance(thumbTip, indexMcp, frame) > scale * 0.35
  return fingersOpen && thumbOpen && palmWidth > scale * 0.42
}

export function palmCenter(hand: TrackedHand): { x: number; y: number } {
  const wrist = hand.landmarks[HAND_LANDMARK.WRIST]
  const middle = hand.landmarks[HAND_LANDMARK.MIDDLE_FINGER_MCP]
  if (!wrist || !middle) {
    return { x: 0.5, y: 0.5 }
  }
  return {
    x: (wrist.x + middle.x) / 2,
    y: (wrist.y + middle.y) / 2,
  }
}

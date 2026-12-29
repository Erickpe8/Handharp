import { noteFromLength } from '../audio/mapping'
import { distance, type Point2 } from '../lib/geometry'
import { handScale } from '../vision/pinch'
import type { PinchFinger, PinchState, TrackedHand } from '../vision/types'

export type StringId = 1 | 2 | 3 | 4

export type HarpString = {
  id: StringId
  finger: PinchFinger
  start: Point2
  end: Point2
  length: number
  normalizedLength: number
  frozen: boolean
  noteIndex: number
  noteName: string
  frequency: number
  sounding: boolean
}

const FINGER_TO_ID: Record<PinchFinger, StringId> = {
  index: 1,
  middle: 2,
  ring: 3,
  pinky: 4,
}

export function averageHandScale(hands: readonly TrackedHand[]): number {
  if (hands.length === 0) {
    return 0
  }
  const total = hands.reduce((sum, hand) => sum + handScale(hand.landmarks), 0)
  return total / hands.length
}

export function createStringsFromPinches(
  pinches: readonly PinchState[],
  hands: readonly TrackedHand[],
  previous: readonly HarpString[] = [],
): HarpString[] {
  const scale = averageHandScale(hands)
  const strings: HarpString[] = []

  for (const finger of ['index', 'middle', 'ring', 'pinky'] as const) {
    const left = pinches.find(
      (pinch) => pinch.handedness === 'Left' && pinch.finger === finger && pinch.active,
    )
    const right = pinches.find(
      (pinch) =>
        pinch.handedness === 'Right' && pinch.finger === finger && pinch.active,
    )
    if (!left || !right) {
      continue
    }

    const length = distance(left.point, right.point)
    const normalizedLength = scale > 0 ? length / scale : length
    const previousString = previous.find((item) => item.finger === finger)
    const mapped = noteFromLength(normalizedLength, previousString?.noteIndex ?? null)

    strings.push({
      id: FINGER_TO_ID[finger],
      finger,
      start: left.point,
      end: right.point,
      length,
      normalizedLength,
      frozen: false,
      noteIndex: mapped.index,
      noteName: mapped.note.name,
      frequency: mapped.note.frequency,
      sounding: previousString?.sounding ?? false,
    })
  }

  return strings
}

export function freezeStrings(strings: readonly HarpString[]): HarpString[] {
  return strings.map((item) => ({ ...item, frozen: true }))
}

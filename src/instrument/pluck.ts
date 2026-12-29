import { detectSegmentCrossing } from '../lib/crossing'
import type { Point2 } from '../lib/geometry'
import { HAND_LANDMARK } from '../vision/landmarks'
import type { FingerName, Handedness, PinchState, TrackedHand } from '../vision/types'
import type { HarpString, StringId } from './string'

export type FingerTip = {
  id: string
  handedness: Handedness
  finger: FingerName
  point: Point2
}

export type PluckEvent = {
  stringId: StringId
  fingerId: string
  point: Point2
  speed: number
  alongPath: number
  velocity: number
}

export const PLUCK_COOLDOWN_MS = 90
export const MIN_PLUCK_SPEED = 0.18
export const STRUM_GAP_SECONDS = 0.022
export const CHORD_WINDOW_MS = 35

const TIP_LANDMARKS: ReadonlyArray<{ finger: FingerName; index: number }> = [
  { finger: 'thumb', index: HAND_LANDMARK.THUMB_TIP },
  { finger: 'index', index: HAND_LANDMARK.INDEX_FINGER_TIP },
  { finger: 'middle', index: HAND_LANDMARK.MIDDLE_FINGER_TIP },
  { finger: 'ring', index: HAND_LANDMARK.RING_FINGER_TIP },
  { finger: 'pinky', index: HAND_LANDMARK.PINKY_TIP },
]

export function collectFingerTips(hands: readonly TrackedHand[]): FingerTip[] {
  const tips: FingerTip[] = []
  for (const hand of hands) {
    for (const tip of TIP_LANDMARKS) {
      const landmark = hand.landmarks[tip.index]
      if (!landmark) {
        continue
      }
      tips.push({
        id: `${hand.handedness}:${tip.finger}`,
        handedness: hand.handedness,
        finger: tip.finger,
        point: { x: landmark.x, y: landmark.y },
      })
    }
  }
  return tips
}

export function isFingerPinching(
  tip: FingerTip,
  pinches: readonly PinchState[],
): boolean {
  if (tip.finger === 'thumb') {
    return pinches.some((pinch) => pinch.handedness === tip.handedness && pinch.active)
  }
  return pinches.some(
    (pinch) =>
      pinch.handedness === tip.handedness &&
      pinch.finger === tip.finger &&
      pinch.active,
  )
}

export class PluckGate {
  private readonly lastPluck = new Map<string, number>()

  canPluck(fingerId: string, stringId: StringId, now: number): boolean {
    const previous = this.lastPluck.get(`${fingerId}:${stringId}`)
    return previous === undefined || now - previous >= PLUCK_COOLDOWN_MS
  }

  mark(fingerId: string, stringId: StringId, now: number): void {
    this.lastPluck.set(`${fingerId}:${stringId}`, now)
  }
}

export function detectPlucks(
  strings: readonly HarpString[],
  tips: readonly FingerTip[],
  previousTips: ReadonlyMap<string, Point2>,
  pinches: readonly PinchState[],
  gate: PluckGate,
  now: number,
  dtSeconds: number,
): PluckEvent[] {
  const events: PluckEvent[] = []

  for (const tip of tips) {
    if (isFingerPinching(tip, pinches)) {
      continue
    }
    const previous = previousTips.get(tip.id)
    if (!previous) {
      continue
    }

    for (const harpString of strings) {
      const hit = detectSegmentCrossing(
        previous,
        tip.point,
        harpString.start,
        harpString.end,
        dtSeconds,
        MIN_PLUCK_SPEED,
      )
      if (!hit || !gate.canPluck(tip.id, harpString.id, now)) {
        continue
      }

      gate.mark(tip.id, harpString.id, now)
      events.push({
        stringId: harpString.id,
        fingerId: tip.id,
        point: hit.point,
        speed: hit.speed,
        alongPath: hit.alongPath,
        velocity: Math.min(1, hit.speed / 1.6),
      })
    }
  }

  return events
}

export function schedulePlucks(
  events: readonly PluckEvent[],
): Array<PluckEvent & { delaySeconds: number }> {
  const byFinger = new Map<string, PluckEvent[]>()
  for (const event of events) {
    const group = byFinger.get(event.fingerId) ?? []
    group.push(event)
    byFinger.set(event.fingerId, group)
  }

  const scheduled: Array<PluckEvent & { delaySeconds: number }> = []
  for (const group of byFinger.values()) {
    const ordered = [...group].sort((a, b) => a.alongPath - b.alongPath)
    ordered.forEach((event, index) => {
      scheduled.push({
        ...event,
        delaySeconds: ordered.length > 1 ? index * STRUM_GAP_SECONDS : 0,
      })
    })
  }

  return scheduled.sort((a, b) => a.delaySeconds - b.delaySeconds)
}

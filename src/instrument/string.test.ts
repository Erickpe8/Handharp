import { describe, expect, it } from 'vitest'
import { midpoint } from '../lib/geometry'
import { HAND_LANDMARK } from '../vision/landmarks'
import type { PinchFinger, PinchState, TrackedHand } from '../vision/types'
import {
  FREEZE_HOLD_MS,
  MAX_FROZEN_STRINGS,
  PALM_CLEAR_HOLD_MS,
  StringSession,
} from './string'

function pinch(
  handedness: PinchState['handedness'],
  finger: PinchState['finger'],
  active: boolean,
  x: number,
  y = 0.4,
): PinchState {
  return {
    handedness,
    finger,
    active,
    ratio: active ? 0.2 : 0.8,
    point: { x, y },
  }
}

function pinchFromTips(
  handedness: PinchState['handedness'],
  finger: PinchState['finger'],
  active: boolean,
  thumb: { x: number; y: number },
  tip: { x: number; y: number },
): PinchState {
  const point = midpoint(thumb, tip)
  return pinch(handedness, finger, active, point.x, point.y)
}

function hand(handedness: TrackedHand['handedness'], openPalm = false): TrackedHand {
  const landmarks = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5, z: 0 }))
  landmarks[HAND_LANDMARK.WRIST] = { x: 0.5, y: 0.8, z: 0 }
  landmarks[HAND_LANDMARK.THUMB_MCP] = { x: 0.42, y: 0.68, z: 0 }
  landmarks[HAND_LANDMARK.THUMB_TIP] = openPalm
    ? { x: 0.28, y: 0.62, z: 0 }
    : { x: 0.46, y: 0.42, z: 0 }
  landmarks[HAND_LANDMARK.INDEX_FINGER_MCP] = { x: 0.42, y: 0.55, z: 0 }
  landmarks[HAND_LANDMARK.INDEX_FINGER_PIP] = { x: 0.4, y: 0.42, z: 0 }
  landmarks[HAND_LANDMARK.INDEX_FINGER_TIP] = openPalm
    ? { x: 0.38, y: 0.22, z: 0 }
    : { x: 0.48, y: 0.4, z: 0 }
  landmarks[HAND_LANDMARK.MIDDLE_FINGER_MCP] = { x: 0.5, y: 0.5, z: 0 }
  landmarks[HAND_LANDMARK.MIDDLE_FINGER_PIP] = { x: 0.5, y: 0.38, z: 0 }
  landmarks[HAND_LANDMARK.MIDDLE_FINGER_TIP] = openPalm
    ? { x: 0.5, y: 0.18, z: 0 }
    : { x: 0.5, y: 0.4, z: 0 }
  landmarks[HAND_LANDMARK.RING_FINGER_MCP] = { x: 0.58, y: 0.55, z: 0 }
  landmarks[HAND_LANDMARK.RING_FINGER_PIP] = { x: 0.6, y: 0.42, z: 0 }
  landmarks[HAND_LANDMARK.RING_FINGER_TIP] = openPalm
    ? { x: 0.62, y: 0.22, z: 0 }
    : { x: 0.52, y: 0.42, z: 0 }
  landmarks[HAND_LANDMARK.PINKY_MCP] = { x: 0.66, y: 0.58, z: 0 }
  landmarks[HAND_LANDMARK.PINKY_PIP] = { x: 0.68, y: 0.46, z: 0 }
  landmarks[HAND_LANDMARK.PINKY_TIP] = openPalm
    ? { x: 0.72, y: 0.28, z: 0 }
    : { x: 0.54, y: 0.44, z: 0 }
  return { handedness, landmarks }
}

const FINGER_TIP: Record<PinchFinger, number> = {
  index: HAND_LANDMARK.INDEX_FINGER_TIP,
  middle: HAND_LANDMARK.MIDDLE_FINGER_TIP,
  ring: HAND_LANDMARK.RING_FINGER_TIP,
  pinky: HAND_LANDMARK.PINKY_TIP,
}

function handWithTips(
  handedness: TrackedHand['handedness'],
  thumb: { x: number; y: number },
  finger: PinchFinger,
  tip: { x: number; y: number },
): TrackedHand {
  const posed = hand(handedness)
  posed.landmarks[HAND_LANDMARK.THUMB_TIP] = { ...thumb, z: 0 }
  posed.landmarks[FINGER_TIP[finger]] = { ...tip, z: 0 }
  return posed
}

function freezeOneHand(
  session: StringSession,
  thumbX: number,
  fingerX: number,
  now = 0,
  y = 0.4,
): number {
  const closedThumb = { x: (thumbX + fingerX) / 2 - 0.01, y }
  const closedFinger = { x: (thumbX + fingerX) / 2 + 0.01, y }
  const openThumb = { x: thumbX, y }
  const openFinger = { x: fingerX, y }

  session.update({
    pinches: [pinchFromTips('Left', 'index', true, closedThumb, closedFinger)],
    hands: [handWithTips('Left', closedThumb, 'index', closedFinger)],
    now,
  })
  session.update({
    pinches: [pinchFromTips('Left', 'index', false, openThumb, openFinger)],
    hands: [handWithTips('Left', openThumb, 'index', openFinger)],
    now: now + 16,
  })
  const frozen = session.update({
    pinches: [pinchFromTips('Left', 'index', false, openThumb, openFinger)],
    hands: [handWithTips('Left', openThumb, 'index', openFinger)],
    now: now + 16 + FREEZE_HOLD_MS,
  })
  return frozen.freezeCompleted[0]?.id ?? 0
}

describe('StringSession', () => {
  it('keeps one-hand string ends on the thumb and the other finger while opening', () => {
    const session = new StringSession()
    const closedThumb = { x: 0.4, y: 0.4 }
    const closedIndex = { x: 0.42, y: 0.4 }
    const started = session.update({
      pinches: [pinchFromTips('Right', 'index', true, closedThumb, closedIndex)],
      hands: [handWithTips('Right', closedThumb, 'index', closedIndex)],
      now: 0,
    })
    expect(started.strings).toHaveLength(1)
    expect(started.strings[0]?.frozen).toBe(false)
    expect(started.strings[0]?.start.x).toBeCloseTo(0.4)
    expect(started.strings[0]?.end.x).toBeCloseTo(0.42)

    const openedThumb = { x: 0.28, y: 0.38 }
    const openedIndex = { x: 0.62, y: 0.46 }
    const stretched = session.update({
      pinches: [pinchFromTips('Right', 'index', false, openedThumb, openedIndex)],
      hands: [handWithTips('Right', openedThumb, 'index', openedIndex)],
      now: 16,
    })
    expect(stretched.strings[0]?.start).toEqual(openedThumb)
    expect(stretched.strings[0]?.end).toEqual(openedIndex)

    const movedThumb = { x: 0.22, y: 0.34 }
    const movedIndex = { x: 0.74, y: 0.5 }
    const followed = session.update({
      pinches: [pinchFromTips('Right', 'index', false, movedThumb, movedIndex)],
      hands: [handWithTips('Right', movedThumb, 'index', movedIndex)],
      now: 32,
    })
    expect(followed.strings[0]?.start).toEqual(movedThumb)
    expect(followed.strings[0]?.end).toEqual(movedIndex)
    expect(followed.strings[0]?.length).toBeGreaterThan(
      stretched.strings[0]?.length ?? 0,
    )
  })

  it('gives two matching pinches priority over one-hand strings', () => {
    const session = new StringSession()
    const leftClosedThumb = { x: 0.27, y: 0.4 }
    const leftClosedIndex = { x: 0.29, y: 0.4 }
    session.update({
      pinches: [pinchFromTips('Left', 'index', true, leftClosedThumb, leftClosedIndex)],
      hands: [handWithTips('Left', leftClosedThumb, 'index', leftClosedIndex)],
      now: 0,
    })
    const both = session.update({
      pinches: [
        pinch('Left', 'index', true, 0.28),
        pinch('Right', 'index', true, 0.72),
      ],
      hands: [hand('Left'), hand('Right')],
      now: 16,
    })
    expect(both.strings).toHaveLength(1)
    expect(both.strings[0]?.start.x).toBeCloseTo(0.28)
    expect(both.strings[0]?.end.x).toBeCloseTo(0.72)

    const frozen = session.update({
      pinches: [
        pinch('Left', 'index', true, 0.28),
        pinch('Right', 'index', true, 0.72),
      ],
      hands: [hand('Left'), hand('Right')],
      now: 16 + FREEZE_HOLD_MS,
    })
    expect(frozen.freezeCompleted).toHaveLength(1)
    expect(frozen.strings[0]?.frozen).toBe(true)
    expect(frozen.strings[0]?.start.x).toBeCloseTo(0.28)
    expect(frozen.strings[0]?.end.x).toBeCloseTo(0.72)
  })

  it('freezes the exact tip positions from the moment stillness completes', () => {
    const session = new StringSession()
    const closedThumb = { x: 0.39, y: 0.41 }
    const closedIndex = { x: 0.41, y: 0.41 }
    const openThumb = { x: 0.24, y: 0.36 }
    const openIndex = { x: 0.71, y: 0.48 }

    session.update({
      pinches: [pinchFromTips('Left', 'index', true, closedThumb, closedIndex)],
      hands: [handWithTips('Left', closedThumb, 'index', closedIndex)],
      now: 0,
    })
    session.update({
      pinches: [pinchFromTips('Left', 'index', false, openThumb, openIndex)],
      hands: [handWithTips('Left', openThumb, 'index', openIndex)],
      now: 16,
    })
    const frozen = session.update({
      pinches: [pinchFromTips('Left', 'index', false, openThumb, openIndex)],
      hands: [handWithTips('Left', openThumb, 'index', openIndex)],
      now: 16 + FREEZE_HOLD_MS,
    })
    expect(frozen.freezeCompleted).toHaveLength(1)
    expect(frozen.strings[0]?.frozen).toBe(true)
    expect(frozen.strings[0]?.start).toEqual(openThumb)
    expect(frozen.strings[0]?.end).toEqual(openIndex)

    const movedThumb = { x: 0.12, y: 0.2 }
    const movedIndex = { x: 0.88, y: 0.7 }
    const afterMove = session.update({
      pinches: [pinchFromTips('Left', 'index', false, movedThumb, movedIndex)],
      hands: [handWithTips('Left', movedThumb, 'index', movedIndex)],
      now: 32 + FREEZE_HOLD_MS,
    })
    expect(afterMove.strings[0]?.start).toEqual(openThumb)
    expect(afterMove.strings[0]?.end).toEqual(openIndex)
  })

  it('cancels a one-hand string if the fingers close before it freezes', () => {
    const session = new StringSession()
    const closedThumb = { x: 0.4, y: 0.4 }
    const closedIndex = { x: 0.42, y: 0.4 }
    const openThumb = { x: 0.26, y: 0.4 }
    const openIndex = { x: 0.68, y: 0.4 }

    session.update({
      pinches: [pinchFromTips('Right', 'index', true, closedThumb, closedIndex)],
      hands: [handWithTips('Right', closedThumb, 'index', closedIndex)],
      now: 0,
    })
    session.update({
      pinches: [pinchFromTips('Right', 'index', false, openThumb, openIndex)],
      hands: [handWithTips('Right', openThumb, 'index', openIndex)],
      now: 16,
    })
    const cancelled = session.update({
      pinches: [pinchFromTips('Right', 'index', true, closedThumb, closedIndex)],
      hands: [handWithTips('Right', closedThumb, 'index', closedIndex)],
      now: 32,
    })
    expect(cancelled.strings).toHaveLength(0)
    expect(cancelled.freezeCompleted).toHaveLength(0)

    const stillClosed = session.update({
      pinches: [pinchFromTips('Right', 'index', true, closedThumb, closedIndex)],
      hands: [handWithTips('Right', closedThumb, 'index', closedIndex)],
      now: 48,
    })
    expect(stillClosed.strings).toHaveLength(0)
  })

  it('tolerates small tremor and resets the freeze timer after a larger move', () => {
    const session = new StringSession()
    const closedThumb = { x: 0.39, y: 0.4 }
    const closedIndex = { x: 0.41, y: 0.4 }
    const openThumb = { x: 0.25, y: 0.4 }
    const openIndex = { x: 0.7, y: 0.4 }

    session.update({
      pinches: [pinchFromTips('Left', 'index', true, closedThumb, closedIndex)],
      hands: [handWithTips('Left', closedThumb, 'index', closedIndex)],
      now: 0,
    })
    session.update({
      pinches: [pinchFromTips('Left', 'index', false, openThumb, openIndex)],
      hands: [handWithTips('Left', openThumb, 'index', openIndex)],
      now: 16,
    })
    const trembling = session.update({
      pinches: [
        pinchFromTips(
          'Left',
          'index',
          false,
          { x: 0.26, y: 0.41 },
          { x: 0.71, y: 0.41 },
        ),
      ],
      hands: [
        handWithTips('Left', { x: 0.26, y: 0.41 }, 'index', { x: 0.71, y: 0.41 }),
      ],
      now: 16 + FREEZE_HOLD_MS * 0.6,
    })
    expect(trembling.strings[0]?.freezeProgress).toBeGreaterThan(0.5)

    const moved = session.update({
      pinches: [
        pinchFromTips('Left', 'index', false, { x: 0.18, y: 0.4 }, { x: 0.86, y: 0.4 }),
      ],
      hands: [handWithTips('Left', { x: 0.18, y: 0.4 }, 'index', { x: 0.86, y: 0.4 })],
      now: 16 + FREEZE_HOLD_MS * 0.7,
    })
    expect(moved.strings[0]?.freezeProgress).toBe(0)
    expect(moved.strings[0]?.frozen).toBe(false)
  })

  it('does not freeze a string that is too short', () => {
    const session = new StringSession()
    const closedThumb = { x: 0.49, y: 0.4 }
    const closedIndex = { x: 0.51, y: 0.4 }
    const openThumb = { x: 0.49, y: 0.4 }
    const openIndex = { x: 0.52, y: 0.4 }

    session.update({
      pinches: [pinchFromTips('Left', 'index', true, closedThumb, closedIndex)],
      hands: [handWithTips('Left', closedThumb, 'index', closedIndex)],
      now: 0,
    })
    session.update({
      pinches: [pinchFromTips('Left', 'index', false, openThumb, openIndex)],
      hands: [handWithTips('Left', openThumb, 'index', openIndex)],
      now: 16,
    })
    const held = session.update({
      pinches: [pinchFromTips('Left', 'index', false, openThumb, openIndex)],
      hands: [handWithTips('Left', openThumb, 'index', openIndex)],
      now: 16 + FREEZE_HOLD_MS,
    })
    expect(held.strings[0]?.frozen).toBe(false)
    expect(held.freezeCompleted).toHaveLength(0)
  })

  it('keeps at most six frozen strings and drops the oldest', () => {
    const session = new StringSession()
    const ids: number[] = []
    for (let index = 0; index < MAX_FROZEN_STRINGS + 1; index += 1) {
      ids.push(freezeOneHand(session, 0.2, 0.7, index * 4000, 0.12 + index * 0.14))
    }
    const frozen = session.getFrozen()
    expect(frozen).toHaveLength(MAX_FROZEN_STRINGS)
    expect(frozen.some((item) => item.id === ids[0])).toBe(false)
    expect(frozen.some((item) => item.id === ids[ids.length - 1])).toBe(true)
  })

  it('does not move a frozen string when a finger touches, pinches, or passes over it', () => {
    const session = new StringSession()
    freezeOneHand(session, 0.22, 0.72, 0, 0.4)
    const frozen = session.getFrozen()[0]
    expect(frozen).toBeDefined()
    const start = { ...frozen!.start }
    const end = { ...frozen!.end }

    const touched = session.update({
      pinches: [pinch('Right', 'index', false, 0.47, 0.4)],
      hands: [
        handWithTips('Right', { x: 0.18, y: 0.62 }, 'index', { x: 0.47, y: 0.4 }),
      ],
      now: 20_000,
    })
    expect(touched.strings).toHaveLength(1)
    expect(touched.strings[0]?.start).toEqual(start)
    expect(touched.strings[0]?.end).toEqual(end)

    const pinched = session.update({
      pinches: [pinch('Right', 'middle', true, 0.22, 0.4)],
      hands: [
        handWithTips('Right', { x: 0.21, y: 0.4 }, 'middle', { x: 0.23, y: 0.4 }),
      ],
      now: 20_016,
    })
    expect(pinched.strings).toHaveLength(1)
    expect(pinched.strings[0]?.frozen).toBe(true)
    expect(pinched.strings[0]?.start).toEqual(start)
    expect(pinched.strings[0]?.end).toEqual(end)

    const passed = session.update({
      pinches: [pinch('Right', 'index', false, 0.5, 0.55)],
      hands: [handWithTips('Right', { x: 0.2, y: 0.7 }, 'index', { x: 0.5, y: 0.18 })],
      now: 20_032,
    })
    expect(passed.strings[0]?.start).toEqual(start)
    expect(passed.strings[0]?.end).toEqual(end)
  })

  it('does not create a new string when pinching on a frozen one', () => {
    const session = new StringSession()
    freezeOneHand(session, 0.2, 0.7)
    const pinched = session.update({
      pinches: [pinch('Right', 'middle', true, 0.45, 0.4)],
      hands: [
        handWithTips('Right', { x: 0.44, y: 0.4 }, 'middle', { x: 0.46, y: 0.4 }),
      ],
      now: 20_000,
    })
    expect(pinched.strings).toHaveLength(1)
    expect(pinched.strings[0]?.frozen).toBe(true)
  })

  it('clears every frozen string after an open palm is held', () => {
    const session = new StringSession()
    freezeOneHand(session, 0.2, 0.7)
    session.update({
      pinches: [],
      hands: [hand('Right', true)],
      now: 10_000,
    })
    const cleared = session.update({
      pinches: [],
      hands: [hand('Right', true)],
      now: 10_000 + PALM_CLEAR_HOLD_MS,
    })
    expect(cleared.clearedAll).toBe(true)
    expect(cleared.strings).toHaveLength(0)
  })
})

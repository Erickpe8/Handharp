import { describe, expect, it } from 'vitest'
import { createStringsFromPinches } from './string'
import type { PinchState, TrackedHand } from '../vision/types'
import { HAND_LANDMARK } from '../vision/landmarks'

function pinch(
  handedness: PinchState['handedness'],
  finger: PinchState['finger'],
  active: boolean,
  x: number,
): PinchState {
  return {
    handedness,
    finger,
    active,
    ratio: active ? 0.2 : 0.8,
    point: { x, y: 0.4 },
  }
}

function hand(handedness: TrackedHand['handedness']): TrackedHand {
  const landmarks = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5, z: 0 }))
  landmarks[HAND_LANDMARK.WRIST] = { x: 0.5, y: 0.8, z: 0 }
  landmarks[HAND_LANDMARK.MIDDLE_FINGER_MCP] = { x: 0.5, y: 0.5, z: 0 }
  return { handedness, landmarks }
}

describe('createStringsFromPinches', () => {
  it('creates one string per matching finger pinch on both hands', () => {
    expect(
      createStringsFromPinches(
        [pinch('Left', 'index', true, 0.3), pinch('Right', 'index', false, 0.7)],
        [hand('Left'), hand('Right')],
      ),
    ).toEqual([])

    const strings = createStringsFromPinches(
      [
        pinch('Left', 'index', true, 0.3),
        pinch('Right', 'index', true, 0.7),
        pinch('Left', 'middle', true, 0.32),
        pinch('Right', 'middle', true, 0.68),
      ],
      [hand('Left'), hand('Right')],
    )

    expect(strings).toHaveLength(2)
    expect(strings[0]?.id).toBe(1)
    expect(strings[0]?.length).toBeCloseTo(0.4)
    expect(strings[1]?.id).toBe(2)
  })
})

import { describe, expect, it } from 'vitest'
import { createStringFromPinches } from './string'
import type { PinchState } from '../vision/types'

function pinch(
  handedness: PinchState['handedness'],
  active: boolean,
  x: number,
): PinchState {
  return {
    handedness,
    active,
    ratio: active ? 0.2 : 0.8,
    point: { x, y: 0.4 },
  }
}

describe('createStringFromPinches', () => {
  it('creates a string only when both hands pinch', () => {
    expect(
      createStringFromPinches([pinch('Left', true, 0.3), pinch('Right', false, 0.7)]),
    ).toBeNull()

    const harpString = createStringFromPinches([
      pinch('Left', true, 0.3),
      pinch('Right', true, 0.7),
    ])
    expect(harpString?.start).toEqual({ x: 0.3, y: 0.4 })
    expect(harpString?.end).toEqual({ x: 0.7, y: 0.4 })
    expect(harpString?.length).toBeCloseTo(0.4)
  })
})

import { describe, expect, it } from 'vitest'
import { PluckGate, schedulePlucks, type PluckEvent } from './pluck'

function event(
  fingerId: string,
  stringId: 1 | 2 | 3 | 4,
  alongPath: number,
): PluckEvent {
  return {
    stringId,
    fingerId,
    point: { x: 0.5, y: 0.5 },
    speed: 1,
    alongPath,
    velocity: 0.7,
  }
}

describe('PluckGate', () => {
  it('blocks a second pluck of the same finger and string during the cooldown', () => {
    const gate = new PluckGate()
    expect(gate.canPluck('Right:index', 1, 1000)).toBe(true)
    gate.mark('Right:index', 1, 1000)
    expect(gate.canPluck('Right:index', 1, 1050)).toBe(false)
    expect(gate.canPluck('Right:index', 1, 1100)).toBe(true)
  })
})

describe('schedulePlucks', () => {
  it('orders a strum by the finger path and keeps simultaneous fingers together', () => {
    const scheduled = schedulePlucks([
      event('Right:index', 3, 0.8),
      event('Right:index', 1, 0.2),
      event('Left:middle', 2, 0.5),
    ])

    const strum = scheduled.filter((item) => item.fingerId === 'Right:index')
    expect(strum.map((item) => item.stringId)).toEqual([1, 3])
    expect(strum[0]?.delaySeconds).toBe(0)
    expect(strum[1]?.delaySeconds).toBeGreaterThan(0)

    const chord = scheduled.find((item) => item.fingerId === 'Left:middle')
    expect(chord?.delaySeconds).toBe(0)
  })
})

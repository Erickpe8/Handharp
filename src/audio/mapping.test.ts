import { describe, expect, it } from 'vitest'
import { lengthToPitchPosition, noteFromLength, quantizeToScale } from './mapping'
import { frequencyToNoteName, midiToFrequency } from './scales'

describe('frequencyToNoteName', () => {
  it('names concert pitch A4', () => {
    expect(frequencyToNoteName(440)).toBe('A4')
    expect(frequencyToNoteName(midiToFrequency(72))).toBe('C5')
  })
})

describe('lengthToPitchPosition', () => {
  it('maps a longer string to a lower pitch', () => {
    expect(lengthToPitchPosition(3.8)).toBeLessThan(lengthToPitchPosition(0.55))
  })
})

describe('quantizeToScale', () => {
  it('keeps the previous note until the pitch moves past the hysteresis band', () => {
    expect(quantizeToScale(0.5, 5)).toBe(5)
    expect(quantizeToScale(0.55, 5)).toBe(5)
    expect(quantizeToScale(0.72, 5)).toBe(7)
  })
})

describe('noteFromLength', () => {
  it('returns a named scale note for a playable length', () => {
    const mapped = noteFromLength(0.55, null)
    expect(mapped.note.name).toBe('A5')
    expect(noteFromLength(3.8, null).note.name).toBe('A3')
  })
})

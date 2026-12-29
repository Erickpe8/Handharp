import { clamp } from '../lib/geometry'
import { DEFAULT_SCALE, type Scale, type ScaleNote } from './scales'

export const MIN_NORMALIZED_LENGTH = 0.55
export const MAX_NORMALIZED_LENGTH = 3.8
const HYSTERESIS = 0.08

export function lengthToPitchPosition(normalizedLength: number): number {
  const span = MAX_NORMALIZED_LENGTH - MIN_NORMALIZED_LENGTH
  const t = (normalizedLength - MIN_NORMALIZED_LENGTH) / span
  return 1 - clamp(t, 0, 1)
}

export function quantizeToScale(
  pitchPosition: number,
  previousIndex: number | null,
  scale: Scale = DEFAULT_SCALE,
): number {
  const last = scale.notes.length - 1
  const raw = clamp(pitchPosition, 0, 1) * last
  const nearest = Math.round(raw)

  if (previousIndex === null) {
    return nearest
  }

  const current = clamp(previousIndex, 0, last)
  if (Math.abs(raw - current) < 0.5 + HYSTERESIS) {
    return current
  }

  return nearest
}

export function noteFromLength(
  normalizedLength: number,
  previousIndex: number | null,
  scale: Scale = DEFAULT_SCALE,
): { index: number; note: ScaleNote } {
  const index = quantizeToScale(
    lengthToPitchPosition(normalizedLength),
    previousIndex,
    scale,
  )
  const selected = scale.notes[index] ?? scale.notes[0]
  if (!selected) {
    throw new Error('Scale has no notes.')
  }
  return { index, note: selected }
}

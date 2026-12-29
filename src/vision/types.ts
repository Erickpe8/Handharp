import type { Point2 } from '../lib/geometry'

export type Handedness = 'Left' | 'Right'

export type HandLandmark = {
  x: number
  y: number
  z: number
}

export type TrackedHand = {
  handedness: Handedness
  landmarks: HandLandmark[]
}

export type PinchState = {
  handedness: Handedness
  active: boolean
  ratio: number
  point: Point2
}

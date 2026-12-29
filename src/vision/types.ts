import type { Point2 } from '../lib/geometry'

export type Handedness = 'Left' | 'Right'

export type FingerName = 'thumb' | 'index' | 'middle' | 'ring' | 'pinky'

export type PinchFinger = Exclude<FingerName, 'thumb'>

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
  finger: PinchFinger
  active: boolean
  ratio: number
  point: Point2
}

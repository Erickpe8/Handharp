import { smoothPoints } from '../lib/smoothing'
import type { HandLandmark, TrackedHand } from './types'

const DEFAULT_ALPHA = 0.55

export class HandSmoother {
  private readonly previous = new Map<string, HandLandmark[]>()

  constructor(private readonly alpha = DEFAULT_ALPHA) {}

  apply(hands: readonly TrackedHand[]): TrackedHand[] {
    const seen = new Set<string>()
    const smoothed = hands.map((hand) => {
      const key = hand.handedness
      seen.add(key)
      const landmarks = smoothPoints(this.previous.get(key), hand.landmarks, this.alpha)
      this.previous.set(key, landmarks)
      return { ...hand, landmarks }
    })

    for (const key of this.previous.keys()) {
      if (!seen.has(key)) {
        this.previous.delete(key)
      }
    }

    return smoothed
  }
}

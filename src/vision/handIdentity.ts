import { HAND_LANDMARK } from './landmarks'
import type { Handedness, TrackedHand } from './types'

export function correctHandedness(
  label: Handedness,
  inputMirrored: boolean,
): Handedness {
  if (inputMirrored) {
    return label
  }
  return label === 'Left' ? 'Right' : 'Left'
}

function wristOf(hand: TrackedHand): { x: number; y: number } {
  const wrist = hand.landmarks[HAND_LANDMARK.WRIST]
  return wrist ? { x: wrist.x, y: wrist.y } : { x: 0.5, y: 0.5 }
}

function distanceTo(
  point: { x: number; y: number },
  other: { x: number; y: number },
): number {
  return Math.hypot(point.x - other.x, point.y - other.y)
}

export class HandStabilizer {
  private readonly wrists = new Map<Handedness, { x: number; y: number }>()

  apply(hands: readonly TrackedHand[]): TrackedHand[] {
    const labeled = hands.map((hand) => ({
      handedness: hand.handedness,
      landmarks: hand.landmarks,
    }))

    if (labeled.length === 2) {
      this.assignPair(labeled)
    } else if (labeled.length === 1) {
      this.assignSingle(labeled[0])
    }

    this.wrists.clear()
    for (const hand of labeled) {
      this.wrists.set(hand.handedness, wristOf(hand))
    }

    return labeled
  }

  private assignPair(hands: TrackedHand[]): void {
    const first = hands[0]
    const second = hands[1]
    const previousLeft = this.wrists.get('Left')
    const previousRight = this.wrists.get('Right')
    if (!first || !second || !previousLeft || !previousRight) {
      return
    }

    const firstWrist = wristOf(first)
    const secondWrist = wristOf(second)
    const keep =
      distanceTo(
        firstWrist,
        first.handedness === 'Left' ? previousLeft : previousRight,
      ) +
      distanceTo(
        secondWrist,
        second.handedness === 'Left' ? previousLeft : previousRight,
      )
    const swap =
      distanceTo(
        firstWrist,
        first.handedness === 'Left' ? previousRight : previousLeft,
      ) +
      distanceTo(
        secondWrist,
        second.handedness === 'Left' ? previousRight : previousLeft,
      )

    if (swap < keep) {
      first.handedness = first.handedness === 'Left' ? 'Right' : 'Left'
      second.handedness = second.handedness === 'Left' ? 'Right' : 'Left'
    }
  }

  private assignSingle(hand: TrackedHand | undefined): void {
    if (!hand) {
      return
    }
    const previousLeft = this.wrists.get('Left')
    const previousRight = this.wrists.get('Right')
    if (!previousLeft || !previousRight) {
      return
    }

    const wrist = wristOf(hand)
    hand.handedness =
      distanceTo(wrist, previousLeft) <= distanceTo(wrist, previousRight)
        ? 'Left'
        : 'Right'
  }
}

export class HandHold {
  private readonly held = new Map<Handedness, { hand: TrackedHand; missing: number }>()

  constructor(private readonly maxMissingFrames = 2) {}

  apply(hands: readonly TrackedHand[]): TrackedHand[] {
    const seen = new Set<Handedness>()
    const next: TrackedHand[] = []

    for (const hand of hands) {
      seen.add(hand.handedness)
      this.held.set(hand.handedness, { hand, missing: 0 })
      next.push(hand)
    }

    for (const [side, state] of this.held) {
      if (seen.has(side)) {
        continue
      }
      const missing = state.missing + 1
      if (missing <= this.maxMissingFrames) {
        this.held.set(side, { hand: state.hand, missing })
        next.push(state.hand)
      } else {
        this.held.delete(side)
      }
    }

    return next
  }
}

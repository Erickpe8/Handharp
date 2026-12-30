import type { CoverMap } from '../lib/viewMap'
import { landmarkToCanvas } from '../lib/viewMap'
import { HAND_CONNECTIONS } from '../vision/landmarks'
import type { TrackedHand } from '../vision/types'

type DrawHandsOptions = {
  mirrored: boolean
  map: CoverMap
}

export function drawHands(
  ctx: CanvasRenderingContext2D,
  hands: readonly TrackedHand[],
  options: DrawHandsOptions,
): void {
  for (const hand of hands) {
    drawConnections(ctx, hand, options)
    drawPoints(ctx, hand, options)
  }
}

function drawConnections(
  ctx: CanvasRenderingContext2D,
  hand: TrackedHand,
  options: DrawHandsOptions,
): void {
  ctx.strokeStyle = 'rgba(232, 194, 122, 0.85)'
  ctx.lineWidth = 2

  for (const [startIndex, endIndex] of HAND_CONNECTIONS) {
    const start = hand.landmarks[startIndex]
    const end = hand.landmarks[endIndex]
    if (!start || !end) {
      continue
    }

    const from = toCanvasPoint(options.map, start.x, start.y, options.mirrored)
    const to = toCanvasPoint(options.map, end.x, end.y, options.mirrored)
    ctx.beginPath()
    ctx.moveTo(from.x, from.y)
    ctx.lineTo(to.x, to.y)
    ctx.stroke()
  }
}

function drawPoints(
  ctx: CanvasRenderingContext2D,
  hand: TrackedHand,
  options: DrawHandsOptions,
): void {
  for (const landmark of hand.landmarks) {
    const point = toCanvasPoint(options.map, landmark.x, landmark.y, options.mirrored)
    ctx.beginPath()
    ctx.fillStyle = '#f4efe6'
    ctx.arc(point.x, point.y, 4, 0, Math.PI * 2)
    ctx.fill()
  }
}

export function toCanvasPoint(
  map: CoverMap,
  x: number,
  y: number,
  mirrored: boolean,
): { x: number; y: number } {
  return landmarkToCanvas(x, y, map, mirrored)
}

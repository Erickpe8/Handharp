import { mirrorX } from '../lib/geometry'
import { HAND_CONNECTIONS } from '../vision/landmarks'
import type { TrackedHand } from '../vision/types'

type DrawHandsOptions = {
  mirrored: boolean
}

export function drawHands(
  ctx: CanvasRenderingContext2D,
  hands: readonly TrackedHand[],
  options: DrawHandsOptions,
): void {
  for (const hand of hands) {
    drawConnections(ctx, hand, options.mirrored)
    drawPoints(ctx, hand, options.mirrored)
  }
}

function drawConnections(
  ctx: CanvasRenderingContext2D,
  hand: TrackedHand,
  mirrored: boolean,
): void {
  ctx.strokeStyle = 'rgba(232, 194, 122, 0.85)'
  ctx.lineWidth = 2

  for (const [startIndex, endIndex] of HAND_CONNECTIONS) {
    const start = hand.landmarks[startIndex]
    const end = hand.landmarks[endIndex]
    if (!start || !end) {
      continue
    }

    const from = toCanvasPoint(ctx, start.x, start.y, mirrored)
    const to = toCanvasPoint(ctx, end.x, end.y, mirrored)
    ctx.beginPath()
    ctx.moveTo(from.x, from.y)
    ctx.lineTo(to.x, to.y)
    ctx.stroke()
  }
}

function drawPoints(
  ctx: CanvasRenderingContext2D,
  hand: TrackedHand,
  mirrored: boolean,
): void {
  for (const landmark of hand.landmarks) {
    const point = toCanvasPoint(ctx, landmark.x, landmark.y, mirrored)
    ctx.beginPath()
    ctx.fillStyle = '#f4efe6'
    ctx.arc(point.x, point.y, 4, 0, Math.PI * 2)
    ctx.fill()
  }
}

export function toCanvasPoint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  mirrored: boolean,
): { x: number; y: number } {
  const nx = mirrored ? mirrorX(x) : x
  return {
    x: nx * ctx.canvas.width,
    y: y * ctx.canvas.height,
  }
}

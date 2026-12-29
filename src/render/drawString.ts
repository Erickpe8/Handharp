import type { HarpString } from '../instrument/string'
import { toCanvasPoint } from './drawHands'

export function drawString(
  ctx: CanvasRenderingContext2D,
  harpString: HarpString,
  mirrored: boolean,
): void {
  const start = toCanvasPoint(ctx, harpString.start.x, harpString.start.y, mirrored)
  const end = toCanvasPoint(ctx, harpString.end.x, harpString.end.y, mirrored)

  ctx.save()
  ctx.lineCap = 'round'
  ctx.shadowColor = 'rgba(255, 236, 179, 0.95)'
  ctx.shadowBlur = 18
  ctx.strokeStyle = '#fff4cc'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(start.x, start.y)
  ctx.lineTo(end.x, end.y)
  ctx.stroke()

  ctx.shadowBlur = 0
  ctx.fillStyle = '#fff8e1'
  for (const point of [start, end]) {
    ctx.beginPath()
    ctx.arc(point.x, point.y, 7, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

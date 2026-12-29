import type { HarpString } from '../instrument/string'
import { midpoint } from '../lib/geometry'
import { toCanvasPoint } from './drawHands'

export const STRING_COLORS: Record<HarpString['id'], string> = {
  1: '#f0d59a',
  2: '#8fd3c8',
  3: '#f0a3c2',
  4: '#9bb7f0',
}

export type StringVisual = {
  harpString: HarpString
  vibration: number
  glow: number
}

export function drawString(
  ctx: CanvasRenderingContext2D,
  visual: StringVisual,
  mirrored: boolean,
  now: number,
): void {
  const { harpString } = visual
  const start = toCanvasPoint(ctx, harpString.start.x, harpString.start.y, mirrored)
  const end = toCanvasPoint(ctx, harpString.end.x, harpString.end.y, mirrored)
  const color = STRING_COLORS[harpString.id]
  const dx = end.x - start.x
  const dy = end.y - start.y
  const length = Math.hypot(dx, dy) || 1
  const nx = -dy / length
  const ny = dx / length

  ctx.save()
  ctx.lineCap = 'round'
  ctx.shadowColor = color
  ctx.shadowBlur = 10 + visual.glow * 16
  ctx.strokeStyle = color
  ctx.lineWidth = harpString.frozen ? 3.5 : 4
  ctx.beginPath()

  const steps = 18
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps
    const wave =
      Math.sin(t * Math.PI) * Math.sin(now / 28 + t * 10) * visual.vibration * 10
    const x = start.x + dx * t + nx * wave
    const y = start.y + dy * t + ny * wave
    if (i === 0) {
      ctx.moveTo(x, y)
    } else {
      ctx.lineTo(x, y)
    }
  }
  ctx.stroke()

  ctx.shadowBlur = 0
  ctx.fillStyle = color
  for (const point of [start, end]) {
    ctx.beginPath()
    ctx.arc(point.x, point.y, harpString.frozen ? 8 : 6, 0, Math.PI * 2)
    ctx.fill()
    if (harpString.frozen) {
      ctx.strokeStyle = '#fff8e1'
      ctx.lineWidth = 2
      ctx.stroke()
    }
  }

  const labelAt = toCanvasPoint(
    ctx,
    midpoint(harpString.start, harpString.end).x,
    midpoint(harpString.start, harpString.end).y,
    mirrored,
  )
  ctx.font = '600 16px Segoe UI, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillStyle = visual.glow > 0.2 ? '#fff8e1' : color
  ctx.fillText(harpString.noteName, labelAt.x, labelAt.y - 14)
  ctx.restore()
}

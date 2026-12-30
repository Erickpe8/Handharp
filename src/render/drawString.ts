import type { HarpString } from '../instrument/string'
import { midpoint } from '../lib/geometry'
import type { CoverMap } from '../lib/viewMap'
import { toCanvasPoint } from './drawHands'

export const STRING_COLORS = [
  '#f0d59a',
  '#8fd3c8',
  '#f0a3c2',
  '#9bb7f0',
  '#d7f0a3',
  '#f0c59b',
] as const

export function stringColor(colorIndex: number): string {
  return STRING_COLORS[colorIndex % STRING_COLORS.length] ?? STRING_COLORS[0]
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
  map: CoverMap,
): void {
  const { harpString } = visual
  const start = toCanvasPoint(map, harpString.start.x, harpString.start.y, mirrored)
  const end = toCanvasPoint(map, harpString.end.x, harpString.end.y, mirrored)
  const color = stringColor(harpString.colorIndex)
  const dx = end.x - start.x
  const dy = end.y - start.y
  const length = Math.hypot(dx, dy) || 1
  const nx = -dy / length
  const ny = dx / length

  ctx.save()
  ctx.lineCap = 'round'
  if (!harpString.frozen) {
    ctx.setLineDash([8, 8])
    ctx.globalAlpha = 0.62
  }
  ctx.shadowColor = color
  ctx.shadowBlur = harpString.frozen ? 12 + visual.glow * 16 : 4
  ctx.strokeStyle = color
  ctx.lineWidth = harpString.frozen ? 3.5 : 3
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

  ctx.setLineDash([])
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
    map,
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

export function drawProgressRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  progress: number,
  color = '#f0d59a',
): void {
  ctx.save()
  ctx.beginPath()
  ctx.arc(x, y, 18, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(244, 239, 230, 0.28)'
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(x, y, 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress)
  ctx.strokeStyle = color
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.restore()
}

export function drawPinchPoint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
): void {
  ctx.save()
  ctx.beginPath()
  ctx.fillStyle = '#fff8e1'
  ctx.shadowColor = '#f0d59a'
  ctx.shadowBlur = 16
  ctx.arc(x, y, 7, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

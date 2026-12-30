import { mirrorX, type Point2 } from './geometry'

export type Size = {
  width: number
  height: number
}

export type CoverMap = {
  source: Size
  dest: Size
  scale: number
  offsetX: number
  offsetY: number
  drawWidth: number
  drawHeight: number
}

export const SQUARE_FRAME: Size = { width: 1, height: 1 }

export function createCoverMap(source: Size, dest: Size): CoverMap {
  const sourceWidth = Math.max(source.width, 1)
  const sourceHeight = Math.max(source.height, 1)
  const destWidth = Math.max(dest.width, 1)
  const destHeight = Math.max(dest.height, 1)
  const scale = Math.max(destWidth / sourceWidth, destHeight / sourceHeight)
  const drawWidth = sourceWidth * scale
  const drawHeight = sourceHeight * scale

  return {
    source: { width: sourceWidth, height: sourceHeight },
    dest: { width: destWidth, height: destHeight },
    scale,
    drawWidth,
    drawHeight,
    offsetX: (destWidth - drawWidth) / 2,
    offsetY: (destHeight - drawHeight) / 2,
  }
}

export function landmarkToCanvas(
  x: number,
  y: number,
  map: CoverMap,
  mirrored: boolean,
): Point2 {
  const canvasX = map.offsetX + x * map.drawWidth
  const canvasY = map.offsetY + y * map.drawHeight
  return {
    x: mirrored ? map.dest.width - canvasX : canvasX,
    y: canvasY,
  }
}

export function imageDistance(
  a: Point2,
  b: Point2,
  frame: Size = SQUARE_FRAME,
): number {
  return Math.hypot((a.x - b.x) * frame.width, (a.y - b.y) * frame.height)
}

export function mirrorNormalizedX(x: number, mirrored: boolean): number {
  return mirrored ? mirrorX(x) : x
}

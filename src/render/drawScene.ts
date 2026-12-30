import type { HarpString } from '../instrument/string'
import type { Point2 } from '../lib/geometry'
import { createCoverMap, type CoverMap, type Size } from '../lib/viewMap'
import type { TrackedHand } from '../vision/types'
import { drawHands, toCanvasPoint } from './drawHands'
import {
  drawPinchPoint,
  drawProgressRing,
  drawString,
  type StringVisual,
} from './drawString'
import type { ParticlePool } from './particles'

export type RingVisual = {
  point: Point2
  progress: number
  color?: string
}

type DrawSceneOptions = {
  video: HTMLVideoElement
  hands: readonly TrackedHand[]
  strings: readonly StringVisual[]
  particles: ParticlePool
  pinchPoints: readonly Point2[]
  rings: readonly RingVisual[]
  flash: number
  mirrored: boolean
  now: number
  dest: Size
}

export function currentCoverMap(video: HTMLVideoElement, dest: Size): CoverMap {
  const source = {
    width: video.videoWidth || dest.width,
    height: video.videoHeight || dest.height,
  }
  return createCoverMap(source, dest)
}

export function drawScene(
  ctx: CanvasRenderingContext2D,
  options: DrawSceneOptions,
): void {
  const map = currentCoverMap(options.video, options.dest)
  ctx.clearRect(0, 0, options.dest.width, options.dest.height)

  if (options.video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
    drawMirroredVideo(ctx, options.video, options.mirrored, map)
  }

  drawHands(ctx, options.hands, { mirrored: options.mirrored, map })

  for (const visual of options.strings) {
    drawString(ctx, visual, options.mirrored, options.now, map)
  }

  for (const point of options.pinchPoints) {
    const canvasPoint = toCanvasPoint(map, point.x, point.y, options.mirrored)
    drawPinchPoint(ctx, canvasPoint.x, canvasPoint.y)
  }

  for (const ring of options.rings) {
    const canvasPoint = toCanvasPoint(map, ring.point.x, ring.point.y, options.mirrored)
    drawProgressRing(ctx, canvasPoint.x, canvasPoint.y, ring.progress, ring.color)
  }

  if (options.flash > 0) {
    ctx.save()
    ctx.fillStyle = `rgba(255, 248, 225, ${0.28 * options.flash})`
    ctx.fillRect(0, 0, options.dest.width, options.dest.height)
    ctx.restore()
  }

  options.particles.draw(ctx)
}

export function toStringVisuals(
  strings: readonly HarpString[],
  vibrations: ReadonlyMap<number, { amplitude: number; glow: number }>,
): StringVisual[] {
  return strings.map((harpString) => {
    const motion = vibrations.get(harpString.id)
    return {
      harpString,
      vibration: motion?.amplitude ?? 0,
      glow: motion?.glow ?? 0,
    }
  })
}

function drawMirroredVideo(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  mirrored: boolean,
  map: CoverMap,
): void {
  ctx.save()
  if (mirrored) {
    ctx.translate(map.dest.width, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(video, map.offsetX, map.offsetY, map.drawWidth, map.drawHeight)
  ctx.restore()
}

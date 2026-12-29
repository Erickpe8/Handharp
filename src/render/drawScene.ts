import type { TrackedHand } from '../vision/types'
import { drawHands } from './drawHands'

type DrawSceneOptions = {
  video: HTMLVideoElement
  hands: readonly TrackedHand[]
  mirrored: boolean
}

export function drawScene(
  ctx: CanvasRenderingContext2D,
  options: DrawSceneOptions,
): void {
  const { canvas } = ctx
  ctx.clearRect(0, 0, canvas.width, canvas.height)

  if (options.video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
    drawMirroredVideo(ctx, options.video, options.mirrored)
  }

  drawHands(ctx, options.hands, { mirrored: options.mirrored })
}

function drawMirroredVideo(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  mirrored: boolean,
): void {
  const { canvas } = ctx
  ctx.save()
  if (mirrored) {
    ctx.translate(canvas.width, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
  ctx.restore()
}

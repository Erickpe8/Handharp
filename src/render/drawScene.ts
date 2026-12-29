import type { HarpString } from '../instrument/string'
import type { TrackedHand } from '../vision/types'
import { drawHands } from './drawHands'
import { drawString, type StringVisual } from './drawString'
import type { ParticlePool } from './particles'

type DrawSceneOptions = {
  video: HTMLVideoElement
  hands: readonly TrackedHand[]
  strings: readonly StringVisual[]
  particles: ParticlePool
  mirrored: boolean
  now: number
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

  for (const visual of options.strings) {
    drawString(ctx, visual, options.mirrored, options.now)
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

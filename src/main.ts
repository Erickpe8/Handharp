import './style.css'
import type { HandLandmarker } from '@mediapipe/tasks-vision'
import { drawScene } from './render/drawScene'
import { createDebugPanel } from './ui/debugPanel'
import { getStartPanel, hidePanel, setStatus } from './ui/startPanel'
import { cameraErrorMessage, startCamera } from './vision/camera'
import { createHandTracker, toTrackedHands } from './vision/handTracker'
import { HandSmoother } from './vision/smoothHands'
import type { TrackedHand } from './vision/types'

const MIRRORED = true

const video = requiredElement<HTMLVideoElement>('#camera')
const canvas = requiredElement<HTMLCanvasElement>('#stage')
const ctx = getCanvasContext(canvas)
const panel = getStartPanel(document)
const debugPanel = createDebugPanel(document)

let tracker: HandLandmarker | undefined
let lastVideoTime = -1
let lastFrameTime = performance.now()
let fps = 0
let hands: TrackedHand[] = []

const smoother = new HandSmoother()

panel.button.addEventListener('click', () => {
  void startExperience()
})

window.addEventListener('resize', resizeCanvas)
window.addEventListener('keydown', (event) => {
  if (event.key === 'd' || event.key === 'D') {
    debugPanel.toggle()
  }
})

async function startExperience(): Promise<void> {
  panel.button.disabled = true
  setStatus(panel.status, 'Pidiendo cámara y cargando el detector de manos…')

  try {
    await startCamera(video)
    tracker = await createHandTracker()
    resizeCanvas()
    hidePanel(panel.panel)
    requestAnimationFrame(loop)
  } catch (error) {
    panel.button.disabled = false
    setStatus(panel.status, cameraErrorMessage(error), true)
  }
}

function loop(now: number): void {
  resizeCanvas()
  updateFps(now)

  try {
    if (tracker && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      if (video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime
        const result = tracker.detectForVideo(video, now)
        hands = smoother.apply(toTrackedHands(result))
      }
    }

    drawScene(ctx, { video, hands, mirrored: MIRRORED })
    debugPanel.render({
      fps,
      hands: hands.length,
    })
  } catch (error) {
    console.error(error)
  }

  requestAnimationFrame(loop)
}

function updateFps(now: number): void {
  const delta = now - lastFrameTime
  lastFrameTime = now
  if (delta > 0) {
    const instant = 1000 / delta
    fps = fps === 0 ? instant : fps * 0.9 + instant * 0.1
  }
}

function resizeCanvas(): void {
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }
}

function requiredElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector)
  if (!element) {
    throw new Error(`Missing element: ${selector}`)
  }
  return element
}

function getCanvasContext(target: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = target.getContext('2d')
  if (!context) {
    throw new Error('Canvas 2D is not available.')
  }
  return context
}

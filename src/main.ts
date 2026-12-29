import './style.css'
import type { HandLandmarker } from '@mediapipe/tasks-vision'
import { createAudioEngine } from './audio/engine'
import {
  collectFingerTips,
  createStringsFromPinches,
  detectPlucks,
  freezeStrings,
  PluckGate,
  schedulePlucks,
  type HarpString,
} from './instrument'
import { mirrorX, type Point2 } from './lib/geometry'
import { drawScene, ParticlePool, STRING_COLORS, toStringVisuals } from './render'
import { createDebugPanel } from './ui/debugPanel'
import { createPlayControls } from './ui/controls'
import { getStartPanel, hidePanel, setStatus } from './ui/startPanel'
import { cameraErrorMessage, startCamera } from './vision/camera'
import { createHandTracker, toTrackedHands } from './vision/handTracker'
import { PinchDetector } from './vision/pinch'
import { HandSmoother } from './vision/smoothHands'
import type { PinchState, TrackedHand } from './vision/types'

const MIRRORED = true
const SOUNDING_MS = 280

const video = requiredElement<HTMLVideoElement>('#camera')
const canvas = requiredElement<HTMLCanvasElement>('#stage')
const ctx = getCanvasContext(canvas)
const panel = getStartPanel(document)
const debugPanel = createDebugPanel(document)
const controls = createPlayControls(document)
const audio = createAudioEngine()
const particles = new ParticlePool()

let tracker: HandLandmarker | undefined
let lastVideoTime = -1
let lastFrameTime = performance.now()
let lastDetectTime = performance.now()
let fps = 0
let hands: TrackedHand[] = []
let pinches: PinchState[] = []
let strings: HarpString[] = []
let frozen = false
const previousTips = new Map<string, Point2>()
const vibrations = new Map<number, { amplitude: number; glow: number }>()
const soundingUntil = new Map<number, number>()
const smoother = new HandSmoother()
const pinchDetector = new PinchDetector()
const pluckGate = new PluckGate()

panel.button.addEventListener('click', () => {
  void startExperience()
})

controls.freezeButton.addEventListener('click', () => {
  toggleFreeze()
})
controls.muteButton.addEventListener('click', () => {
  audio.mute(!audio.isMuted())
  controls.setMuted(audio.isMuted())
})
controls.volume.addEventListener('input', () => {
  audio.setVolume(Number(controls.volume.value))
})

window.addEventListener('resize', resizeCanvas)
window.addEventListener('keydown', (event) => {
  if (event.key === 'd' || event.key === 'D') {
    debugPanel.toggle()
  }
  if (event.code === 'Space') {
    event.preventDefault()
    toggleFreeze()
  }
})

async function startExperience(): Promise<void> {
  panel.button.disabled = true
  setStatus(panel.status, 'Pidiendo cámara y cargando el detector de manos…')

  try {
    await audio.start()
    await startCamera(video)
    tracker = await createHandTracker()
    resizeCanvas()
    hidePanel(panel.panel)
    controls.show()
    requestAnimationFrame(loop)
  } catch (error) {
    panel.button.disabled = false
    setStatus(panel.status, cameraErrorMessage(error), true)
  }
}

function loop(now: number): void {
  resizeCanvas()
  const dtSeconds = Math.max((now - lastFrameTime) / 1000, 1 / 120)
  updateFps(now)
  decayMotion(dtSeconds)
  particles.update(dtSeconds)

  try {
    if (tracker && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      if (video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime
        const dtDetect = Math.max((now - lastDetectTime) / 1000, 1 / 120)
        lastDetectTime = now
        updateTracking(now, dtDetect)
      }
    }

    drawScene(ctx, {
      video,
      hands,
      strings: toStringVisuals(markSounding(strings, now), vibrations),
      particles,
      mirrored: MIRRORED,
      now,
    })
    debugPanel.render({
      fps,
      hands: hands.length,
      latencyMs: audio.estimateLatencyMs(),
      strings: markSounding(strings, now).map((item) => ({
        id: item.id,
        finger: item.finger,
        length: item.normalizedLength,
        note: item.noteName,
        frequency: item.frequency,
        sounding: item.sounding,
        frozen: item.frozen,
      })),
    })
  } catch (error) {
    console.error(error)
  }

  requestAnimationFrame(loop)
}

function updateTracking(now: number, dtSeconds: number): void {
  if (!tracker) {
    return
  }

  const result = tracker.detectForVideo(video, now)
  hands = smoother.apply(toTrackedHands(result))
  pinches = pinchDetector.update(hands)

  if (!frozen) {
    strings = createStringsFromPinches(pinches, hands, strings)
  }

  const tips = collectFingerTips(hands)
  const plucks = detectPlucks(
    strings,
    tips,
    previousTips,
    pinches,
    pluckGate,
    now,
    dtSeconds,
  )
  playPlucks(schedulePlucks(plucks), now)

  previousTips.clear()
  for (const tip of tips) {
    previousTips.set(tip.id, tip.point)
  }
}

function playPlucks(plucks: ReturnType<typeof schedulePlucks>, now: number): void {
  for (const pluck of plucks) {
    const harpString = strings.find((item) => item.id === pluck.stringId)
    if (!harpString) {
      continue
    }
    audio.playNote(harpString.frequency, pluck.velocity, pluck.delaySeconds)
    soundingUntil.set(harpString.id, now + SOUNDING_MS)
    vibrations.set(harpString.id, { amplitude: 1, glow: 1 })
    const canvasPoint = toCanvasPoint(pluck.point)
    particles.burst(canvasPoint.x, canvasPoint.y, STRING_COLORS[harpString.id])
  }
}

function toggleFreeze(): void {
  if (frozen) {
    frozen = false
    strings = []
    controls.setFrozen(false)
    return
  }

  if (strings.length === 0) {
    return
  }

  frozen = true
  strings = freezeStrings(strings)
  controls.setFrozen(true)
}

function markSounding(current: readonly HarpString[], now: number): HarpString[] {
  return current.map((item) => ({
    ...item,
    sounding: (soundingUntil.get(item.id) ?? 0) > now,
  }))
}

function decayMotion(dtSeconds: number): void {
  for (const [id, motion] of vibrations) {
    const amplitude = Math.max(0, motion.amplitude - dtSeconds / 0.8)
    const glow = Math.max(0, motion.glow - dtSeconds / 0.45)
    if (amplitude === 0 && glow === 0) {
      vibrations.delete(id)
    } else {
      vibrations.set(id, { amplitude, glow })
    }
  }
}

function toCanvasPoint(point: Point2): Point2 {
  const x = MIRRORED ? mirrorX(point.x) : point.x
  return {
    x: x * canvas.width,
    y: point.y * canvas.height,
  }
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

import './style.css'
import type { HandLandmarker } from '@mediapipe/tasks-vision'
import { createAudioEngine } from './audio/engine'
import {
  collectFingerTips,
  detectPlucks,
  PluckGate,
  schedulePlucks,
  StringSession,
  type HarpString,
} from './instrument'
import { type Point2 } from './lib/geometry'
import { type Size } from './lib/viewMap'
import {
  currentCoverMap,
  drawScene,
  ParticlePool,
  stringColor,
  toStringVisuals,
} from './render'
import { toCanvasPoint } from './render/drawHands'
import {
  createDebugPanel,
  createFloatingHints,
  createGestureGuide,
  createPrivacyNotice,
  createStartScreen,
} from './ui'
import { cameraErrorMessage, startCamera } from './vision/camera'
import { HandHold, HandStabilizer } from './vision/handIdentity'
import { createHandTracker, toTrackedHands } from './vision/handTracker'
import { PinchDetector } from './vision/pinch'
import { HandSmoother } from './vision/smoothHands'
import type { PinchState, TrackedHand } from './vision/types'

const MIRRORED = true
const SOUNDING_MS = 280
const GUIDE_MS = 7000
const FLASH_MS = 220
const VOLUME_STEP = 0.08
const DEFAULT_VOLUME = 0.8

const video = requiredElement<HTMLVideoElement>('#camera')
const canvas = requiredElement<HTMLCanvasElement>('#stage')
const stageWrap = requiredElement<HTMLElement>('.stage-wrap')
const app = requiredElement<HTMLElement>('#app')
const ctx = getCanvasContext(canvas)
const startScreen = createStartScreen(app)
const privacyNotice = createPrivacyNotice(app)
const gestureGuide = createGestureGuide(app)
const floatingHints = createFloatingHints(app)
const debugPanel = createDebugPanel(app)
const audio = createAudioEngine()
const particles = new ParticlePool()

let tracker: HandLandmarker | undefined
let lastVideoTime = -1
let lastFrameTime = performance.now()
let lastDetectTime = performance.now()
let fps = 0
let dest: Size = { width: 1, height: 1 }
let hands: TrackedHand[] = []
let pinches: PinchState[] = []
let strings: HarpString[] = []
let pinchPoints: Point2[] = []
let palmProgress = 0
let palmPoint: Point2 | null = null
let flashUntil = 0
let guideUntil = 0
const previousTips = new Map<string, Point2>()
const vibrations = new Map<number, { amplitude: number; glow: number }>()
const soundingUntil = new Map<number, number>()
const smoother = new HandSmoother()
const pinchDetector = new PinchDetector()
const handStabilizer = new HandStabilizer()
const handHold = new HandHold(2)
const pluckGate = new PluckGate()
const stringSession = new StringSession()

audio.setVolume(DEFAULT_VOLUME)
privacyNotice.hide()
floatingHints.hide()

startScreen.button.addEventListener('click', () => {
  void startExperience()
})

const resizeObserver = new ResizeObserver(() => {
  resizeCanvas()
})
resizeObserver.observe(stageWrap)
window.addEventListener('orientationchange', resizeCanvas)

window.addEventListener('keydown', (event) => {
  if (event.key === 'd' || event.key === 'D') {
    debugPanel.toggle()
  }
  if (event.key === 'm' || event.key === 'M') {
    audio.mute(!audio.isMuted())
    if (tracker) {
      floatingHints.show(audio.isMuted() ? 'Silencio' : 'Sonido activado')
    }
  }
  if (event.key === 'ArrowUp') {
    event.preventDefault()
    audio.setVolume(audio.getVolume() + VOLUME_STEP)
    if (tracker) {
      floatingHints.show(`Volumen ${Math.round(audio.getVolume() * 100)}%`)
    }
  }
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    audio.setVolume(audio.getVolume() - VOLUME_STEP)
    if (tracker) {
      floatingHints.show(`Volumen ${Math.round(audio.getVolume() * 100)}%`)
    }
  }
})

resizeCanvas()

async function startExperience(): Promise<void> {
  startScreen.update({
    busy: true,
    message: 'Pidiendo cámara y cargando el detector de manos…',
  })
  startScreen.cameraError.hide()

  try {
    await audio.start()
    await startCamera(video)
    tracker = await createHandTracker()
    resizeCanvas()
    startScreen.hide()
    privacyNotice.show()
    floatingHints.show()
    showGuide()
    requestAnimationFrame(loop)
  } catch (error) {
    startScreen.update({ busy: false, message: '' })
    startScreen.cameraError.show(cameraErrorMessage(error))
  }
}

function loop(now: number): void {
  const dtSeconds = Math.max((now - lastFrameTime) / 1000, 1 / 120)
  updateFps(now)
  decayMotion(dtSeconds)
  particles.update(dtSeconds)
  updateGuide(now)

  try {
    if (tracker && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      if (video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime
        const dtDetect = Math.max((now - lastDetectTime) / 1000, 1 / 120)
        lastDetectTime = now
        updateTracking(now, dtDetect)
      }
    }

    const rings = [
      ...strings
        .filter((item) => !item.frozen && item.freezeProgress > 0)
        .flatMap((item) => [
          { point: item.start, progress: item.freezeProgress },
          { point: item.end, progress: item.freezeProgress },
        ]),
      ...(palmPoint && palmProgress > 0
        ? [{ point: palmPoint, progress: palmProgress, color: '#f0a3a3' }]
        : []),
    ]

    drawScene(ctx, {
      video,
      hands,
      strings: toStringVisuals(markSounding(strings, now), vibrations),
      particles,
      pinchPoints,
      rings,
      flash: Math.max(0, (flashUntil - now) / FLASH_MS),
      mirrored: MIRRORED,
      now,
      dest,
    })
    debugPanel.update({
      fps,
      hands: hands.length,
      latencyMs: audio.estimateLatencyMs(),
      pinches: pinchDetector.getDebug(),
      palmProgress,
      strings: markSounding(strings, now).map((item) => ({
        id: item.id,
        length: item.normalizedLength,
        note: item.noteName,
        frequency: item.frequency,
        sounding: item.sounding,
        frozen: item.frozen,
        freezeProgress: item.freezeProgress,
      })),
    })
    floatingHints.update({
      notes: markSounding(strings, now).map((item) => ({
        id: item.id,
        note: item.noteName,
        colorIndex: item.colorIndex,
        sounding: item.sounding,
        frozen: item.frozen,
      })),
      muted: audio.isMuted(),
      volume: audio.getVolume(),
      playing: true,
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
  const stable = handStabilizer.apply(toTrackedHands(result))
  hands = smoother.apply(handHold.apply(stable))
  pinches = pinchDetector.update(hands, frameSize())

  const snapshot = stringSession.update({
    pinches,
    hands,
    frame: frameSize(),
    now,
  })
  strings = snapshot.strings
  pinchPoints = snapshot.pinchPoints
  palmProgress = snapshot.palmClear?.progress ?? 0
  palmPoint = snapshot.palmClear?.point ?? null

  if (snapshot.freezeCompleted.length > 0) {
    flashUntil = now + FLASH_MS
    audio.playConfirm()
    floatingHints.show('Cuerda fijada')
  }
  if (snapshot.clearedAll) {
    flashUntil = now + FLASH_MS
    floatingHints.show('Cuerdas borradas')
  }

  const tips = collectFingerTips(hands)
  const plucks = detectPlucks(strings, tips, previousTips, pluckGate, now, dtSeconds)
  playPlucks(schedulePlucks(plucks), now)

  previousTips.clear()
  for (const tip of tips) {
    previousTips.set(tip.id, tip.point)
  }
}

function playPlucks(plucks: ReturnType<typeof schedulePlucks>, now: number): void {
  const map = currentCoverMap(video, dest)
  for (const pluck of plucks) {
    const harpString = strings.find((item) => item.id === pluck.stringId)
    if (!harpString) {
      continue
    }
    audio.playNote(harpString.frequency, pluck.velocity, pluck.delaySeconds)
    soundingUntil.set(harpString.id, now + SOUNDING_MS)
    vibrations.set(harpString.id, { amplitude: 1, glow: 1 })
    const canvasPoint = toCanvasPoint(map, pluck.point.x, pluck.point.y, MIRRORED)
    particles.burst(canvasPoint.x, canvasPoint.y, stringColor(harpString.colorIndex))
  }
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

function frameSize(): Size {
  return {
    width: video.videoWidth || dest.width,
    height: video.videoHeight || dest.height,
  }
}

function showGuide(): void {
  gestureGuide.show()
  guideUntil = performance.now() + GUIDE_MS
}

function updateGuide(now: number): void {
  if (guideUntil > 0 && now >= guideUntil) {
    gestureGuide.hide()
    guideUntil = 0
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
  const width = Math.max(stageWrap.clientWidth, 1)
  const height = Math.max(stageWrap.clientHeight, 1)
  const dpr = Math.max(window.devicePixelRatio || 1, 1)
  dest = { width, height }
  const pixelWidth = Math.round(width * dpr)
  const pixelHeight = Math.round(height * dpr)
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth
    canvas.height = pixelHeight
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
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

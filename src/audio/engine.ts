import * as Tone from 'tone'

export type AudioEngine = {
  start: () => Promise<void>
  playNote: (frequencyHz: number, velocity: number, delaySeconds?: number) => void
  playConfirm: () => void
  setVolume: (value: number) => void
  getVolume: () => number
  mute: (muted: boolean) => void
  isMuted: () => boolean
  estimateLatencyMs: () => number
  stopAll: () => void
}

const VOICE_COUNT = 12

export function createAudioEngine(): AudioEngine {
  let started = false
  let muted = false
  let volume = 0.8
  let nextVoice = 0

  const output = new Tone.Volume(0)
  const limiter = new Tone.Limiter(-1)
  const reverb = new Tone.Reverb({ decay: 1.6, wet: 0.2 })
  const voices = Array.from(
    { length: VOICE_COUNT },
    () =>
      new Tone.PluckSynth({
        attackNoise: 1.1,
        dampening: 3800,
        resonance: 0.92,
      }),
  )

  for (const voice of voices) {
    voice.connect(reverb)
  }
  reverb.connect(limiter)
  limiter.connect(output)
  output.toDestination()

  function applyVolume(): void {
    output.mute = muted
    output.volume.value = Tone.gainToDb(Math.max(volume, 0.0001))
  }

  return {
    async start() {
      if (started) {
        return
      }
      await Tone.start()
      Tone.getContext().lookAhead = 0.01
      await reverb.ready
      applyVolume()
      started = true
    },
    playNote(frequencyHz, velocity, delaySeconds = 0) {
      if (!started || muted) {
        return
      }
      const voice = voices[nextVoice]
      nextVoice = (nextVoice + 1) % voices.length
      if (!voice) {
        return
      }
      voice.volume.value = Tone.gainToDb(Math.min(1, Math.max(0.08, velocity)))
      const time = Tone.now() + Math.max(delaySeconds, 0)
      voice.triggerAttack(frequencyHz, time)
    },
    playConfirm() {
      if (!started || muted) {
        return
      }
      const voice = voices[nextVoice]
      nextVoice = (nextVoice + 1) % voices.length
      if (!voice) {
        return
      }
      voice.volume.value = Tone.gainToDb(0.18)
      voice.triggerAttack(880, Tone.now())
    },
    setVolume(value) {
      volume = Math.min(1, Math.max(0, value))
      applyVolume()
    },
    getVolume() {
      return volume
    },
    mute(nextMuted) {
      muted = nextMuted
      applyVolume()
    },
    isMuted() {
      return muted
    },
    estimateLatencyMs() {
      const context = Tone.getContext()
      const raw = context.rawContext
      const baseLatency =
        'baseLatency' in raw && typeof raw.baseLatency === 'number'
          ? raw.baseLatency
          : 0
      const outputLatency =
        'outputLatency' in raw && typeof raw.outputLatency === 'number'
          ? raw.outputLatency
          : 0
      return (context.lookAhead + baseLatency + outputLatency) * 1000
    },
    stopAll() {
      for (const voice of voices) {
        voice.triggerRelease(Tone.now())
      }
    },
  }
}

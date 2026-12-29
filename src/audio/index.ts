/** Audio synth and distance-to-note mapping. Playback arrives in v0.2.0. */
export type ScaleName = 'a-minor-pentatonic'

export type AudioEngine = {
  start: () => Promise<void>
  setVolume: (value: number) => void
  play: (frequencyHz: number) => void
  stopAll: () => void
}

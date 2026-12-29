export type ScaleNote = {
  name: string
  midi: number
  frequency: number
}

export type Scale = {
  id: string
  notes: readonly ScaleNote[]
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

export function midiToFrequency(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12)
}

export function midiToName(midi: number): string {
  const name = NOTE_NAMES[midi % 12]
  const octave = Math.floor(midi / 12) - 1
  return `${name ?? 'A'}${octave}`
}

export function frequencyToNoteName(frequency: number): string {
  const midi = Math.round(69 + 12 * Math.log2(frequency / 440))
  return midiToName(midi)
}

function note(midi: number): ScaleNote {
  return {
    name: midiToName(midi),
    midi,
    frequency: midiToFrequency(midi),
  }
}

export const A_MINOR_PENTATONIC: Scale = {
  id: 'a-minor-pentatonic',
  notes: [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81].map(note),
}

export const DEFAULT_SCALE = A_MINOR_PENTATONIC

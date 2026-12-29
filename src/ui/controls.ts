export type PlayControls = {
  root: HTMLElement
  freezeButton: HTMLButtonElement
  muteButton: HTMLButtonElement
  volume: HTMLInputElement
  show: () => void
  setFrozen: (frozen: boolean) => void
  setMuted: (muted: boolean) => void
}

export function createPlayControls(root: ParentNode): PlayControls {
  const controls = root.querySelector<HTMLElement>('#play-controls')
  const freezeButton = root.querySelector<HTMLButtonElement>('#freeze-button')
  const muteButton = root.querySelector<HTMLButtonElement>('#mute-button')
  const volume = root.querySelector<HTMLInputElement>('#volume')

  if (!controls || !freezeButton || !muteButton || !volume) {
    throw new Error('Play controls markup is missing.')
  }

  return {
    root: controls,
    freezeButton,
    muteButton,
    volume,
    show() {
      controls.classList.remove('is-hidden')
    },
    setFrozen(frozen) {
      freezeButton.textContent = frozen ? 'Soltar cuerdas' : 'Fijar cuerdas'
      freezeButton.setAttribute('aria-pressed', frozen ? 'true' : 'false')
    },
    setMuted(muted) {
      muteButton.textContent = muted ? 'Activar sonido' : 'Silencio'
      muteButton.setAttribute('aria-pressed', muted ? 'true' : 'false')
    },
  }
}

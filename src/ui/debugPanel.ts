export type DebugStringRow = {
  id: number
  finger: string
  length: number
  note: string
  frequency: number
  sounding: boolean
  frozen: boolean
}

export type DebugSnapshot = {
  fps: number
  hands: number
  latencyMs: number
  strings: readonly DebugStringRow[]
}

export type DebugPanel = {
  toggle: () => void
  render: (snapshot: DebugSnapshot) => void
}

export function createDebugPanel(root: ParentNode): DebugPanel {
  const panel = root.querySelector<HTMLElement>('#debug-panel')
  if (!panel) {
    throw new Error('Debug panel markup is missing.')
  }

  let visible = false

  return {
    toggle() {
      visible = !visible
      panel.classList.toggle('is-hidden', !visible)
    },
    render(snapshot) {
      if (!visible) {
        return
      }

      const rows = snapshot.strings.map(
        (item) =>
          `#${item.id} ${item.finger} len:${item.length.toFixed(3)} ${item.note} ${item.frequency.toFixed(1)}Hz ${item.sounding ? 'sonando' : 'quieta'} ${item.frozen ? 'fija' : 'libre'}`,
      )

      panel.textContent = [
        `FPS: ${snapshot.fps.toFixed(0)}`,
        `Hands: ${snapshot.hands}`,
        `Latency: ${snapshot.latencyMs.toFixed(1)} ms`,
        ...(rows.length > 0 ? rows : ['No strings']),
      ].join('\n')
    },
  }
}

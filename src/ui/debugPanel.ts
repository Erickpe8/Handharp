export type DebugSnapshot = {
  fps: number
  hands: number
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

      panel.textContent = [
        `FPS: ${snapshot.fps.toFixed(0)}`,
        `Hands: ${snapshot.hands}`,
      ].join('\n')
    },
  }
}

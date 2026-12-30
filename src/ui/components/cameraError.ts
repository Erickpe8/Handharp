export type CameraError = {
  element: HTMLElement
  show: (message: string) => void
  hide: () => void
  update: (message: string) => void
}

export function createCameraError(root: HTMLElement): CameraError {
  const element = document.createElement('div')
  element.id = 'camera-error'
  element.className =
    'hidden rounded-base bg-danger-soft p-3 text-sm text-fg-danger-strong'
  element.setAttribute('role', 'alert')
  root.append(element)

  const setMessage = (message: string): void => {
    element.replaceChildren()
    const title = document.createElement('span')
    title.className = 'font-medium'
    title.textContent = 'No se pudo usar la cámara. '
    element.append(title, document.createTextNode(message))
  }

  return {
    element,
    show(message) {
      setMessage(message)
      element.classList.remove('hidden')
    },
    hide() {
      element.classList.add('hidden')
      element.textContent = ''
    },
    update: setMessage,
  }
}

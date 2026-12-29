export type StartPanel = {
  button: HTMLButtonElement
  panel: HTMLElement
  status: HTMLElement
}

export function getStartPanel(root: ParentNode): StartPanel {
  const button = root.querySelector<HTMLButtonElement>('#start-button')
  const panel = root.querySelector<HTMLElement>('#start-panel')
  const status = root.querySelector<HTMLElement>('#status')

  if (!button || !panel || !status) {
    throw new Error('Start panel markup is missing.')
  }

  return { button, panel, status }
}

export function setStatus(status: HTMLElement, message: string, isError = false): void {
  status.textContent = message
  status.classList.toggle('is-error', isError)
}

export function hidePanel(panel: HTMLElement): void {
  panel.classList.add('is-hidden')
}

import { createCameraError, type CameraError } from './cameraError'

export type StartScreenState = {
  busy?: boolean
  message?: string
}

export type StartScreen = {
  element: HTMLElement
  button: HTMLButtonElement
  cameraError: CameraError
  show: () => void
  hide: () => void
  update: (state: StartScreenState) => void
}

export function createStartScreen(root: HTMLElement): StartScreen {
  const element = document.createElement('section')
  element.id = 'start-screen'
  element.className =
    'absolute inset-0 z-30 grid place-items-center bg-neutral-primary/70 p-4'

  const card = document.createElement('div')
  card.className =
    'block w-full max-w-md rounded-base border border-default bg-neutral-primary-soft p-6 shadow-xs'

  const title = document.createElement('h1')
  title.className = 'mb-3 text-2xl font-semibold leading-8 tracking-tight text-heading'
  title.textContent = 'Handharp'

  const description = document.createElement('p')
  description.className = 'mb-4 text-body'
  description.textContent =
    'Arpa virtual que se toca en el aire con las manos frente a la cámara.'

  const privacy = document.createElement('p')
  privacy.className = 'mb-6 text-sm text-body'
  privacy.textContent =
    'El video se procesa solo en tu navegador y nunca sale del equipo.'

  const button = document.createElement('button')
  button.id = 'start-button'
  button.type = 'button'
  button.className =
    'mb-4 box-border rounded-base border border-transparent bg-brand px-4 py-2.5 text-sm font-medium leading-5 text-neutral-primary shadow-xs hover:bg-brand-strong focus:outline-none focus:ring-4 focus:ring-brand-medium disabled:cursor-wait disabled:opacity-65'
  button.textContent = 'Empezar'

  const status = document.createElement('p')
  status.id = 'start-status'
  status.className = 'mb-3 min-h-5 text-sm text-body'
  status.setAttribute('role', 'status')

  const links = document.createElement('p')
  links.className = 'm-0 flex gap-4 text-sm'
  links.append(
    createLink('https://github.com/Erickpe8/Handharp', 'GitHub'),
    createLink('https://github.com/sponsors/Erickpe8', 'Sponsors'),
  )

  card.append(title, description, privacy, button, status)
  const cameraError = createCameraError(card)
  card.append(links)
  element.append(card)
  root.append(element)

  return {
    element,
    button,
    cameraError,
    show() {
      element.classList.remove('hidden')
    },
    hide() {
      element.classList.add('hidden')
    },
    update(state) {
      if (state.busy !== undefined) {
        button.disabled = state.busy
      }
      if (state.message !== undefined) {
        status.textContent = state.message
      }
    },
  }
}

function createLink(href: string, label: string): HTMLAnchorElement {
  const link = document.createElement('a')
  link.href = href
  link.rel = 'noreferrer'
  link.className = 'text-fg-brand hover:underline'
  link.textContent = label
  return link
}

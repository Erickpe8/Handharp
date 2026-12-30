import { Modal } from 'flowbite'
import type { ModalInterface } from 'flowbite'

export type GestureGuide = {
  element: HTMLElement
  show: () => void
  hide: () => void
  update: (text: string) => void
}

const DEFAULT_TEXT =
  'Junta el pulgar con otro dedo y ábrelos para crear una cuerda. Quédate quieto 1,5 s para fijarla. Tócala para que suene. Palma abierta para borrar todo.'

export function createGestureGuide(root: HTMLElement): GestureGuide {
  const element = document.createElement('div')
  element.id = 'gesture-guide'
  element.tabIndex = -1
  element.setAttribute('aria-hidden', 'true')
  element.className =
    'pointer-events-none fixed inset-x-0 bottom-0 z-20 hidden h-auto max-h-full w-full overflow-hidden p-3 pb-16 sm:p-4 sm:pb-16'

  const frame = document.createElement('div')
  frame.className = 'relative mx-auto w-full max-w-xl'

  const panel = document.createElement('div')
  panel.className =
    'relative rounded-base border border-default bg-neutral-primary-soft p-4 shadow-sm'

  const title = document.createElement('h2')
  title.className = 'mb-2 text-base font-medium text-heading'
  title.textContent = 'Cómo tocar'

  const body = document.createElement('p')
  body.className = 'm-0 text-sm leading-relaxed text-body'
  body.textContent = DEFAULT_TEXT

  panel.append(title, body)
  frame.append(panel)
  element.append(frame)
  root.append(element)

  const modal: ModalInterface = new Modal(element, {
    placement: 'bottom-center',
    backdrop: 'static',
    backdropClasses: 'hidden',
    closable: false,
  })

  return {
    element,
    show() {
      modal.show()
    },
    hide() {
      modal.hide()
    },
    update(text) {
      body.textContent = text
    },
  }
}

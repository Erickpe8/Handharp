export type PrivacyNotice = {
  element: HTMLElement
  show: () => void
  hide: () => void
  update: (text: string) => void
}

const DEFAULT_TEXT =
  'El video de la cámara se procesa solo en tu navegador y nunca sale del equipo.'

export function createPrivacyNotice(root: HTMLElement): PrivacyNotice {
  const element = document.createElement('header')
  element.id = 'privacy-notice'
  element.className =
    'pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-2 p-3 sm:p-4'

  const brand = document.createElement('p')
  brand.className = 'm-0 text-sm font-semibold tracking-wide text-heading'
  brand.textContent = 'Handharp'

  const text = document.createElement('p')
  text.className = 'm-0 max-w-[min(28rem,62vw)] text-right text-xs text-body sm:text-sm'
  text.textContent = DEFAULT_TEXT

  element.append(brand, text)
  root.append(element)

  return {
    element,
    show() {
      element.classList.remove('hidden')
    },
    hide() {
      element.classList.add('hidden')
    },
    update(nextText) {
      text.textContent = nextText
    },
  }
}

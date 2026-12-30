import { stringColor } from '../../render'
import { createBadge, type Badge } from './badge'

export type NoteHint = {
  id: number
  note: string
  colorIndex: number
  sounding: boolean
  frozen: boolean
}

export type FloatingHintsState = {
  notes: readonly NoteHint[]
  muted: boolean
  volume: number
  playing: boolean
}

export type FloatingHints = {
  element: HTMLElement
  show: (message?: string) => void
  hide: () => void
  update: (state: FloatingHintsState) => void
}

export function createFloatingHints(root: HTMLElement): FloatingHints {
  const element = document.createElement('div')
  element.id = 'floating-hints'
  element.className = 'pointer-events-none'

  const toast = document.createElement('div')
  toast.id = 'hint-toast'
  toast.className =
    'absolute bottom-3 left-1/2 hidden w-[min(20rem,calc(100vw-1.5rem))] -translate-x-1/2 items-center rounded-base border border-default bg-neutral-primary-soft p-3 text-sm text-body shadow-xs'
  toast.setAttribute('role', 'alert')

  const toastText = document.createElement('div')
  toastText.className = 'text-sm'
  toast.append(toastText)

  const badges = document.createElement('div')
  badges.className =
    'absolute top-12 left-1/2 flex max-w-[min(40rem,94vw)] -translate-x-1/2 flex-wrap items-center justify-center gap-1.5'

  const statusBadge = createBadge('Listo', 'neutral')
  const muteBadge = createBadge('Sonido', 'success')
  const volumeBadge = createBadge('Vol 80%', 'brand')
  badges.append(statusBadge.element, muteBadge.element, volumeBadge.element)

  const noteHost = document.createElement('div')
  noteHost.className =
    'absolute top-20 left-1/2 flex max-w-[min(40rem,94vw)] -translate-x-1/2 flex-wrap items-center justify-center gap-1.5'

  element.append(toast, badges, noteHost)
  root.append(element)

  let hideToastAt = 0
  const noteBadges = new Map<number, Badge>()

  const hideToast = (): void => {
    toast.classList.add('hidden')
    toast.classList.remove('flex')
    hideToastAt = 0
  }

  return {
    element,
    show(message) {
      if (message) {
        toastText.textContent = message
        toast.classList.remove('hidden')
        toast.classList.add('flex')
        hideToastAt = performance.now() + 2200
      }
      element.classList.remove('hidden')
    },
    hide() {
      hideToast()
      element.classList.add('hidden')
    },
    update(state) {
      if (hideToastAt > 0 && performance.now() >= hideToastAt) {
        hideToast()
      }

      statusBadge.update(
        state.playing ? 'Tocando' : 'En espera',
        state.playing ? 'success' : 'neutral',
      )
      muteBadge.update(
        state.muted ? 'Silencio' : 'Sonido',
        state.muted ? 'warning' : 'success',
      )
      volumeBadge.update(`Vol ${Math.round(state.volume * 100)}%`, 'brand')

      const visible = state.playing ? state.notes.filter((item) => item.frozen) : []
      const seen = new Set<number>()

      for (const note of visible) {
        seen.add(note.id)
        let badge = noteBadges.get(note.id)
        if (!badge) {
          badge = createBadge(note.note, note.sounding ? 'brand' : 'neutral')
          noteBadges.set(note.id, badge)
          noteHost.append(badge.element)
        }
        badge.update(note.note, note.sounding ? 'brand' : 'neutral')
        badge.element.style.borderColor = stringColor(note.colorIndex)
        badge.element.style.borderWidth = '1px'
        badge.element.style.borderStyle = 'solid'
        badge.show()
      }

      for (const [id, badge] of noteBadges) {
        if (!seen.has(id)) {
          badge.element.remove()
          noteBadges.delete(id)
        }
      }
    },
  }
}

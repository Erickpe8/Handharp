export type BadgeTone = 'brand' | 'neutral' | 'success' | 'warning' | 'danger'

export type Badge = {
  element: HTMLSpanElement
  show: () => void
  hide: () => void
  update: (text: string, tone?: BadgeTone) => void
}

const TONE_CLASS: Record<BadgeTone, string> = {
  brand: 'bg-brand-softer text-fg-brand-strong',
  neutral: 'bg-neutral-secondary-medium text-heading',
  success: 'bg-success-soft text-fg-success-strong',
  warning: 'bg-warning-soft text-fg-warning',
  danger: 'bg-danger-soft text-fg-danger-strong',
}

export function createBadge(text: string, tone: BadgeTone = 'brand'): Badge {
  const element = document.createElement('span')
  element.className = badgeClass(tone)
  element.textContent = text

  return {
    element,
    show() {
      element.classList.remove('hidden')
    },
    hide() {
      element.classList.add('hidden')
    },
    update(nextText, nextTone = tone) {
      tone = nextTone
      element.className = badgeClass(tone)
      element.textContent = nextText
    },
  }
}

function badgeClass(tone: BadgeTone): string {
  return `${TONE_CLASS[tone]} inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium`
}

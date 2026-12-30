import type { PinchHandDebug } from '../../vision/pinch'
import { createBadge, type Badge } from './badge'

export type DebugStringRow = {
  id: number
  length: number
  note: string
  frequency: number
  sounding: boolean
  frozen: boolean
  freezeProgress: number
}

export type DebugSnapshot = {
  fps: number
  hands: number
  latencyMs: number
  strings: readonly DebugStringRow[]
  pinches: readonly PinchHandDebug[]
  palmProgress: number
}

export type DebugPanel = {
  element: HTMLElement
  show: () => void
  hide: () => void
  toggle: () => void
  update: (snapshot: DebugSnapshot) => void
}

function sideLabel(handedness: PinchHandDebug['handedness']): string {
  return handedness === 'Left' ? 'Izq' : 'Der'
}

export function createDebugPanel(root: HTMLElement): DebugPanel {
  const element = document.createElement('aside')
  element.id = 'debug-panel'
  element.className =
    'absolute top-16 left-3 z-20 hidden max-h-[min(38vh,16rem)] w-[min(44vw,20rem)] overflow-hidden rounded-base border border-default bg-neutral-primary-soft p-3 shadow-xs'
  element.setAttribute('aria-live', 'polite')

  const badges = document.createElement('div')
  badges.className = 'mb-2 flex flex-wrap gap-1.5'
  const fpsBadge: Badge = createBadge('FPS 0', 'brand')
  const handsBadge: Badge = createBadge('Manos 0', 'neutral')
  const latencyBadge: Badge = createBadge('Lat 0 ms', 'neutral')
  badges.append(fpsBadge.element, handsBadge.element, latencyBadge.element)

  const content = document.createElement('pre')
  content.className =
    'm-0 max-h-[min(28vh,12rem)] overflow-hidden font-mono text-[0.68rem] whitespace-pre-wrap text-body'

  element.append(badges, content)
  root.append(element)

  let visible = false

  return {
    element,
    show() {
      visible = true
      element.classList.remove('hidden')
    },
    hide() {
      visible = false
      element.classList.add('hidden')
    },
    toggle() {
      visible = !visible
      element.classList.toggle('hidden', !visible)
    },
    update(snapshot) {
      if (!visible) {
        return
      }

      fpsBadge.update(`FPS ${snapshot.fps.toFixed(0)}`, 'brand')
      handsBadge.update(
        `Manos ${snapshot.hands}`,
        snapshot.hands > 0 ? 'success' : 'neutral',
      )
      latencyBadge.update(`Lat ${snapshot.latencyMs.toFixed(1)} ms`, 'neutral')

      const pinchRows = snapshot.pinches.flatMap((hand) => {
        const ratios = hand.ratios
          .map((item) => `${item.finger[0]}:${item.ratio.toFixed(2)}`)
          .join(' ')
        return [
          `${sideLabel(hand.handedness)} ${hand.pinching ? `pellizca ${hand.finger}` : 'abierta'} in:${hand.closeRatio.toFixed(2)} out:${hand.openRatio.toFixed(2)}`,
          `  ${ratios}`,
        ]
      })

      const rows = snapshot.strings.map(
        (item) =>
          `#${item.id} ${item.frozen ? 'fija' : 'creando'} ${Math.round(item.freezeProgress * 100)}% len:${item.length.toFixed(2)} ${item.note} ${item.frequency.toFixed(1)}Hz ${item.sounding ? 'sonando' : 'quieta'}`,
      )

      content.textContent = [
        `Palma: ${Math.round(snapshot.palmProgress * 100)}%`,
        ...(pinchRows.length > 0 ? pinchRows : ['Sin manos']),
        ...(rows.length > 0 ? rows : ['Sin cuerdas']),
      ].join('\n')
    },
  }
}

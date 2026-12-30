import { noteFromLength } from '../audio/mapping'
import { distanceToSegment, type Point2 } from '../lib/geometry'
import { imageDistance, SQUARE_FRAME, type Size } from '../lib/viewMap'
import { HAND_LANDMARK } from '../vision/landmarks'
import { handScale } from '../vision/pinch'
import type { PinchFinger, PinchState, TrackedHand } from '../vision/types'
import { isOpenPalm, palmCenter } from './palm'

export type StringId = number

export type HarpString = {
  id: StringId
  colorIndex: number
  start: Point2
  end: Point2
  length: number
  normalizedLength: number
  frozen: boolean
  freezeProgress: number
  noteIndex: number
  noteName: string
  frequency: number
  sounding: boolean
}

export const FREEZE_HOLD_MS = 1500
export const PALM_CLEAR_HOLD_MS = 1500
export const STILLNESS_HAND_FRACTION = 0.22
export const MIN_FREEZE_NORMALIZED_LENGTH = 0.7
export const MAX_FROZEN_STRINGS = 6
export const STRING_HIT_HAND_FRACTION = 0.28
export const STRING_CLEAR_HAND_FRACTION = 0.42

const FINGERS: readonly PinchFinger[] = ['index', 'middle', 'ring', 'pinky']

const FINGER_TIP: Record<PinchFinger, number> = {
  index: HAND_LANDMARK.INDEX_FINGER_TIP,
  middle: HAND_LANDMARK.MIDDLE_FINGER_TIP,
  ring: HAND_LANDMARK.RING_FINGER_TIP,
  pinky: HAND_LANDMARK.PINKY_TIP,
}

type PinchKey = string

type CreatingString = {
  id: number
  colorIndex: number
  kind: 'one-hand' | 'two-hand'
  keys: PinchKey[]
  handedness: TrackedHand['handedness'] | null
  finger: PinchFinger | null
  opened: boolean
  start: Point2
  end: Point2
  stillStart: Point2
  stillEnd: Point2
  stillSince: number
  freezeProgress: number
  noteIndex: number | null
}

export type PalmClearState = {
  point: Point2
  progress: number
}

export type StringSessionSnapshot = {
  strings: HarpString[]
  freezeCompleted: HarpString[]
  clearedAll: boolean
  palmClear: PalmClearState | null
  pinchPoints: Point2[]
}

export type StringSessionInput = {
  pinches: readonly PinchState[]
  hands: readonly TrackedHand[]
  frame?: Size
  now: number
}

function pinchKey(pinch: PinchState): PinchKey {
  return `${pinch.handedness}:${pinch.finger}`
}

function copyPoint(point: Point2): Point2 {
  return { x: point.x, y: point.y }
}

function frameDistance(a: Point2, b: Point2, frame: Size): number {
  return imageDistance(a, b, frame)
}

function toFramePoint(point: Point2, frame: Size): Point2 {
  return { x: point.x * frame.width, y: point.y * frame.height }
}

function frameDistanceToSegment(
  point: Point2,
  start: Point2,
  end: Point2,
  frame: Size,
): number {
  return distanceToSegment(
    toFramePoint(point, frame),
    toFramePoint(start, frame),
    toFramePoint(end, frame),
  )
}

export function averageHandScale(
  hands: readonly TrackedHand[],
  frame: Size = SQUARE_FRAME,
): number {
  if (hands.length === 0) {
    return 0
  }
  const total = hands.reduce((sum, hand) => sum + handScale(hand.landmarks, frame), 0)
  return total / hands.length
}

function scaleForHands(
  hands: readonly TrackedHand[],
  keys: readonly PinchKey[],
  frame: Size,
): number {
  const matched = hands.filter((hand) =>
    keys.some((key) => key.startsWith(`${hand.handedness}:`)),
  )
  const scale = averageHandScale(matched.length > 0 ? matched : hands, frame)
  return scale > 0 ? scale : 1
}

function measureString(
  start: Point2,
  end: Point2,
  scale: number,
  previousIndex: number | null,
  frame: Size,
): Pick<
  HarpString,
  'length' | 'normalizedLength' | 'noteIndex' | 'noteName' | 'frequency'
> {
  const length = frameDistance(start, end, frame)
  const normalizedLength = scale > 0 ? length / scale : length
  const mapped = noteFromLength(normalizedLength, previousIndex)
  return {
    length,
    normalizedLength,
    noteIndex: mapped.index,
    noteName: mapped.note.name,
    frequency: mapped.note.frequency,
  }
}

function toHarpString(
  source: {
    id: number
    colorIndex: number
    start: Point2
    end: Point2
    frozen: boolean
    freezeProgress: number
    noteIndex: number | null
  },
  scale: number,
  frame: Size,
): HarpString {
  const measured = measureString(
    source.start,
    source.end,
    scale,
    source.noteIndex,
    frame,
  )
  return {
    id: source.id,
    colorIndex: source.colorIndex,
    start: copyPoint(source.start),
    end: copyPoint(source.end),
    frozen: source.frozen,
    freezeProgress: source.freezeProgress,
    sounding: false,
    ...measured,
  }
}

function findHand(
  hands: readonly TrackedHand[],
  handedness: TrackedHand['handedness'],
): TrackedHand | undefined {
  return hands.find((hand) => hand.handedness === handedness)
}

function landmarkPoint(hand: TrackedHand, index: number): Point2 | null {
  const landmark = hand.landmarks[index]
  if (!landmark) {
    return null
  }
  return { x: landmark.x, y: landmark.y }
}

function oneHandTips(
  hands: readonly TrackedHand[],
  handedness: TrackedHand['handedness'],
  finger: PinchFinger,
): { start: Point2; end: Point2 } | null {
  const hand = findHand(hands, handedness)
  if (!hand) {
    return null
  }
  const start = landmarkPoint(hand, HAND_LANDMARK.THUMB_TIP)
  const end = landmarkPoint(hand, FINGER_TIP[finger])
  if (!start || !end) {
    return null
  }
  return { start, end }
}

export class StringSession {
  private frozen: HarpString[] = []
  private creating: CreatingString[] = []
  private nextId = 1
  private nextColor = 0
  private activeKeys = new Set<PinchKey>()
  private palmHand: TrackedHand['handedness'] | null = null
  private palmSince = 0
  private spentKeys = new Set<PinchKey>()
  private blockedKeys = new Set<PinchKey>()

  update(input: StringSessionInput): StringSessionSnapshot {
    const frame = input.frame ?? SQUARE_FRAME
    const pinchMap = new Map(input.pinches.map((pinch) => [pinchKey(pinch), pinch]))
    const active = input.pinches.filter((pinch) => pinch.active)
    const activeMap = new Map(active.map((pinch) => [pinchKey(pinch), pinch]))
    const freezeCompleted: HarpString[] = []
    let clearedAll = false

    this.releaseMissing(pinchMap, input.hands)
    this.beginNewPinches(active, input.hands, frame, input.now)
    this.updateHeldStrings(
      pinchMap,
      activeMap,
      input.hands,
      frame,
      input.now,
      freezeCompleted,
    )
    const palmClear = this.updatePalmClear(input, frame, active)
    if (palmClear && palmClear.progress >= 1) {
      this.clearAll()
      clearedAll = true
    }

    this.activeKeys = new Set(activeMap.keys())
    for (const key of this.spentKeys) {
      if (!activeMap.has(key)) {
        this.spentKeys.delete(key)
      }
    }
    for (const key of this.blockedKeys) {
      if (!activeMap.has(key)) {
        this.blockedKeys.delete(key)
      }
    }

    const creatingViews = this.creating.map((item) =>
      toHarpString(
        {
          ...item,
          frozen: false,
        },
        scaleForHands(input.hands, item.keys, frame),
        frame,
      ),
    )

    return {
      strings: [...this.frozen.map((item) => ({ ...item })), ...creatingViews],
      freezeCompleted,
      clearedAll,
      palmClear: clearedAll ? null : palmClear,
      pinchPoints: active.map((pinch) => copyPoint(pinch.point)),
    }
  }

  getFrozen(): readonly HarpString[] {
    return this.frozen
  }

  private clearAll(): void {
    this.frozen = []
    this.creating = []
    this.palmHand = null
    this.palmSince = 0
    this.spentKeys.clear()
    this.blockedKeys.clear()
  }

  private releaseMissing(
    pinchMap: ReadonlyMap<PinchKey, PinchState>,
    hands: readonly TrackedHand[],
  ): void {
    this.creating = this.creating.filter((item) => {
      if (item.kind === 'two-hand') {
        return item.keys.every((key) => pinchMap.get(key)?.active)
      }
      if (!item.handedness || !item.finger) {
        return false
      }
      if (!oneHandTips(hands, item.handedness, item.finger)) {
        return false
      }
      const pinch = pinchMap.get(item.keys[0] ?? '')
      if (item.opened && pinch?.active) {
        for (const key of item.keys) {
          this.spentKeys.add(key)
        }
        return false
      }
      return true
    })
  }

  private beginNewPinches(
    active: readonly PinchState[],
    hands: readonly TrackedHand[],
    frame: Size,
    now: number,
  ): void {
    const consumed = new Set<PinchKey>()

    for (const finger of FINGERS) {
      const left = active.find(
        (pinch) => pinch.handedness === 'Left' && pinch.finger === finger,
      )
      const right = active.find(
        (pinch) => pinch.handedness === 'Right' && pinch.finger === finger,
      )
      if (!left || !right) {
        continue
      }
      const leftKey = pinchKey(left)
      const rightKey = pinchKey(right)
      consumed.add(leftKey)
      consumed.add(rightKey)
      if (this.spentKeys.has(leftKey) || this.spentKeys.has(rightKey)) {
        continue
      }
      const existing = this.creating.find(
        (item) =>
          item.kind === 'two-hand' &&
          item.keys.includes(leftKey) &&
          item.keys.includes(rightKey),
      )
      if (existing) {
        continue
      }
      this.creating = this.creating.filter(
        (item) => !item.keys.includes(leftKey) && !item.keys.includes(rightKey),
      )
      if (
        !this.canStartNearFrozen(leftKey, [left.point], hands, frame) ||
        !this.canStartNearFrozen(rightKey, [right.point], hands, frame)
      ) {
        continue
      }
      this.creating.push(
        this.makeCreating(
          'two-hand',
          [leftKey, rightKey],
          left.point,
          right.point,
          now,
        ),
      )
    }

    for (const pinch of active) {
      const key = pinchKey(pinch)
      if (consumed.has(key) || this.spentKeys.has(key)) {
        continue
      }
      if (this.creating.some((item) => item.keys.includes(key))) {
        continue
      }
      if (this.activeKeys.has(key) && !this.blockedKeys.has(key)) {
        continue
      }

      const tips = oneHandTips(hands, pinch.handedness, pinch.finger)
      if (!tips) {
        continue
      }
      const nearby = [pinch.point, tips.start, tips.end]
      if (!this.canStartNearFrozen(key, nearby, hands, frame)) {
        continue
      }
      this.creating.push(
        this.makeCreating(
          'one-hand',
          [key],
          tips.start,
          tips.end,
          now,
          pinch.handedness,
          pinch.finger,
        ),
      )
    }
  }

  private updateHeldStrings(
    pinchMap: ReadonlyMap<PinchKey, PinchState>,
    activeMap: ReadonlyMap<PinchKey, PinchState>,
    hands: readonly TrackedHand[],
    frame: Size,
    now: number,
    freezeCompleted: HarpString[],
  ): void {
    const stillCreating: CreatingString[] = []
    for (const item of this.creating) {
      if (item.kind === 'one-hand') {
        if (!item.handedness || !item.finger) {
          continue
        }
        const tips = oneHandTips(hands, item.handedness, item.finger)
        if (!tips) {
          continue
        }
        item.start = copyPoint(tips.start)
        item.end = copyPoint(tips.end)
        const pinch = pinchMap.get(item.keys[0] ?? '')
        if (!pinch?.active) {
          item.opened = true
        }
      } else {
        const points = item.keys
          .map((key) => activeMap.get(key)?.point)
          .filter((point): point is Point2 => Boolean(point))
        if (points.length !== item.keys.length) {
          continue
        }
        item.start = copyPoint(points[0] ?? item.start)
        item.end = copyPoint(points[1] ?? item.end)
        item.opened = true
      }

      const scale = scaleForHands(hands, item.keys, frame)
      const measured = measureString(item.start, item.end, scale, item.noteIndex, frame)
      item.noteIndex = measured.noteIndex

      const canFreeze = item.kind === 'two-hand' || item.opened
      const moved =
        frameDistance(item.start, item.stillStart, frame) >
          scale * STILLNESS_HAND_FRACTION ||
        frameDistance(item.end, item.stillEnd, frame) > scale * STILLNESS_HAND_FRACTION
      if (!canFreeze) {
        item.stillStart = copyPoint(item.start)
        item.stillEnd = copyPoint(item.end)
        item.stillSince = now
        item.freezeProgress = 0
      } else if (moved) {
        item.stillStart = copyPoint(item.start)
        item.stillEnd = copyPoint(item.end)
        item.stillSince = now
        item.freezeProgress = 0
      } else if (measured.normalizedLength >= MIN_FREEZE_NORMALIZED_LENGTH) {
        item.freezeProgress = Math.min(1, (now - item.stillSince) / FREEZE_HOLD_MS)
      } else {
        item.stillSince = now
        item.freezeProgress = 0
      }

      if (item.freezeProgress >= 1) {
        const frozen = toHarpString(
          {
            id: item.id,
            colorIndex: item.colorIndex,
            start: item.start,
            end: item.end,
            frozen: true,
            freezeProgress: 1,
            noteIndex: item.noteIndex,
          },
          scale,
          frame,
        )
        this.frozen.push(frozen)
        if (this.frozen.length > MAX_FROZEN_STRINGS) {
          this.frozen.shift()
        }
        freezeCompleted.push(frozen)
        for (const key of item.keys) {
          this.spentKeys.add(key)
        }
        continue
      }

      stillCreating.push(item)
    }
    this.creating = stillCreating
  }

  private updatePalmClear(
    input: StringSessionInput,
    frame: Size,
    active: readonly PinchState[],
  ): PalmClearState | null {
    if (this.frozen.length === 0 || active.length > 0) {
      this.palmHand = null
      this.palmSince = 0
      return null
    }

    const open = input.hands.find((hand) => isOpenPalm(hand, frame))
    if (!open) {
      this.palmHand = null
      this.palmSince = 0
      return null
    }

    if (this.palmHand !== open.handedness) {
      this.palmHand = open.handedness
      this.palmSince = input.now
    }

    return {
      point: palmCenter(open),
      progress: Math.min(1, (input.now - this.palmSince) / PALM_CLEAR_HOLD_MS),
    }
  }

  private canStartNearFrozen(
    key: PinchKey,
    points: readonly Point2[],
    hands: readonly TrackedHand[],
    frame: Size,
  ): boolean {
    const scale = averageHandScale(hands, frame) || 1
    const nearest = this.nearestFrozenDistance(points, frame)
    const clearDistance = scale * STRING_CLEAR_HAND_FRACTION
    const hitDistance = scale * STRING_HIT_HAND_FRACTION
    if (this.blockedKeys.has(key)) {
      if (nearest > clearDistance) {
        this.blockedKeys.delete(key)
        return true
      }
      return false
    }
    if (nearest <= hitDistance) {
      this.blockedKeys.add(key)
      return false
    }
    return true
  }

  private nearestFrozenDistance(points: readonly Point2[], frame: Size): number {
    if (this.frozen.length === 0 || points.length === 0) {
      return Number.POSITIVE_INFINITY
    }
    let nearest = Number.POSITIVE_INFINITY
    for (const point of points) {
      for (const item of this.frozen) {
        nearest = Math.min(
          nearest,
          frameDistanceToSegment(point, item.start, item.end, frame),
        )
      }
    }
    return nearest
  }

  private makeCreating(
    kind: CreatingString['kind'],
    keys: PinchKey[],
    start: Point2,
    end: Point2,
    now: number,
    handedness: TrackedHand['handedness'] | null = null,
    finger: PinchFinger | null = null,
  ): CreatingString {
    const created: CreatingString = {
      id: this.nextId,
      colorIndex: this.nextColor,
      kind,
      keys,
      handedness,
      finger,
      opened: kind === 'two-hand',
      start: copyPoint(start),
      end: copyPoint(end),
      stillStart: copyPoint(start),
      stillEnd: copyPoint(end),
      stillSince: now,
      freezeProgress: 0,
      noteIndex: null,
    }
    this.nextId += 1
    this.nextColor += 1
    return created
  }
}

export function freezeStrings(strings: readonly HarpString[]): HarpString[] {
  return strings.map((item) => ({ ...item, frozen: true, freezeProgress: 1 }))
}

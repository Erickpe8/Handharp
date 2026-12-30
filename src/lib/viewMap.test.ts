import { describe, expect, it } from 'vitest'
import { createCoverMap, imageDistance, landmarkToCanvas } from './viewMap'

describe('createCoverMap', () => {
  it('crops the source so the destination is fully covered', () => {
    const map = createCoverMap(
      { width: 1280, height: 720 },
      { width: 390, height: 844 },
    )
    expect(map.drawHeight).toBeCloseTo(844)
    expect(map.drawWidth).toBeGreaterThan(390)
    expect(map.offsetX).toBeLessThan(0)
    expect(map.offsetY).toBeCloseTo(0)
  })
})

describe('landmarkToCanvas', () => {
  it('applies the same cover crop used to draw the video', () => {
    const map = createCoverMap(
      { width: 1280, height: 720 },
      { width: 400, height: 400 },
    )
    const center = landmarkToCanvas(0.5, 0.5, map, false)
    expect(center.x).toBeCloseTo(200)
    expect(center.y).toBeCloseTo(200)
  })

  it('mirrors after the cover transform', () => {
    const map = createCoverMap(
      { width: 1280, height: 720 },
      { width: 400, height: 400 },
    )
    const point = landmarkToCanvas(0.25, 0.5, map, true)
    const plain = landmarkToCanvas(0.25, 0.5, map, false)
    expect(point.x).toBeCloseTo(400 - plain.x)
    expect(point.y).toBeCloseTo(plain.y)
  })
})

describe('imageDistance', () => {
  it('treats horizontal and vertical normalized steps equally on a square frame', () => {
    expect(
      imageDistance({ x: 0, y: 0 }, { x: 0.1, y: 0 }, { width: 1, height: 1 }),
    ).toBeCloseTo(
      imageDistance({ x: 0, y: 0 }, { x: 0, y: 0.1 }, { width: 1, height: 1 }),
    )
  })

  it('scales x by width and y by height on a non-square frame', () => {
    const frame = { width: 1280, height: 720 }
    const horizontal = imageDistance({ x: 0, y: 0 }, { x: 0.1, y: 0 }, frame)
    const vertical = imageDistance({ x: 0, y: 0 }, { x: 0, y: 0.1 }, frame)
    expect(horizontal).toBeCloseTo(128)
    expect(vertical).toBeCloseTo(72)
  })
})

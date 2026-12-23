import { describe, expect, it } from 'vitest'
import {
  convertUnit,
  countText,
  findQualityForTarget,
  fitImageDimensions,
  hexToRgb,
  rgbToHsl,
} from './logic'

describe('core/logic', () => {
  it('counts words, chars, sentences, paragraphs, and reading time', () => {
    const stats = countText('Hello world!\n\nThis is a second paragraph.')
    expect(stats.words).toBe(7)
    expect(stats.sentences).toBe(2)
    expect(stats.paragraphs).toBe(2)
    expect(stats.minutes).toBe(1)
  })

  it('fits image dimensions while preserving aspect ratio', () => {
    expect(fitImageDimensions(2000, 1000, 1000, 1000, true)).toEqual({ width: 1000, height: 500 })
    expect(fitImageDimensions(2000, 1000, 800, 600, false)).toEqual({ width: 800, height: 600 })
  })

  it('converts HEX <-> RGB -> HSL accurately', () => {
    const rgb = hexToRgb('#0A84FF')
    expect(rgb).toEqual({ r: 10, g: 132, b: 255 })
    expect(rgbToHsl(rgb.r, rgb.g, rgb.b)).toEqual({ h: 210, s: 100, l: 52 })
    expect(() => hexToRgb('nope')).toThrow()
  })

  it('converts length, temperature, and binary/decimal data units', () => {
    expect(convertUnit(1, 'Kilometers', 'Meters', 'Length')).toBe(1000)
    expect(convertUnit(0, 'Celsius', 'Fahrenheit', 'Temperature')).toBe(32)
    expect(convertUnit(1, 'Kibibytes (KiB)', 'Bytes', 'Data')).toBe(1024)
    expect(convertUnit(1, 'Kilobytes (KB)', 'Bytes', 'Data')).toBe(1000)
  })

  it('finds quality within target KB range', async () => {
    const res = await findQualityForTarget(async (q) => Math.round(q * 100 * 1024), 40, 60)
    expect(res.withinTarget).toBe(true)
    expect(res.sizeBytes).toBeGreaterThanOrEqual(40 * 1024)
    expect(res.sizeBytes).toBeLessThanOrEqual(60 * 1024)
  })
})

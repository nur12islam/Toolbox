import { describe, expect, it } from 'vitest'
import {
  applyAlphaMaskToRgba,
  buildBgOutputFilename,
  formatBytes,
  isSupportedBgImageType,
  maskTensorToAlphaBytes,
  normalizeMaskValue,
} from './bg-logic'

describe('core/bg-logic', () => {
  it('validates supported image MIME types', () => {
    expect(isSupportedBgImageType('image/jpeg')).toBe(true)
    expect(isSupportedBgImageType('image/PNG')).toBe(true)
    expect(isSupportedBgImageType('image/webp')).toBe(true)
    expect(isSupportedBgImageType('image/svg+xml')).toBe(false)
    expect(isSupportedBgImageType('application/pdf')).toBe(false)
  })

  it('normalizes mask values into byte alpha range', () => {
    expect(normalizeMaskValue(0)).toBe(0)
    expect(normalizeMaskValue(0.5)).toBe(128)
    expect(normalizeMaskValue(1)).toBe(255)
    expect(normalizeMaskValue(-0.3)).toBe(0)
    expect(normalizeMaskValue(1.4)).toBe(255)
    expect(normalizeMaskValue(NaN)).toBe(0)
    expect(normalizeMaskValue(127.6, false)).toBe(128)
  })

  it('converts unit, byte, and unnormalized float tensors into alpha bytes', () => {
    expect(Array.from(maskTensorToAlphaBytes([0, 0.5, 1]))).toEqual([0, 128, 255])
    expect(Array.from(maskTensorToAlphaBytes([0, 128, 255]))).toEqual([0, 128, 255])
    expect(Array.from(maskTensorToAlphaBytes([-2, 0, 2]))).toEqual([0, 128, 255])
    expect(Array.from(maskTensorToAlphaBytes([]))).toEqual([])
  })

  it('applies alpha mask directly to RGBA pixel buffer', () => {
    const rgba = new Uint8ClampedArray([10, 20, 30, 255, 40, 50, 60, 255])
    const alpha = new Uint8Array([0, 180])
    applyAlphaMaskToRgba(rgba, alpha)
    expect(Array.from(rgba)).toEqual([10, 20, 30, 0, 40, 50, 60, 180])
  })

  it('builds safe descriptive output filenames', () => {
    expect(buildBgOutputFilename('passport photo.JPG', 'transparent')).toBe(
      'passport-photo-cutout.png',
    )
    expect(buildBgOutputFilename('headshot.png', 'white')).toBe('headshot-white-bg.png')
    expect(buildBgOutputFilename('...', 'blue')).toBe('image-blue-bg.png')
  })

  it('formats byte counts clearly', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(2048)).toBe('2.0 KB')
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB')
  })
})

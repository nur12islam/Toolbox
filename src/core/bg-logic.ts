export type BgModelMode = 'portrait' | 'object'

export interface BgModelMeta {
  id: BgModelMode
  repo: string
  label: string
  shortLabel: string
  description: string
  approxMB: string
  license: string
  dtype: 'fp32' | 'q8'
}

export const BG_MODELS: Record<BgModelMode, BgModelMeta> = {
  portrait: {
    id: 'portrait',
    repo: 'Xenova/modnet',
    label: 'Portrait',
    shortLabel: 'Portrait (~25 MB)',
    description: 'Best for people, selfies, headshots, and exam photos.',
    approxMB: '~25 MB',
    license: 'Apache-2.0',
    dtype: 'fp32',
  },
  object: {
    id: 'object',
    repo: 'BritishWerewolf/U-2-Netp',
    label: 'Objects',
    shortLabel: 'Objects (~4.7 MB)',
    description: 'Ultra-lightweight model for products, pets, stickers, and objects.',
    approxMB: '~4.7 MB',
    license: 'Apache-2.0',
    dtype: 'fp32',
  },
}

export const ALLOWED_BG_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const SOFT_WARN_BYTES = 18 * 1024 * 1024
export const SOFT_WARN_DIMENSION = 4096

export type BgBackdropPreset = {
  id: string
  label: string
  color: string | null
}

export const BG_BACKDROPS: BgBackdropPreset[] = [
  { id: 'transparent', label: 'Transparent', color: null },
  { id: 'white', label: 'White', color: '#FFFFFF' },
  { id: 'blue', label: 'Passport Blue', color: '#1E64C8' },
  { id: 'gray', label: 'Light Gray', color: '#E5E7EB' },
]

export function isSupportedBgImageType(mimeType: string): boolean {
  return (ALLOWED_BG_IMAGE_TYPES as readonly string[]).includes(mimeType.toLowerCase())
}

/**
 * Clamp and convert a predicted alpha mask sample into a 0..255 byte.
 * Handles either normalized 0..1 floats or already-scaled 0..255 values.
 */
export function normalizeMaskValue(value: number, assumeUnitRange = true): number {
  if (!Number.isFinite(value)) return 0
  const scaled = assumeUnitRange ? value * 255 : value
  if (scaled <= 0) return 0
  if (scaled >= 255) return 255
  return Math.round(scaled)
}

/**
 * Convert a float mask tensor array into an alpha Uint8Array (0..255),
 * applying min-max normalization when values fall outside [0, 1] or
 * are nearly uniform logit outputs.
 */
export function maskTensorToAlphaBytes(data: ArrayLike<number>): Uint8Array {
  const length = data.length
  const out = new Uint8Array(length)
  if (length === 0) return out

  let min = Infinity
  let max = -Infinity
  for (let i = 0; i < length; i++) {
    const v = data[i]
    if (!Number.isFinite(v)) continue
    if (v < min) min = v
    if (v > max) max = v
  }
  if (!Number.isFinite(min) || !Number.isFinite(max)) return out

  // Some models (like U-2-Netp) output raw probabilities or logits;
  // normalize into [0, 1] only when outside unit range.
  const isByteRange = min >= 0 && max > 1.5 && max <= 255.01
  const needsRescale = !isByteRange && (min < -0.01 || max > 1.01)

  if (isByteRange) {
    for (let i = 0; i < length; i++) {
      out[i] = normalizeMaskValue(data[i], false)
    }
    return out
  }

  if (needsRescale) {
    const span = max - min
    if (span < 1e-6) return out
    for (let i = 0; i < length; i++) {
      const v = data[i]
      out[i] = normalizeMaskValue(Number.isFinite(v) ? (v - min) / span : 0, true)
    }
    return out
  }

  for (let i = 0; i < length; i++) {
    out[i] = normalizeMaskValue(data[i], true)
  }
  return out
}

/**
 * Apply a single-channel alpha mask (same width x height) to RGBA pixel data in place.
 */
export function applyAlphaMaskToRgba(rgba: Uint8ClampedArray, alpha: Uint8Array): Uint8ClampedArray {
  const pixels = Math.min(Math.floor(rgba.length / 4), alpha.length)
  for (let i = 0; i < pixels; i++) {
    rgba[i * 4 + 3] = alpha[i]
  }
  return rgba
}

export function buildBgOutputFilename(originalName: string, backdropId: string): string {
  const stripped = originalName.replace(/\.[^/.]+$/, '').trim()
  const safeStem = (stripped || 'image').replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '')
  const suffix = backdropId === 'transparent' ? 'cutout' : `${backdropId}-bg`
  return `${safeStem || 'image'}-${suffix}.png`
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

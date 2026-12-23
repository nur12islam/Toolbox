/**
 * Procedural wallpapers ported from MasterKPG/rust-glass (examples/showcase/src/art.rs).
 * Generates crisp offscreen raster canvases once per wallpaper with zero external assets.
 */

export type WallpaperId = 'aurora' | 'ribbons' | 'dunes' | 'petals' | 'grid' | 'plain'

export interface WallpaperDef {
  id: WallpaperId
  name: string
  dark: boolean
  fallbackBg: string
}

export const WALLPAPERS: WallpaperDef[] = [
  { id: 'aurora', name: 'Aurora', dark: true, fallbackBg: '#060c20' },
  { id: 'ribbons', name: 'Ribbons', dark: true, fallbackBg: '#3e3934' },
  { id: 'dunes', name: 'Dunes', dark: false, fallbackBg: '#d9956c' },
  { id: 'petals', name: 'Petals', dark: false, fallbackBg: '#f6dbe8' },
  { id: 'grid', name: 'Grid', dark: false, fallbackBg: '#eaecf1' },
  { id: 'plain', name: 'Plain', dark: false, fallbackBg: '#d9d9d9' },
]

type V3 = [number, number, number]

const mix = (a: V3, b: V3, t: number): V3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]

const hex = (v: number): V3 => [
  ((v >> 16) & 255) / 255,
  ((v >> 8) & 255) / 255,
  (v & 255) / 255,
]

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)

const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

const fract = (x: number) => x - Math.floor(x)

const ramp = (stops: V3[], t: number): V3 => {
  const clamped = Math.min(0.9999, Math.max(0, t)) * (stops.length - 1)
  const i = Math.floor(clamped)
  return mix(stops[i], stops[i + 1], smooth(0, 1, clamped - i))
}

const hsvToRgb = (h: number, s: number, v: number): V3 => {
  const hh = ((h % 1) + 1) % 1
  const scaled = hh * 6
  const i = Math.floor(scaled)
  const f = scaled - i
  const p = v * (1 - s)
  const q = v * (1 - s * f)
  const t = v * (1 - s * (1 - f))
  switch (i % 6) {
    case 0:
      return [v, t, p]
    case 1:
      return [q, v, p]
    case 2:
      return [p, v, t]
    case 3:
      return [p, q, v]
    case 4:
      return [t, p, v]
    default:
      return [v, p, q]
  }
}

const AURORA_STOPS = [hex(0x040714), hex(0x0a1430), hex(0x13204a), hex(0x0a0f26)]
const AURORA_COLS = [hex(0x35f0a6), hex(0x2bc4f5), hex(0x9a5bff), hex(0xff5aa8)]
const DUNES_SKY = [hex(0x7fb8f0), hex(0xbfd9f2), hex(0xf8d9b4), hex(0xf5a66b)]
const DUNES_PAL: [V3, V3][] = [
  [hex(0xe98a4e), hex(0xc75b39)],
  [hex(0xd9663d), hex(0x9e3a37)],
  [hex(0xb5433b), hex(0x6e2a40)],
  [hex(0x7c2e47), hex(0x3a1b3f)],
]
const PETALS_STOPS = [hex(0xfdf2f6), hex(0xf9d5e5), hex(0xdccbf5), hex(0xbfe0f7)]
const PETALS_FLOWERS: [number, number, number, V3, V3][] = [
  [0.28, 0.24, 0.3, hex(0xff5c8a), hex(0xffc2d6)],
  [1.22, 0.2, 0.27, hex(0x7a5cff), hex(0xd3c4ff)],
  [0.8, 0.62, 0.34, hex(0xff8a3d), hex(0xffe0a8)],
  [0.16, 0.86, 0.26, hex(0x18a0d8), hex(0xb5ebff)],
  [1.42, 0.8, 0.33, hex(0xf0386b), hex(0xffb0b8)],
  [0.62, 0.1, 0.15, hex(0xffc531), hex(0xfff0b8)],
  [1.02, 0.94, 0.18, hex(0x2bb673), hex(0xc4f5d6)],
]

function shade(id: WallpaperId, x: number, y: number): V3 {
  switch (id) {
    case 'dunes': {
      let c = ramp(DUNES_SKY, y * 1.5)
      const sx = x - 1.12
      const sy = y - 0.3
      const r = Math.hypot(sx, sy)
      c = mix(c, hex(0xfff3da), 1 - smooth(0.085, 0.092, r))
      c = mix(c, hex(0xffe0b0), (1 - smooth(0.08, 0.45, r)) * 0.5)
      for (let i = 0; i < DUNES_PAL.length; i++) {
        const [a, b] = DUNES_PAL[i]
        const h =
          0.46 +
          i * 0.135 +
          0.06 * Math.sin(x * (2.1 + i * 0.6) + i * 1.9) +
          0.022 * Math.cos(x * (5.3 - i * 0.5) + i * 0.7)
        if (y > h) {
          const d = clamp01((y - h) * 3.2)
          const ridge = smooth(0.012, 0, y - h)
          const rip = 0.5 + 0.5 * Math.sin((y - h) * 120 + Math.sin(x * 9 + i) * 3)
          let k = mix(a, b, d)
          k = mix(k, a, rip * 0.1 * (1 - d))
          c = mix(k, hex(0xffd2a0), ridge * 0.5)
        }
      }
      return c
    }
    case 'aurora': {
      let c = ramp(AURORA_STOPS, y)
      for (let i = 0; i < 4; i++) {
        const wave =
          0.34 + i * 0.07 + 0.1 * Math.sin(x * (1.8 + i * 0.7) + i * 2.1) + 0.04 * Math.sin(x * 6.1 + i)
        const d = y - wave
        const glow = d > 0 ? Math.exp(-d * 5) : Math.exp(d * 26)
        const streak = 0.72 + 0.28 * (Math.sin(x * 38 + i * 7) * Math.cos(x * 17))
        c = mix(c, AURORA_COLS[i], glow * streak * 0.55)
      }
      const gx = x * 46
      const gy = y * 46
      const sx = Math.floor(gx)
      const sy = Math.floor(gy)
      const hash = (k: number) => Math.abs(fract(Math.sin(sx * 127.1 + sy * 311.7 + k) * 43758.547))
      if (hash(0) > 0.72 && y < 0.62) {
        const ox = 0.2 + 0.6 * hash(1)
        const oy = 0.2 + 0.6 * hash(2)
        const d = Math.hypot(gx - sx - ox, gy - sy - oy)
        const rr = 0.03 + 0.05 * hash(3)
        c = mix(c, [1, 1, 1], smooth(rr, rr * 0.3, d) * (0.35 + 0.6 * hash(4)))
      }
      const m = 0.8 + 0.06 * Math.sin(x * 4) + 0.03 * Math.sin(x * 11 + 1)
      if (y > m) {
        c = mix(hex(0x070a18), hex(0x02030a), clamp01((y - m) * 5))
      }
      return c
    }
    case 'petals': {
      let c = ramp(PETALS_STOPS, (x * 0.5 + y) * 0.62)
      for (let i = 0; i < PETALS_FLOWERS.length; i++) {
        const [fx, fy, fr, a, b] = PETALS_FLOWERS[i]
        const dx = x - fx
        const dy = y - fy
        const r = Math.hypot(dx, dy) / fr
        const ang = Math.atan2(dy, dx) + i
        const petal = 0.66 + 0.34 * Math.pow(Math.abs(Math.cos(ang * 2.5)), 0.55)
        const k = r / petal
        if (k < 1) {
          const vein = 0.5 + 0.5 * Math.sin(ang * 30)
          const col = mix(a, b, smooth(0.15, 1, k) * 0.9 + vein * 0.06)
          c = mix(c, col, smooth(1, 0.97, k))
        }
        if (r < 0.17) {
          c = mix(hex(0xffd84a), hex(0xd08a12), smooth(0.06, 0.17, r))
        }
      }
      return c
    }
    case 'ribbons': {
      let c = mix(hex(0x8a8278), hex(0x5e5750), y)
      for (let i = 0; i < 7; i++) {
        const path =
          -0.1 +
          i * 0.19 +
          0.17 * Math.sin(x * (2.2 + 0.25 * i) + i * 1.7) +
          0.05 * Math.cos(x * 5 + i * 2)
        const w = 0.052 + 0.016 * Math.sin(x * 3 + i)
        const d = (y - path) / w
        const ad = Math.abs(d)
        if (ad < 1) {
          const s = Math.sqrt(Math.max(0, 1 - d * d))
          const hl =
            Math.max(0, 1 - Math.pow((d + 0.45) / 0.16, 2)) * 0.75 +
            Math.max(0, 1 - Math.pow((d - 0.62) / 0.1, 2)) * 0.35
          const k = mix(hex(0x060606), hex(0x2a2a2c), s * 0.6)
          c = mix(c, mix(k, [0.92, 0.92, 0.92], hl), smooth(1, 0.96, ad))
        } else if (d > 1 && d < 2.2) {
          c = mix(c, [0, 0, 0], ((2.2 - d) / 1.2) * 0.28)
        }
      }
      return c
    }
    case 'grid': {
      const n = 16
      const gx = x * n
      const gy = y * n
      const ix = Math.floor(gx)
      const iy = Math.floor(gy)
      const on = Math.abs(ix + iy) % 2 === 0
      let c = on ? hex(0xf7f7f9) : hex(0xe3e5ea)
      const fx = fract(gx) - 0.5
      const fy = fract(gy) - 0.5
      if (on) {
        const r = Math.hypot(fx, fy)
        const dot = hsvToRgb(fract(ix * 0.071 + iy * 0.113), 0.75, 0.95)
        c = mix(c, dot, smooth(0.3, 0.28, r))
      }
      const line = Math.max(Math.abs(fx), Math.abs(fy))
      return mix(c, hex(0x2a2f3a), smooth(0.485, 0.497, line) * 0.7)
    }
    case 'plain':
    default:
      return hex(0xd9d9d9)
  }
}

const cache = new Map<WallpaperId, string>()

export function renderWallpaperDataUrl(id: WallpaperId): string {
  const existing = cache.get(id)
  if (existing) return existing
  if (typeof document === 'undefined') return ''
  const w = 720
  const h = 450
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  const img = ctx.createImageData(w, h)
  const data = img.data
  for (let py = 0; py < h; py++) {
    const ny = py / h
    for (let px = 0; px < w; px++) {
      const nx = px / h
      const c = shade(id, nx, ny)
      const idx = (py * w + px) * 4
      data[idx] = Math.round(clamp01(c[0]) * 255)
      data[idx + 1] = Math.round(clamp01(c[1]) * 255)
      data[idx + 2] = Math.round(clamp01(c[2]) * 255)
      data[idx + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  const url = canvas.toDataURL('image/jpeg', 0.9)
  cache.set(id, url)
  return url
}

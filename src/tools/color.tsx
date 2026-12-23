import { useState } from 'react'
import { CopyButton } from '../core/CopyButton'
import { hexToRgb, rgbToHsl } from '../core/logic'

function relativeLuminance(r: number, g: number, b: number) {
  const c = [r, g, b].map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}

function contrastRatio(lumA: number, lumB: number) {
  const bright = Math.max(lumA, lumB)
  const dark = Math.min(lumA, lumB)
  return (bright + 0.05) / (dark + 0.05)
}

function hslToHex(h: number, s: number, l: number) {
  const hh = ((h % 360) + 360) % 360
  const ss = Math.max(0, Math.min(100, s)) / 100
  const ll = Math.max(0, Math.min(100, l)) / 100
  const k = (n: number) => (n + hh / 30) % 12
  const a = ss * Math.min(ll, 1 - ll)
  const f = (n: number) => ll - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  const toHex = (x: number) =>
    Math.round(x * 255)
      .toString(16)
      .padStart(2, '0')
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`.toUpperCase()
}

export default function ColorTool() {
  const [color, setColor] = useState('#0A84FF')
  const [hexDraft, setHexDraft] = useState('#0A84FF')

  const applyHex = (raw: string) => {
    setHexDraft(raw)
    const normalized = raw.trim().startsWith('#') ? raw.trim() : `#${raw.trim()}`
    if (/^#([\da-f]{3}|[\da-f]{6})$/i.test(normalized)) {
      const val = normalized.slice(1)
      const full = val.length === 3 ? [...val].map((c) => c + c).join('') : val
      setColor(`#${full.toUpperCase()}`)
    }
  }

  const { r, g, b } = hexToRgb(color)
  const { h, s, l } = rgbToHsl(r, g, b)
  const lum = relativeLuminance(r, g, b)
  const onWhite = contrastRatio(lum, 1).toFixed(2)
  const onBlack = contrastRatio(lum, 0).toFixed(2)

  const harmonies = [
    { name: 'Lighter', hex: hslToHex(h, s, Math.min(92, l + 18)) },
    { name: 'Analogous −', hex: hslToHex(h - 32, s, l) },
    { name: 'Analogous +', hex: hslToHex(h + 32, s, l) },
    { name: 'Complement', hex: hslToHex(h + 180, s, l) },
    { name: 'Darker', hex: hslToHex(h, s, Math.max(12, l - 18)) },
  ]

  const values = {
    hex: color.toUpperCase(),
    rgb: `rgb(${r}, ${g}, ${b})`,
    hsl: `hsl(${h}, ${s}%, ${l}%)`,
  }

  return (
    <div className="color-lab">
      <div className="big-swatch" style={{ background: color }} />
      <div className="field-row">
        <label>
          Color picker &amp; HEX
          <div className="color-input wide">
            <input
              type="color"
              value={color}
              onChange={(e) => {
                const next = e.target.value.toUpperCase()
                setColor(next)
                setHexDraft(next)
              }}
            />
            <input
              type="text"
              className="hex-text-input"
              aria-label="HEX color code"
              value={hexDraft}
              onChange={(e) => applyHex(e.target.value)}
            />
          </div>
        </label>
        <div className="copy-row" style={{ alignItems: 'center' }}>
          <div>
            <small>WCAG CONTRAST</small>
            <code>
              White {onWhite}:1 · Black {onBlack}:1
            </code>
          </div>
        </div>
      </div>

      {Object.entries(values).map(([k, v]) => (
        <div className="copy-row" key={k}>
          <div>
            <small>{k.toUpperCase()}</small>
            <code>{v}</code>
          </div>
          <CopyButton text={v} label={`Copy ${k}`} />
        </div>
      ))}

      <div>
        <span className="hint" style={{ display: 'block', marginBottom: 8, fontWeight: 600 }}>
          Harmony swatches (tap to inspect)
        </span>
        <div className="swatch-strip">
          {harmonies.map((item) => (
            <button
              key={item.name}
              type="button"
              className="swatch-chip"
              onClick={() => {
                setColor(item.hex)
                setHexDraft(item.hex)
              }}
            >
              <span className="swatch-chip-color" style={{ background: item.hex }} />
              <code>{item.hex}</code>
              <small style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>
                {item.name}
              </small>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

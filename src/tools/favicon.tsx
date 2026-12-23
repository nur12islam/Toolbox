import { useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { saveBlob } from '../core/media'

const PRESET_COLORS = ['#0A84FF', '#5856D6', '#34C759', '#FF9500', '#FF2D6F', '#141824']

function drawIcon(
  canvas: HTMLCanvasElement,
  pxSize: number,
  text: string,
  bg: string,
  fg: string,
  shape: string,
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  canvas.width = pxSize
  canvas.height = pxSize
  ctx.clearRect(0, 0, pxSize, pxSize)
  ctx.fillStyle = bg
  const pad = Math.round(pxSize * 0.03)
  if (shape === 'circle') {
    ctx.beginPath()
    ctx.arc(pxSize / 2, pxSize / 2, pxSize / 2 - pad, 0, Math.PI * 2)
    ctx.fill()
  } else if (shape === 'rounded') {
    ctx.beginPath()
    ctx.roundRect(pad, pad, pxSize - pad * 2, pxSize - pad * 2, Math.round(pxSize * 0.22))
    ctx.fill()
  } else {
    ctx.fillRect(0, 0, pxSize, pxSize)
  }
  // Grapheme-safe slice so emojis never split surrogate pairs
  const chars = Array.from(text.trim() || 'T').slice(0, 2).join('')
  ctx.fillStyle = fg
  const fontScale = Array.from(chars).length > 1 ? 0.44 : 0.56
  ctx.font = `700 ${Math.round(pxSize * fontScale)}px system-ui, -apple-system, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(chars, pxSize / 2, pxSize * 0.53)
}

export default function FaviconTool() {
  const [text, setText] = useState('T')
  const [bg, setBg] = useState('#0a84ff')
  const [fg, setFg] = useState('#ffffff')
  const [shape, setShape] = useState('rounded')
  const [exportSize, setExportSize] = useState(256)
  const canvas = useRef<HTMLCanvasElement>(null)
  const tabCanvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (canvas.current) drawIcon(canvas.current, 256, text, bg, fg, shape)
    if (tabCanvas.current) drawIcon(tabCanvas.current, 64, text, bg, fg, shape)
  }, [text, bg, fg, shape])

  const download = (px: number) => {
    const off = document.createElement('canvas')
    drawIcon(off, px, text, bg, fg, shape)
    off.toBlob((b) => b && saveBlob(b, `favicon-${px}x${px}.png`))
  }

  return (
    <div className="tool-layout">
      <div className="tool-controls">
        <label className="field">
          Letter, initials, or emoji
          <input
            type="text"
            value={text}
            onChange={(e) => setText(Array.from(e.target.value).slice(0, 2).join(''))}
            placeholder="T or ⚡"
          />
        </label>
        <div className="ink-dots">
          {PRESET_COLORS.map((hex) => (
            <button
              key={hex}
              type="button"
              className={`ink-dot ${bg.toLowerCase() === hex.toLowerCase() ? 'active' : ''}`}
              style={{ background: hex }}
              aria-label={`Use background ${hex}`}
              onClick={() => setBg(hex)}
            />
          ))}
        </div>
        <div className="field-row">
          <label>
            Background
            <div className="color-input">
              <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} />
              <code>{bg.toUpperCase()}</code>
            </div>
          </label>
          <label>
            Foreground
            <div className="color-input">
              <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} />
              <code>{fg.toUpperCase()}</code>
            </div>
          </label>
        </div>
        <div className="field-row">
          <label>
            Shape
            <select value={shape} onChange={(e) => setShape(e.target.value)}>
              <option value="rounded">Squircle</option>
              <option value="circle">Circle</option>
              <option value="square">Square</option>
            </select>
          </label>
          <label>
            Export size
            <select
              value={exportSize}
              onChange={(e) => setExportSize(Number(e.target.value))}
            >
              <option value={32}>32 × 32 (tab)</option>
              <option value={64}>64 × 64 (retina)</option>
              <option value={180}>180 × 180 (Apple)</option>
              <option value={256}>256 × 256 (HQ)</option>
              <option value={512}>512 × 512 (PWA)</option>
            </select>
          </label>
        </div>
        <button type="button" className="btn primary full" onClick={() => download(exportSize)}>
          <Download size={17} /> Download {exportSize}px PNG
        </button>
      </div>
      <div className="qr-preview">
        <canvas ref={canvas} className="favicon-canvas" />
        <div className="browser-tab-mock" aria-label="Browser tab preview">
          <canvas ref={tabCanvas} />
          <span>Your Website</span>
        </div>
        <small>Live browser tab &amp; {exportSize}×{exportSize} icon preview</small>
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Download } from 'lucide-react'
import { saveBlob } from '../core/media'

export default function QrTool() {
  const [value, setValue] = useState('https://toolbox.darki.online')
  const [size, setSize] = useState('512')
  const [dark, setDark] = useState('#0a192f')
  const [light, setLight] = useState('#ffffff')
  const [data, setData] = useState('')
  const [svg, setSvg] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const text = value.trim() || 'https://toolbox.darki.online'
    const opts = {
      width: Number(size),
      margin: 2,
      color: { dark: `${dark}ff`, light: `${light}ff` },
    }
    Promise.all([QRCode.toDataURL(text, opts), QRCode.toString(text, { ...opts, type: 'svg' })])
      .then(([url, svgText]) => {
        if (!active) return
        setData(url)
        setSvg(svgText)
        setError('')
      })
      .catch(() => {
        if (active) setError('Could not generate QR code for that input.')
      })
    return () => {
      active = false
    }
  }, [value, size, dark, light])

  const lowContrast = dark.toLowerCase() === light.toLowerCase()

  return (
    <div className="tool-layout">
      <div className="tool-controls">
        <label className="field">
          Text or URL
          <textarea
            rows={4}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Paste a URL, Wi-Fi config, or message"
          />
        </label>
        <label className="field">
          PNG resolution
          <select value={size} onChange={(e) => setSize(e.target.value)}>
            <option value="256">256 × 256 px</option>
            <option value="512">512 × 512 px</option>
            <option value="1024">1024 × 1024 px</option>
          </select>
        </label>
        <div className="field-row">
          <label>
            Module color
            <div className="color-input">
              <input type="color" value={dark} onChange={(e) => setDark(e.target.value)} />
              <code>{dark.toUpperCase()}</code>
            </div>
          </label>
          <label>
            Background
            <div className="color-input">
              <input type="color" value={light} onChange={(e) => setLight(e.target.value)} />
              <code>{light.toUpperCase()}</code>
            </div>
          </label>
        </div>
        {lowContrast && (
          <p className="warn" role="alert">
            Foreground and background match — scanners won&apos;t be able to read this QR code.
          </p>
        )}
        <div className="signature-actions">
          <button
            type="button"
            className="btn primary"
            disabled={!data}
            onClick={() => {
              const a = document.createElement('a')
              a.href = data
              a.download = `toolbox-qr-${size}.png`
              a.click()
            }}
          >
            <Download size={16} /> Download PNG
          </button>
          <button
            type="button"
            className="btn secondary"
            disabled={!svg}
            onClick={() => saveBlob(new Blob([svg], { type: 'image/svg+xml' }), 'toolbox-qr.svg')}
          >
            <Download size={16} /> Export SVG
          </button>
        </div>
        <p className="hint">Test your QR code with a phone camera before printing or sharing.</p>
      </div>
      <div className="qr-preview">
        {data ? (
          <img src={data} alt="Generated QR code" style={{ background: light }} />
        ) : (
          <span>{error || 'Preparing QR code…'}</span>
        )}
        <strong>Live preview</strong>
        <small>Generated locally · PNG &amp; vector SVG</small>
      </div>
    </div>
  )
}

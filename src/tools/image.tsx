import { useEffect, useState } from 'react'
import { Check, Download, Image as ImageIcon } from 'lucide-react'
import { Upload, useImageFile, saveBlob } from '../core/media'
import { fitImageDimensions } from '../core/logic'

export default function ImageTool() {
  const { file, src, setFile } = useImageFile()
  const [naturalState, setNaturalState] = useState<{ src: string; w: number; h: number } | null>(null)
  const [w, setW] = useState('1280')
  const [h, setH] = useState('1280')
  const [quality, setQuality] = useState(0.84)
  const [format, setFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg')
  const [keep, setKeep] = useState(true)
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  useEffect(() => {
    if (!src) return
    const img = new Image()
    img.onload = () => setNaturalState({ src, w: img.width, h: img.height })
    img.src = src
  }, [src])

  const natural = naturalState && naturalState.src === src ? naturalState : null

  const targetDims = natural
    ? fitImageDimensions(natural.w, natural.h, Number(w), Number(h), keep)
    : null

  const process = () => {
    if (!src) return
    setStatus(null)
    const img = new Image()
    img.onload = () => {
      const { width, height } = fitImageDimensions(img.width, img.height, Number(w), Number(h), keep)
      const c = document.createElement('canvas')
      c.width = width
      c.height = height
      const ctx = c.getContext('2d')
      if (!ctx) {
        setStatus({ kind: 'err', text: 'Canvas is unavailable in this browser.' })
        return
      }
      if (format === 'image/jpeg') {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, width, height)
      }
      ctx.drawImage(img, 0, 0, width, height)
      const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg'
      c.toBlob(
        (blob) => {
          if (!blob) {
            setStatus({ kind: 'err', text: 'Could not encode this image format.' })
            return
          }
          saveBlob(blob, `toolbox-${width}x${height}.${ext}`)
          setStatus({
            kind: 'ok',
            text: `Saved ${width} × ${height} ${ext.toUpperCase()} · ${(blob.size / 1024).toFixed(1)} KB.`,
          })
        },
        format,
        quality,
      )
    }
    img.onerror = () => setStatus({ kind: 'err', text: 'Could not read the selected image.' })
    img.src = src
  }

  return (
    <div className="tool-layout">
      <div className="tool-controls">
        <Upload
          onFiles={(f) => {
            if (!f[0]) return
            setFile(f[0])
            setStatus(null)
          }}
        />
        {file && (
          <p className="file-line">
            <Check size={15} />
            {file.name} · {(file.size / 1024).toFixed(0)} KB
            {natural ? ` · ${natural.w}×${natural.h}` : ''}
          </p>
        )}
        <div className="field-row">
          <label>
            Max width (px)
            <input type="number" min="1" max="8000" value={w} onChange={(e) => setW(e.target.value)} />
          </label>
          <label>
            Max height (px)
            <input type="number" min="1" max="8000" value={h} onChange={(e) => setH(e.target.value)} />
          </label>
        </div>
        <label className="check-line">
          <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} />
          Keep aspect ratio
        </label>
        <label className="field">
          Output format
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as 'image/jpeg' | 'image/png' | 'image/webp')}
          >
            <option value="image/jpeg">JPEG — universal &amp; compact</option>
            <option value="image/webp">WebP — smallest modern format</option>
            <option value="image/png">PNG — lossless &amp; transparent</option>
          </select>
        </label>
        {format !== 'image/png' && (
          <label className="field">
            Quality · {Math.round(quality * 100)}%
            <input
              type="range"
              min="0.2"
              max="1"
              step="0.02"
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
            />
          </label>
        )}
        <button type="button" className="btn primary full" disabled={!src} onClick={process}>
          <Download size={17} /> Resize &amp; export
        </button>
        {status && (
          <p className={status.kind === 'err' ? 'error' : 'success'} role="status">
            {status.text}
          </p>
        )}
      </div>
      <div className="preview-panel">
        <div className="preview-heading">
          <span>Preview</span>
          <span className="muted">
            {targetDims ? `Output ${targetDims.width} × ${targetDims.height} px` : 'No image selected'}
          </span>
        </div>
        {src ? (
          <img className="image-preview" src={src} alt="Selected preview" />
        ) : (
          <div className="empty-preview">
            <ImageIcon size={34} />
            <span>Drop an image to resize or convert it</span>
          </div>
        )}
      </div>
    </div>
  )
}

import { useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Download, FileImage, Trash2, X } from 'lucide-react'
import { Upload } from '../core/media'

type ImageEntry = { id: number; file: File }

async function loadImageDataUrl(file: File): Promise<{ dataUrl: string; w: number; h: number }> {
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = new Image()
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('Could not decode image.'))
      img.src = objectUrl
    })
    const canvas = document.createElement('canvas')
    canvas.width = img.width
    canvas.height = img.height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas unavailable')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0)
    return { dataUrl: canvas.toDataURL('image/jpeg', 0.92), w: img.width, h: img.height }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

export default function PdfTool() {
  const nextId = useRef(1)
  const [entries, setEntries] = useState<ImageEntry[]>([])
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  const move = (index: number, offset: number) =>
    setEntries((current) => {
      const next = [...current]
      const target = index + offset
      if (target < 0 || target >= next.length) return current
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })

  const create = async () => {
    if (!entries.length) return
    setBusy(true)
    setStatus(null)
    try {
      const { jsPDF } = await import('jspdf')
      const pdf = new jsPDF({ orientation, unit: 'pt', format: 'a4' })
      const pw = pdf.internal.pageSize.getWidth()
      const ph = pdf.internal.pageSize.getHeight()
      for (let i = 0; i < entries.length; i++) {
        const { dataUrl, w, h } = await loadImageDataUrl(entries[i].file)
        if (i > 0) pdf.addPage('a4', orientation)
        const scale = Math.min(pw / w, ph / h)
        pdf.addImage(dataUrl, 'JPEG', (pw - w * scale) / 2, (ph - h * scale) / 2, w * scale, h * scale)
      }
      pdf.save('toolbox-images.pdf')
      setStatus({
        kind: 'ok',
        text: `Created ${entries.length}-page A4 PDF and started download.`,
      })
    } catch {
      setStatus({
        kind: 'err',
        text: 'Could not convert one of those files. Try JPG, PNG, or WebP images.',
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="single-tool">
      <Upload
        multiple
        onFiles={(incoming) => {
          if (!incoming.length) return
          const added = incoming.map((file) => ({ id: nextId.current++, file }))
          setEntries((current) => [...current, ...added])
          setStatus(null)
        }}
      />
      <label className="field">
        Page orientation
        <select
          value={orientation}
          onChange={(e) => setOrientation(e.target.value as 'portrait' | 'landscape')}
        >
          <option value="portrait">Portrait (A4 vertical)</option>
          <option value="landscape">Landscape (A4 horizontal)</option>
        </select>
      </label>
      <p className="hint">
        Add one or more photos (JPG, PNG, or WebP). Reorder them below — each image becomes one A4
        page.
      </p>
      {entries.length > 0 && (
        <div className="file-list">
          {entries.map((entry, i) => (
            <div className="file-list-item" key={entry.id}>
              <FileImage size={17} />
              <span>
                {i + 1}. {entry.file.name}
              </span>
              <small>{(entry.file.size / 1024).toFixed(0)} KB</small>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Move ${entry.file.name} up`}
                disabled={i === 0}
                onClick={() => move(i, -1)}
              >
                <ArrowUp size={14} />
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Move ${entry.file.name} down`}
                disabled={i === entries.length - 1}
                onClick={() => move(i, 1)}
              >
                <ArrowDown size={14} />
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Remove ${entry.file.name}`}
                onClick={() => setEntries((current) => current.filter((item) => item.id !== entry.id))}
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="signature-actions">
        <button
          type="button"
          className="btn primary"
          disabled={!entries.length || busy}
          onClick={create}
        >
          <Download size={17} />
          {busy
            ? 'Creating PDF…'
            : `Create PDF · ${entries.length} image${entries.length === 1 ? '' : 's'}`}
        </button>
        {entries.length > 0 && (
          <button
            type="button"
            className="btn secondary"
            disabled={busy}
            onClick={() => {
              setEntries([])
              setStatus(null)
            }}
          >
            <Trash2 size={15} /> Clear
          </button>
        )}
      </div>
      {status && (
        <p className={status.kind === 'err' ? 'error' : 'success'} role="status">
          {status.text}
        </p>
      )}
    </div>
  )
}

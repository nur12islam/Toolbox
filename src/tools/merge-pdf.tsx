import { useRef, useState } from 'react'
import { PDFDocument } from 'pdf-lib'
import { ArrowDown, ArrowUp, Download, FileText, Trash2, X } from 'lucide-react'
import { PdfPicker, saveFile } from '../core/pdf'

type PdfEntry = { id: number; file: File }

export default function MergePdfTool() {
  const nextId = useRef(1)
  const [entries, setEntries] = useState<PdfEntry[]>([])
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

  const merge = async () => {
    if (entries.length < 2) return
    setBusy(true)
    setStatus(null)
    try {
      const output = await PDFDocument.create()
      let totalPages = 0
      for (const entry of entries) {
        const source = await PDFDocument.load(await entry.file.arrayBuffer())
        const pages = await output.copyPages(source, source.getPageIndices())
        pages.forEach((page) => output.addPage(page))
        totalPages += pages.length
      }
      const bytes = await output.save()
      saveFile(
        new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' }),
        'toolbox-merged.pdf',
      )
      setStatus({
        kind: 'ok',
        text: `Merged ${entries.length} PDFs (${totalPages} page${totalPages === 1 ? '' : 's'}) and started download.`,
      })
    } catch {
      setStatus({
        kind: 'err',
        text: 'One of these PDFs could not be read. Password-protected or damaged PDFs are not supported.',
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="single-tool">
      <PdfPicker
        multiple
        onFiles={(incoming) => {
          if (!incoming.length) return
          const added = incoming.map((file) => ({ id: nextId.current++, file }))
          setEntries((current) => [...current, ...added])
          setStatus(null)
        }}
      />
      <p className="hint">
        Add two or more PDFs, arrange them with the arrow buttons, then merge them into one file.
      </p>
      {entries.length > 0 && (
        <div className="file-list">
          {entries.map((entry, index) => (
            <div className="file-list-item" key={entry.id}>
              <FileText size={17} />
              <span>
                {index + 1}. {entry.file.name}
              </span>
              <small>{(entry.file.size / 1024).toFixed(0)} KB</small>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Move ${entry.file.name} up`}
                disabled={index === 0}
                onClick={() => move(index, -1)}
              >
                <ArrowUp size={14} />
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Move ${entry.file.name} down`}
                disabled={index === entries.length - 1}
                onClick={() => move(index, 1)}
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
          disabled={entries.length < 2 || busy}
          onClick={merge}
        >
          <Download size={17} />
          {busy ? 'Merging…' : `Merge ${entries.length} PDF${entries.length === 1 ? '' : 's'}`}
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
            <Trash2 size={15} /> Clear all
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

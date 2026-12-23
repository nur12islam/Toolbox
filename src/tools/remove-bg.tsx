import { useEffect, useRef, useState } from 'react'
import { Check, Cpu, Download, Eraser, RotateCcw, Sparkles } from 'lucide-react'
import { SegmentedControl } from '../glass/Controls'
import { saveFile } from '../core/pdf'
import {
  BG_BACKDROPS,
  BG_MODELS,
  SOFT_WARN_BYTES,
  SOFT_WARN_DIMENSION,
  buildBgOutputFilename,
  formatBytes,
  isSupportedBgImageType,
  type BgModelMode,
} from '../core/bg-logic'
import type { BgWorkerMessage, BgWorkerRequest } from './bg-remove.worker'

type ProgressState = {
  percent: number
  detail: string
  stage: 'loading-model' | 'inferring' | 'compositing'
}

type ResultMeta = {
  blob: Blob
  width: number
  height: number
  device: 'webgpu' | 'wasm'
  elapsedMs: number
  mode: BgModelMode
}

export default function BackgroundRemoverTool() {
  const [file, setFile] = useState<File | null>(null)
  const [originalUrl, setOriginalUrl] = useState('')
  const [naturalDims, setNaturalDims] = useState<{ w: number; h: number } | null>(null)
  const [drag, setDrag] = useState(false)
  const [mode, setMode] = useState<BgModelMode>('portrait')
  const [backdropId, setBackdropId] = useState<string>('transparent')
  const [customColor, setCustomColor] = useState('#FFFFFF')
  const [viewMode, setViewMode] = useState<'cutout' | 'original'>('cutout')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<ProgressState | null>(null)
  const [result, setResult] = useState<ResultMeta | null>(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  const workerRef = useRef<Worker | null>(null)
  const jobIdRef = useRef(0)

  useEffect(() => {
    return () => {
      if (workerRef.current) {
        workerRef.current.terminate()
        workerRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    return () => {
      if (originalUrl) URL.revokeObjectURL(originalUrl)
    }
  }, [originalUrl])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const activeColor =
    backdropId === 'custom'
      ? customColor
      : BG_BACKDROPS.find((b) => b.id === backdropId)?.color ?? null

  const getWorker = () => {
    if (!workerRef.current) {
      workerRef.current = new Worker(new URL('./bg-remove.worker.ts', import.meta.url), {
        type: 'module',
      })
    }
    return workerRef.current
  }

  const pickFile = (next: File | null) => {
    if (next && !isSupportedBgImageType(next.type)) {
      setStatus({ kind: 'err', text: 'Please select a JPG, PNG, or WebP image.' })
      return
    }
    setFile(next)
    setResult(null)
    setPreviewUrl('')
    setNaturalDims(null)
    setStatus(null)
    setProgress(null)
    setViewMode('cutout')
    if (next) {
      const nextUrl = URL.createObjectURL(next)
      setOriginalUrl(nextUrl)
      const img = new Image()
      img.onload = () => setNaturalDims({ w: img.width, h: img.height })
      img.src = nextUrl
    } else {
      setOriginalUrl('')
    }
  }

  const resetAll = () => {
    if (busy) return
    pickFile(null)
  }

  const runRemoval = () => {
    if (!file || busy) return
    const worker = getWorker()
    const jobId = ++jobIdRef.current
    setBusy(true)
    setStatus(null)
    setProgress({
      percent: 4,
      stage: 'loading-model',
      detail: `Starting ${BG_MODELS[mode].label} model locally…`,
    })

    worker.onmessage = (event: MessageEvent<BgWorkerMessage>) => {
      const msg = event.data
      if (msg.id !== jobId) return
      if (msg.type === 'progress') {
        setProgress({ percent: msg.percent, detail: msg.detail, stage: msg.stage })
      } else if (msg.type === 'done') {
        setBusy(false)
        setProgress(null)
        setResult({
          blob: msg.blob,
          width: msg.width,
          height: msg.height,
          device: msg.device,
          elapsedMs: msg.elapsedMs,
          mode: msg.mode,
        })
        setPreviewUrl(URL.createObjectURL(msg.blob))
        setViewMode('cutout')
        const secs = (msg.elapsedMs / 1000).toFixed(1)
        const engine = msg.device === 'webgpu' ? 'WebGPU' : 'WASM CPU'
        setStatus({
          kind: 'ok',
          text: `Done in ${secs}s · ${msg.width} × ${msg.height} px · Processed locally via ${engine}.`,
        })
      } else if (msg.type === 'error') {
        setBusy(false)
        setProgress(null)
        const friendly = /failed to fetch|networkerror/i.test(msg.message || '')
          ? 'Could not download the local AI model (network or blocker interrupted the one-time fetch from huggingface.co / cdn.jsdelivr.net). Please check your connection, disable ad-blockers for this tab, and retry.'
          : msg.message || 'Could not remove background locally. Try another image or mode.'
        setStatus({
          kind: 'err',
          text: friendly,
        })
      }
    }

    worker.onerror = () => {
      setBusy(false)
      setProgress(null)
      setStatus({
        kind: 'err',
        text: 'The local AI worker hit an unexpected error. Refresh and try again.',
      })
    }

    const req: BgWorkerRequest = { id: jobId, imageBlob: file, mode }
    worker.postMessage(req)
  }

  const downloadCutout = async () => {
    if (!result || !file) return
    const filename = buildBgOutputFilename(file.name, backdropId)
    if (!activeColor) {
      saveFile(result.blob, filename)
      return
    }
    const bitmap = await createImageBitmap(result.blob)
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      bitmap.close()
      saveFile(result.blob, filename)
      return
    }
    ctx.fillStyle = activeColor
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bitmap, 0, 0)
    bitmap.close()
    canvas.toBlob((blob) => {
      if (blob) saveFile(blob, filename)
    }, 'image/png')
  }

  const largeFileWarning =
    file &&
    (file.size > SOFT_WARN_BYTES ||
      (naturalDims && Math.max(naturalDims.w, naturalDims.h) > SOFT_WARN_DIMENSION))

  const modelMeta = BG_MODELS[mode]

  return (
    <div className="tool-layout">
      <div className="tool-controls">
        <label
          className={`dropzone ${drag ? 'drag' : ''}`}
          onDragOver={(e) => {
            e.preventDefault()
            setDrag(true)
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDrag(false)
            const dropped = Array.from(e.dataTransfer.files).find((f) =>
              isSupportedBgImageType(f.type),
            )
            if (dropped) pickFile(dropped)
            else if (e.dataTransfer.files.length) {
              setStatus({ kind: 'err', text: 'Only JPG, PNG, and WebP images are supported.' })
            }
          }}
        >
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => {
              pickFile(event.target.files?.[0] || null)
              event.currentTarget.value = ''
            }}
          />
          <span className="upload-icon">
            <Eraser size={22} />
          </span>
          <strong>{file ? file.name : 'Drop an image here'}</strong>
          <span>
            or <u>browse files</u>
          </span>
          <small>JPG, PNG, or WebP · Stays 100% on your device</small>
        </label>

        {file && (
          <p className="file-line">
            <Check size={15} />
            {formatBytes(file.size)}
            {naturalDims ? ` · ${naturalDims.w} × ${naturalDims.h} px` : ''}
          </p>
        )}

        {largeFileWarning && (
          <p className="warn" role="status">
            Large image detected — processing runs locally in RAM and may take longer on mobile.
          </p>
        )}

        <div className="field">
          <span>Model mode</span>
          <SegmentedControl<BgModelMode>
            size="sm"
            ariaLabel="Background removal model"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'portrait', label: 'Portrait (~25 MB)' },
              { value: 'object', label: 'Objects (~4.7 MB)' },
            ]}
          />
          <span className="hint">
            <Cpu size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            {modelMeta.description}{' '}
            <span style={{ whiteSpace: 'nowrap' }}>({modelMeta.license})</span>
          </span>
        </div>

        <button
          type="button"
          className="btn primary full"
          disabled={!file || busy}
          onClick={runRemoval}
        >
          <Sparkles size={17} />
          {busy ? 'Processing locally…' : result ? 'Re-run cutout' : 'Remove background'}
        </button>

        {progress && (
          <div className="bg-progress" role="status" aria-live="polite">
            <div className="bg-progress-head">
              <span>{progress.detail}</span>
              <span>{progress.percent}%</span>
            </div>
            <div className="bg-progress-track">
              <div
                className="bg-progress-fill"
                style={{ width: `${Math.max(4, progress.percent)}%` }}
              />
            </div>
          </div>
        )}

        {result && (
          <div className="field">
            <span>Backdrop fill (instant preview &amp; export)</span>
            <div className="bg-backdrop-row" role="group" aria-label="Backdrop color">
              {BG_BACKDROPS.map((bp) => (
                <button
                  key={bp.id}
                  type="button"
                  className={`bg-backdrop-chip ${backdropId === bp.id ? 'active' : ''}`}
                  onClick={() => setBackdropId(bp.id)}
                  aria-pressed={backdropId === bp.id}
                >
                  <span
                    className={`bg-backdrop-swatch ${bp.color === null ? 'checker' : ''}`}
                    style={bp.color ? { background: bp.color } : undefined}
                  />
                  <span>{bp.label}</span>
                </button>
              ))}
              <label
                className={`bg-backdrop-chip ${backdropId === 'custom' ? 'active' : ''}`}
                aria-label="Custom backdrop color"
              >
                <input
                  type="color"
                  value={customColor}
                  onChange={(e) => {
                    setCustomColor(e.target.value.toUpperCase())
                    setBackdropId('custom')
                  }}
                  className="bg-backdrop-color-input"
                />
                <span>Custom</span>
              </label>
            </div>
          </div>
        )}

        {result && (
          <div className="signature-actions">
            <button type="button" className="btn primary" onClick={downloadCutout}>
              <Download size={17} />
              Download PNG
            </button>
            <button type="button" className="btn secondary" onClick={resetAll} disabled={busy}>
              <RotateCcw size={15} />
              Clear
            </button>
          </div>
        )}

        {status && (
          <p className={status.kind === 'err' ? 'error' : 'success'} role="status">
            {status.text}
          </p>
        )}

        <p className="hint">
          Your photo never leaves this device. On first use, the open-source {modelMeta.repo}{' '}
          model ({modelMeta.approxMB}) downloads once and is cached in your browser for offline use.
        </p>
      </div>

      <div className="preview-panel">
        <div className="preview-heading">
          <span>{result ? (viewMode === 'cutout' ? 'Cutout result' : 'Original image') : 'Preview'}</span>
          {result ? (
            <div style={{ width: 170 }}>
              <SegmentedControl<'cutout' | 'original'>
                size="sm"
                ariaLabel="Compare original and cutout"
                value={viewMode}
                onChange={setViewMode}
                options={[
                  { value: 'cutout', label: 'Cutout' },
                  { value: 'original', label: 'Original' },
                ]}
              />
            </div>
          ) : (
            <span className="muted">On-device AI · WebGPU / WASM</span>
          )}
        </div>

        {result && previewUrl ? (
          <img
            className={`image-preview ${viewMode === 'cutout' && activeColor ? 'solid-backdrop' : ''}`}
            style={
              viewMode === 'cutout' && activeColor ? { background: activeColor } : undefined
            }
            src={viewMode === 'cutout' ? previewUrl : originalUrl}
            alt={viewMode === 'cutout' ? 'Background removed preview' : 'Original uploaded image'}
          />
        ) : originalUrl ? (
          <img className="image-preview" src={originalUrl} alt="Uploaded preview" />
        ) : (
          <div className="empty-preview">
            <Eraser size={34} />
            <span>Drop a photo, pick Portrait or Objects, and remove its background locally</span>
          </div>
        )}
      </div>
    </div>
  )
}

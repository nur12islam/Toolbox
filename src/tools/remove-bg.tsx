import { useEffect, useRef, useState } from 'react'
import { Check, Download, Eraser } from 'lucide-react'
import { saveFile } from '../core/pdf'

export default function BackgroundRemoverTool() {
  const [file, setFile] = useState<File | null>(null)
  const [drag, setDrag] = useState(false)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const [result, setResult] = useState<Blob | null>(null)
  const turnstileRef = useRef<HTMLDivElement>(null)
  const [turnstileToken, setTurnstileToken] = useState('')
  const turnstileWidgetId = useRef('')
  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined

  useEffect(() => {
    if (!siteKey || !turnstileRef.current) return
    let widgetId: string | undefined
    const mount = () => {
      if (!window.turnstile || !turnstileRef.current) return
      widgetId = window.turnstile.render(turnstileRef.current, {
        sitekey: siteKey,
        callback: (token) => setTurnstileToken(token),
        'expired-callback': () => setTurnstileToken(''),
        'error-callback': () => setTurnstileToken(''),
      })
      turnstileWidgetId.current = widgetId
    }
    const existing = document.querySelector<HTMLScriptElement>('script[data-turnstile]')
    if (window.turnstile) mount()
    else if (existing) existing.addEventListener('load', mount, { once: true })
    else {
      const script = document.createElement('script')
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      script.async = true
      script.defer = true
      script.dataset.turnstile = 'true'
      script.addEventListener('load', mount, { once: true })
      document.head.append(script)
    }
    return () => {
      if (widgetId) window.turnstile?.remove(widgetId)
    }
  }, [siteKey])

  const [preview, setPreview] = useState('')
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [preview])

  const pickFile = (next: File | null) => {
    setFile(next)
    setTurnstileToken('')
    setResult(null)
    setPreview('')
    setStatus(null)
  }

  const process = async () => {
    if (!file) return
    setBusy(true)
    setStatus(null)
    try {
      const form = new FormData()
      form.append('image_file', file)
      form.append('cf-turnstile-response', turnstileToken)
      const response = await fetch('/api/remove-background', { method: 'POST', body: form })
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null
        setStatus({
          kind: 'err',
          text:
            payload?.error ||
            (response.status === 404
              ? 'This API requires the Cloudflare Pages deployment and REMOVEBG_API_KEY secret.'
              : 'remove.bg could not process this image. Try another image or check the API account.'),
        })
        return
      }
      const blob = await response.blob()
      setResult(blob)
      setPreview(URL.createObjectURL(blob))
      const credits = response.headers.get('X-Credits-Charged')
      setStatus({
        kind: 'ok',
        text: credits
          ? `Background removed using ${credits} remove.bg credit${credits === '1' ? '' : 's'}.`
          : 'Background removed. Your transparent PNG is ready.',
      })
    } catch {
      setStatus({
        kind: 'err',
        text: 'Could not reach the background-removal service. Deploy on Cloudflare Pages with REMOVEBG_API_KEY.',
      })
    } finally {
      setBusy(false)
      setTurnstileToken('')
      if (turnstileWidgetId.current) window.turnstile?.reset(turnstileWidgetId.current)
    }
  }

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
              /^image\/(jpeg|png|webp)$/.test(f.type),
            )
            if (dropped) pickFile(dropped)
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
          <small>JPG, PNG, or WebP · Maximum 22 MB</small>
        </label>
        {file && (
          <p className="file-line">
            <Check size={15} />
            {(file.size / 1024 / 1024).toFixed(2)} MB selected
          </p>
        )}
        {siteKey ? (
          <div ref={turnstileRef} aria-label="Security verification" />
        ) : (
          <p className="warn" role="status">
            Background removal is temporarily unavailable because its Cloudflare Turnstile key is
            not configured in this environment.
          </p>
        )}
        <button
          type="button"
          className="btn primary full"
          disabled={!file || !turnstileToken || busy || file.size > 22 * 1024 * 1024}
          onClick={process}
        >
          <Eraser size={17} />
          {busy ? 'Removing background…' : 'Remove background'}
        </button>
        {file && file.size > 22 * 1024 * 1024 && (
          <p className="error" role="alert">
            This image exceeds remove.bg&apos;s 22 MB upload limit.
          </p>
        )}
        {preview && (
          <button
            type="button"
            className="btn secondary full"
            onClick={() => result && saveFile(result, 'toolbox-background-removed.png')}
          >
            <Download size={17} />
            Download transparent PNG
          </button>
        )}
        {status && (
          <p className={status.kind === 'err' ? 'error' : 'success'} role="status">
            {status.text}
          </p>
        )}
        <p className="hint">
          Images are sent to remove.bg via the Cloudflare Function. The API key stays server-side.
        </p>
      </div>
      <div className="preview-panel">
        <div className="preview-heading">
          <span>Transparent result</span>
          <span className="muted">Powered by remove.bg</span>
        </div>
        {preview ? (
          <img className="image-preview" src={preview} alt="Background removed preview" />
        ) : (
          <div className="empty-preview">
            <Eraser size={34} />
            <span>Drop an image, verify, and cut out the background</span>
          </div>
        )}
      </div>
    </div>
  )
}

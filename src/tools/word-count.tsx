import { useState } from 'react'
import { Check, Copy, RotateCcw } from 'lucide-react'
import { countText } from '../core/logic'

export default function WordCounterTool() {
  const [text, setText] = useState('')
  const [copied, setCopied] = useState<'idle' | 'ok' | 'err'>('idle')
  const stats = countText(text)
  const metrics = [
    ['Words', stats.words],
    ['Characters', stats.chars],
    ['No spaces', stats.charsNoSpaces],
    ['Sentences', stats.sentences],
    ['Paragraphs', stats.paragraphs],
    ['Reading time', stats.minutes ? `${stats.minutes} min` : '—'],
  ]

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied('ok')
    } catch {
      setCopied('err')
    }
    window.setTimeout(() => setCopied('idle'), 1600)
  }

  return (
    <div className="single-tool">
      <label className="field">
        Paste or type your text
        <textarea
          className="word-input"
          rows={10}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Start typing or paste your draft here…"
        />
      </label>
      <div className="word-metrics">
        {metrics.map(([label, value]) => (
          <div className="word-metric" key={label}>
            <strong>{value}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>
      <div className="signature-actions">
        <button type="button" className="btn secondary" disabled={!text} onClick={() => setText('')}>
          <RotateCcw size={16} />
          Clear
        </button>
        <button type="button" className="btn primary" disabled={!text} onClick={copyText}>
          {copied === 'ok' ? <Check size={16} /> : <Copy size={16} />}
          {copied === 'ok' ? 'Copied!' : copied === 'err' ? 'Copy failed' : 'Copy text'}
        </button>
        <button
          type="button"
          className="btn secondary"
          disabled={!text}
          onClick={() => setText((t) => t.toUpperCase())}
        >
          UPPER
        </button>
        <button
          type="button"
          className="btn secondary"
          disabled={!text}
          onClick={() => setText((t) => t.toLowerCase())}
        >
          lower
        </button>
        <button
          type="button"
          className="btn secondary"
          disabled={!text}
          onClick={() => setText((t) => t.replace(/[ \t]+/g, ' ').trim())}
        >
          Trim spaces
        </button>
      </div>
      <p className="hint">Reading time is estimated at 200 words per minute. Runs locally.</p>
    </div>
  )
}

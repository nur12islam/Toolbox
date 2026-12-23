import { useState } from 'react'
import { ArrowLeftRight } from 'lucide-react'
import { CopyButton } from '../core/CopyButton'

const PRESETS: [string, string, string][] = [
  ['Aurora', '#35f0a6', '#0a84ff'],
  ['Sunset', '#ff9500', '#ff2d6f'],
  ['Iris', '#5856d6', '#af52de'],
  ['Ocean', '#30b0c7', '#0a47a3'],
]

export default function GradientTool() {
  const [a, setA] = useState('#35f0a6')
  const [b, setB] = useState('#0a84ff')
  const [mode, setMode] = useState<'linear' | 'radial'>('linear')
  const [angle, setAngle] = useState(135)

  const css =
    mode === 'linear'
      ? `linear-gradient(${angle}deg, ${a} 0%, ${b} 100%)`
      : `radial-gradient(circle at 50% 45%, ${a} 0%, ${b} 100%)`

  return (
    <div className="gradient-lab">
      <div className="gradient-preview" style={{ background: css }} />
      <div className="preset-pills">
        {PRESETS.map(([name, c1, c2]) => (
          <button
            key={name}
            type="button"
            className="rg-btn rg-btn-sm rg-btn-clear"
            onClick={() => {
              setA(c1)
              setB(c2)
            }}
          >
            <span
              style={{
                width: 12,
                height: 12,
                borderRadius: 99,
                background: `linear-gradient(135deg, ${c1}, ${c2})`,
              }}
            />
            {name}
          </button>
        ))}
        <button
          type="button"
          className="rg-btn rg-btn-sm rg-btn-clear"
          onClick={() => {
            setA(b)
            setB(a)
          }}
        >
          <ArrowLeftRight size={13} /> Swap
        </button>
      </div>
      <div className="field-row">
        <label>
          Start color
          <div className="color-input">
            <input type="color" value={a} onChange={(e) => setA(e.target.value)} />
            <code>{a.toUpperCase()}</code>
          </div>
        </label>
        <label>
          End color
          <div className="color-input">
            <input type="color" value={b} onChange={(e) => setB(e.target.value)} />
            <code>{b.toUpperCase()}</code>
          </div>
        </label>
      </div>
      <div className="field-row">
        <label>
          Type
          <select value={mode} onChange={(e) => setMode(e.target.value as 'linear' | 'radial')}>
            <option value="linear">Linear</option>
            <option value="radial">Radial</option>
          </select>
        </label>
        {mode === 'linear' && (
          <label>
            Angle · {angle}°
            <input
              type="range"
              min="0"
              max="360"
              value={angle}
              onChange={(e) => setAngle(Number(e.target.value))}
            />
          </label>
        )}
      </div>
      <div className="copy-row">
        <div>
          <small>CSS BACKGROUND</small>
          <code>background: {css};</code>
        </div>
        <CopyButton text={`background: ${css};`} label="Copy CSS" />
      </div>
    </div>
  )
}

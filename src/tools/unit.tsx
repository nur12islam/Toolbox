import { useState } from 'react'
import { ArrowLeftRight, Check, Copy } from 'lucide-react'
import { convertUnit, getUnitGroupLabel, getUnits, unitGroupNames } from '../core/logic'

export default function UnitConverterTool() {
  const [group, setGroup] = useState('Length')
  const [value, setValue] = useState('1')
  const units = getUnits(group)
  const [from, setFrom] = useState(units[0])
  const [to, setTo] = useState(units[1])
  const [copied, setCopied] = useState<'idle' | 'ok' | 'err'>('idle')

  const result =
    Number.isFinite(Number(value)) && value.trim() !== ''
      ? convertUnit(Number(value), from, to, group)
      : NaN

  const formatted = Number.isFinite(result)
    ? new Intl.NumberFormat(undefined, { maximumSignificantDigits: 10 }).format(result)
    : '—'

  const changeGroup = (next: string) => {
    setGroup(next)
    const nextUnits = getUnits(next)
    setFrom(nextUnits[0])
    setTo(nextUnits[1] || nextUnits[0])
  }

  const copyResult = async () => {
    try {
      await navigator.clipboard.writeText(String(result))
      setCopied('ok')
    } catch {
      setCopied('err')
    }
    window.setTimeout(() => setCopied('idle'), 1600)
  }

  return (
    <div className="single-tool unit-tool">
      <div className="preset-pills" role="group" aria-label="Measurement category">
        {unitGroupNames.map((key) => (
          <button
            key={key}
            type="button"
            className={`rg-btn rg-btn-sm ${group === key ? 'rg-btn-prominent' : 'rg-btn-clear'}`}
            onClick={() => changeGroup(key)}
          >
            {getUnitGroupLabel(key)}
          </button>
        ))}
      </div>
      <label className="field">
        Value
        <input
          type="number"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Enter a number"
        />
      </label>
      <div className="field-row">
        <label>
          From
          <select value={from} onChange={(event) => setFrom(event.target.value)}>
            {units.map((unit) => (
              <option key={unit}>{unit}</option>
            ))}
          </select>
        </label>
        <label>
          To
          <select value={to} onChange={(event) => setTo(event.target.value)}>
            {units.map((unit) => (
              <option key={unit}>{unit}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="unit-result">
        <span>CONVERTED VALUE</span>
        <strong>{formatted}</strong>
        <small>{to}</small>
      </div>
      <div className="signature-actions">
        <button
          type="button"
          className="btn secondary"
          onClick={() => {
            setFrom(to)
            setTo(from)
          }}
        >
          <ArrowLeftRight size={15} /> Swap units
        </button>
        <button
          type="button"
          className="btn primary"
          disabled={!Number.isFinite(result)}
          onClick={copyResult}
        >
          {copied === 'ok' ? <Check size={16} /> : <Copy size={16} />}
          {copied === 'ok' ? 'Copied!' : copied === 'err' ? 'Copy failed' : 'Copy result'}
        </button>
      </div>
      <p className="hint">
        Standard metric, customary, decimal (KB), and binary (KiB) unit definitions.
      </p>
    </div>
  )
}

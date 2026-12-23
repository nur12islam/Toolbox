import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

/** Pointer-tracked specular highlight helper mirroring rust-glass PressEffect::apply */
export function trackPointerGlow(event: React.PointerEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect()
  const x = ((event.clientX - rect.left) / Math.max(rect.width, 1)) * 100
  const y = ((event.clientY - rect.top) / Math.max(rect.height, 1)) * 100
  event.currentTarget.style.setProperty('--px', `${x.toFixed(1)}%`)
  event.currentTarget.style.setProperty('--py', `${y.toFixed(1)}%`)
}

export interface SegmentedOption<T extends string> {
  value: T
  label: string
}

/** Liquid Glass segmented control with sliding lens thumb */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = 'md',
}: {
  options: SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
  ariaLabel: string
  size?: 'sm' | 'md'
}) {
  const trackRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<Map<string, HTMLButtonElement>>(new Map())
  const [thumb, setThumb] = useState<{ left: number; width: number } | null>(null)

  const measure = useCallback(() => {
    const track = trackRef.current
    const el = itemRefs.current.get(value)
    if (!track || !el) return
    const tr = track.getBoundingClientRect()
    const er = el.getBoundingClientRect()
    setThumb({ left: er.left - tr.left, width: er.width })
  }, [value])

  useLayoutEffect(() => {
    measure()
  }, [measure, options.length])

  useEffect(() => {
    const ro = new ResizeObserver(measure)
    if (trackRef.current) ro.observe(trackRef.current)
    return () => ro.disconnect()
  }, [measure])

  return (
    <div
      ref={trackRef}
      className={`rg-segmented ${size === 'sm' ? 'rg-segmented-sm' : ''}`}
      role="radiogroup"
      aria-label={ariaLabel}
    >
      {thumb && (
        <span
          className="rg-segmented-thumb"
          aria-hidden="true"
          style={{
            width: `${thumb.width}px`,
            transform: `translateX(${thumb.left}px)`,
          }}
        />
      )}
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            className={`rg-segmented-item ${active ? 'active' : ''}`}
            ref={(el) => {
              if (el) itemRefs.current.set(opt.value, el)
              else itemRefs.current.delete(opt.value)
            }}
            onClick={() => onChange(opt.value)}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

/** Liquid Glass pill toggle switch (exact #34C759 active state from rust-glass) */
export function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
  icon,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  description?: string
  icon?: ReactNode
}) {
  return (
    <label className="rg-setting-row">
      <div className="rg-setting-lead">
        {icon && <span className="rg-setting-icon">{icon}</span>}
        <span className="rg-setting-text">
          <span className="rg-setting-title">{label}</span>
          {description && <span className="rg-setting-desc">{description}</span>}
        </span>
      </div>
      <span className={`rg-switch ${checked ? 'on' : ''}`}>
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="rg-switch-thumb" aria-hidden="true" />
      </span>
    </label>
  )
}

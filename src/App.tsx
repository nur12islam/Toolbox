import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Contrast,
  Droplets,
  Eye,
  Github,
  Info,
  LayoutGrid,
  Lock,
  Menu,
  Search,
  Shield,
  Sliders,
  Sparkles,
  Star,
  Wind,
  X,
  Zap,
} from 'lucide-react'
import {
  searchTools,
  tools,
  workspaces,
  type ToolDefinition,
  type WorkspaceId,
} from './tools/registry'
import { useGlass, type AppearanceMode } from './glass/GlassProvider'
import { WALLPAPERS, renderWallpaperDataUrl, type WallpaperId } from './glass/wallpapers'
import { SegmentedControl, ToggleSwitch, trackPointerGlow } from './glass/Controls'

const REPO = 'https://github.com/nur12islam/Toolbox'
const RUST_GLASS_REPO = 'https://github.com/MasterKPG/rust-glass'
const DARKI = 'https://me.darki.online'
const FAV_KEY = 'toolbox.glass.favorites.v1'
const RECENT_KEY = 'toolbox.glass.recent.v1'

type Page = 'overview' | 'workspace' | 'tool' | 'glass-lab' | 'about' | 'not-found'

type Route =
  | { page: 'overview' }
  | { page: 'workspace'; workspaceId: WorkspaceId }
  | { page: 'tool'; toolId: string }
  | { page: 'glass-lab' }
  | { page: 'about' }
  | { page: 'not-found' }

function parseRoute(hash: string): Route {
  if (!hash || hash === '#' || hash === '#/') return { page: 'overview' }
  if (hash === '#/about') return { page: 'about' }
  if (hash === '#/glass') return { page: 'glass-lab' }
  if (hash.startsWith('#/workspace/')) {
    const id = decodeURIComponent(hash.slice('#/workspace/'.length)) as WorkspaceId
    return workspaces.some((w) => w.id === id)
      ? { page: 'workspace', workspaceId: id }
      : { page: 'not-found' }
  }
  if (hash.startsWith('#/tool/')) {
    const id = decodeURIComponent(hash.slice('#/tool/'.length))
    return tools.some((t) => t.id === id) ? { page: 'tool', toolId: id } : { page: 'not-found' }
  }
  return { page: 'overview' }
}

function readIdList(key: string): string[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(key) || '[]')
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}

function writeIdList(key: string, value: string[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // ignore storage errors
  }
}

function ToolSkeleton() {
  return (
    <div className="rg-skeleton" role="status" aria-label="Loading tool">
      <div aria-hidden="true" />
      <div aria-hidden="true" />
    </div>
  )
}

function CommandPalette({
  onClose,
  onSelect,
}: {
  onClose: () => void
  onSelect: (toolId: string) => void
}) {
  const [query, setQuery] = useState('')
  const [selectedIdx, setSelectedIdx] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const matches = useMemo(() => searchTools(query), [query])

  useEffect(() => {
    const id = window.setTimeout(() => inputRef.current?.focus(), 20)
    return () => window.clearTimeout(id)
  }, [])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIdx((i) => Math.min(i + 1, Math.max(matches.length - 1, 0)))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIdx((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && matches[selectedIdx]) {
      onSelect(matches[selectedIdx].id)
      onClose()
    } else if (e.key === 'Escape') {
      onClose()
    }
  }

  return (
    <div
      className="rg-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="rg-palette rg-glass-thick"
        role="dialog"
        aria-modal="true"
        aria-label="Search tools"
      >
        <div className="rg-palette-input-wrap">
          <Search size={18} />
          <input
            ref={inputRef}
            className="rg-palette-input"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setSelectedIdx(0)
            }}
            onKeyDown={handleKeyDown}
            placeholder="Jump to any tool… try “pdf”, “qr”, or “passport”"
            aria-label="Search tools"
          />
          {query && (
            <button
              type="button"
              className="rg-btn rg-btn-icon rg-btn-sm rg-btn-clear"
              onClick={() => setQuery('')}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>
        <div className="rg-palette-list" role="listbox">
          {matches.length ? (
            matches.map((t, i) => {
              const Icon = t.icon
              return (
                <button
                  key={t.id}
                  type="button"
                  role="option"
                  aria-selected={i === selectedIdx}
                  className={`rg-palette-item ${i === selectedIdx ? 'sel' : ''}`}
                  onMouseEnter={() => setSelectedIdx(i)}
                  onClick={() => {
                    onSelect(t.id)
                    onClose()
                  }}
                >
                  <span
                    className="rg-squircle-icon"
                    style={{ background: t.accent, width: 34, height: 34, borderRadius: 10 }}
                    aria-hidden="true"
                  >
                    <Icon size={17} />
                  </span>
                  <span className="rg-palette-item-body">
                    <strong>{t.name}</strong>
                    <small>{t.description}</small>
                  </span>
                  <span className="rg-tag-pill">{t.category}</span>
                </button>
              )
            })
          ) : (
            <div className="rg-empty">
              <Search size={26} />
              <p>No tools match “{query}”.</p>
            </div>
          )}
        </div>
        <div className="rg-palette-foot">
          <span>↑↓ Navigate · Enter to open</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  )
}

function GlassLabView() {
  const { settings, isDark, update, reset } = useGlass()
  const wpThumbs = useMemo(() => {
    const next: Record<string, string> = {}
    for (const wp of WALLPAPERS) {
      next[wp.id] = renderWallpaperDataUrl(wp.id)
    }
    return next
  }, [])

  const blurPx = settings.reduceTransparency ? 0 : Math.round(14 + settings.glassTint * 16)
  const satPct = settings.reduceTransparency ? 100 : Math.round(145 + settings.glassTint * 25)

  return (
    <div className="rg-stack">
      <section className="rg-glass-thick rg-panel-pad">
        <h2>Wallpaper &amp; Refraction Backdrop</h2>
        <p>
          Procedural backdrops ported directly from <strong>rust-glass</strong>. Try{' '}
          <strong>Grid</strong> or <strong>Ribbons</strong> to see frosted glass translucency and
          specular edges stand out.
        </p>
        <div className="rg-wp-grid">
          {WALLPAPERS.map((wp) => (
            <button
              key={wp.id}
              type="button"
              className={`rg-wp-tile ${settings.wallpaper === wp.id ? 'active' : ''}`}
              style={{
                backgroundColor: wp.fallbackBg,
                backgroundImage: wpThumbs[wp.id] ? `url(${wpThumbs[wp.id]})` : undefined,
              }}
              onClick={() => update({ wallpaper: wp.id })}
              aria-pressed={settings.wallpaper === wp.id}
            >
              <span>{wp.name}</span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3 className="rg-settings-group-title">Material Optics</h3>
        <div className="rg-glass-thick rg-settings-group">
          <div className="rg-setting-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            <div className="rg-tuner-label" style={{ padding: 0 }}>
              <span>Glass: clear to tinted (Theme::glass_tint)</span>
              <span>{Math.round(settings.glassTint * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={settings.glassTint}
              onChange={(e) => update({ glassTint: Number(e.target.value) })}
              aria-label="Glass tint strength"
            />
          </div>
          <div className="rg-setting-row">
            <div className="rg-setting-lead">
              <span className="rg-setting-icon" style={{ background: '#0A84FF' }}>
                <Droplets size={16} />
              </span>
              <span className="rg-setting-text">
                <span className="rg-setting-title">Appearance</span>
                <span className="rg-setting-desc">
                  Auto adapts between light and dark glass from the active wallpaper.
                </span>
              </span>
            </div>
            <div style={{ width: 204 }}>
              <SegmentedControl<AppearanceMode>
                size="sm"
                ariaLabel="Appearance mode"
                value={settings.appearance}
                onChange={(appearance) => update({ appearance })}
                options={[
                  { value: 'auto', label: 'Auto' },
                  { value: 'light', label: 'Light' },
                  { value: 'dark', label: 'Dark' },
                ]}
              />
            </div>
          </div>
        </div>
      </section>

      <section>
        <h3 className="rg-settings-group-title">Accessibility</h3>
        <div className="rg-glass-thick rg-settings-group">
          <ToggleSwitch
            label="Reduce Transparency"
            description="Turns glass surfaces nearly opaque for maximum legibility."
            checked={settings.reduceTransparency}
            onChange={(reduceTransparency) => update({ reduceTransparency })}
            icon={
              <span className="rg-setting-icon" style={{ background: '#0A84FF' }}>
                <Eye size={16} />
              </span>
            }
          />
          <ToggleSwitch
            label="Reduce Motion"
            description="Replaces spring bounce curves with instant calm updates."
            checked={settings.reduceMotion}
            onChange={(reduceMotion) => update({ reduceMotion })}
            icon={
              <span className="rg-setting-icon" style={{ background: '#34C759' }}>
                <Wind size={16} />
              </span>
            }
          />
          <ToggleSwitch
            label="Increase Contrast"
            description="Strengthens glass rim highlights, edges, and row separators."
            checked={settings.increaseContrast}
            onChange={(increaseContrast) => update({ increaseContrast })}
            icon={
              <span className="rg-setting-icon" style={{ background: '#64748B' }}>
                <Contrast size={16} />
              </span>
            }
          />
        </div>
      </section>

      <section className="rg-glass-thick rg-panel-pad">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <h2>Active Surface Readout</h2>
          <button type="button" className="rg-btn rg-btn-sm rg-btn-clear" onClick={reset}>
            Reset defaults
          </button>
        </div>
        <div className="rg-stats-row">
          <div className="rg-stat-box">
            <small>Surface mode</small>
            <strong>{isDark ? 'Dark Glass' : 'Light Glass'}</strong>
          </div>
          <div className="rg-stat-box">
            <small>Regular blur</small>
            <strong>{blurPx}px</strong>
          </div>
          <div className="rg-stat-box">
            <small>Backdrop sat.</small>
            <strong>{satPct}%</strong>
          </div>
          <div className="rg-stat-box">
            <small>Glass tint</small>
            <strong>{settings.glassTint.toFixed(2)}</strong>
          </div>
        </div>
      </section>
    </div>
  )
}

function AboutView() {
  return (
    <div className="rg-stack">
      <section className="rg-glass-thick rg-panel-pad">
        <span className="rg-hero-kicker">
          <Sparkles size={14} /> Built from scratch · Liquid Glass Architecture
        </span>
        <h2>ToolBox Online, redesigned around rust-glass.</h2>
        <p style={{ marginTop: 8 }}>
          The entire workspace — shell, floating glass sidebar, procedural wallpapers, spring
          segmented controls, icon suite, favicon, tool arrangement, and controls — was rebuilt from
          scratch using the design language and tokens of{' '}
          <a
            href={RUST_GLASS_REPO}
            target="_blank"
            rel="noreferrer"
            style={{ color: 'var(--rg-blue)', fontWeight: 600 }}
          >
            MasterKPG/rust-glass
          </a>
          .
        </p>
        <div className="rg-hero-actions" style={{ marginTop: 18 }}>
          <a className="rg-btn rg-btn-prominent" href={REPO} target="_blank" rel="noreferrer">
            <Github size={16} /> View on GitHub <ArrowUpRight size={14} />
          </a>
          <a className="rg-btn rg-btn-clear" href={RUST_GLASS_REPO} target="_blank" rel="noreferrer">
            rust-glass repo <ArrowUpRight size={14} />
          </a>
          <a className="rg-btn rg-btn-clear" href={DARKI} target="_blank" rel="noreferrer">
            Created by DARKI <ArrowUpRight size={14} />
          </a>
        </div>
      </section>

      <div className="rg-tool-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
        <div className="rg-glass rg-panel-pad">
          <span className="rg-squircle-icon" style={{ background: 'linear-gradient(135deg, #34C759, #30B0C7)', marginBottom: 12 }}>
            <Shield size={20} />
          </span>
          <h2>100% local &amp; private</h2>
          <p style={{ marginTop: 6 }}>
            All 13 tools run completely inside your browser — zero uploads, zero API keys.
            Background Eraser downloads an open-source model once and caches it locally.
          </p>
        </div>
        <div className="rg-glass rg-panel-pad">
          <span className="rg-squircle-icon" style={{ background: 'linear-gradient(135deg, #0A84FF, #5856D6)', marginBottom: 12 }}>
            <Lock size={20} />
          </span>
          <h2>Free &amp; open source</h2>
          <p style={{ marginTop: 6 }}>
            Zero sign-ups, zero trackers, MIT licensed. Works offline once loaded as an installable
            progressive web app.
          </p>
        </div>
        <div className="rg-glass rg-panel-pad">
          <span className="rg-squircle-icon" style={{ background: 'linear-gradient(135deg, #FF9500, #FF3B30)', marginBottom: 12 }}>
            <Zap size={20} />
          </span>
          <h2>13 verified tools</h2>
          <p style={{ marginTop: 6 }}>
            Rearranged into five focused workspaces: Documents &amp; PDF, Forms &amp; Identity,
            Imaging &amp; Cutouts, Color &amp; Brand, and Text &amp; Conversion.
          </p>
        </div>
      </div>
    </div>
  )
}

function ToolCard({
  tool,
  isFav,
  onOpen,
  onToggleFav,
}: {
  tool: ToolDefinition
  isFav: boolean
  onOpen: (id: string) => void
  onToggleFav: (id: string) => void
}) {
  const Icon = tool.icon
  return (
    <div
      className="rg-tool-card rg-glass rg-glass-sheen"
      role="button"
      tabIndex={0}
      onClick={() => onOpen(tool.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpen(tool.id)
        }
      }}
      onPointerMove={trackPointerGlow}
      aria-label={`${tool.name} — ${tool.description}`}
    >
      <div className="rg-tool-card-top">
        <span className="rg-squircle-icon" style={{ background: tool.accent }} aria-hidden="true">
          <Icon size={21} />
        </span>
        <div className="rg-card-actions">
          {tool.tag && (
            <span className={`rg-tag-pill ${tool.processing === 'cloud' ? 'rg-tag-cloud' : ''}`}>
              {tool.tag}
            </span>
          )}
          <button
            type="button"
            className={`rg-fav-btn ${isFav ? 'is-fav' : ''}`}
            aria-label={isFav ? `Remove ${tool.name} from pinned` : `Pin ${tool.name}`}
            aria-pressed={isFav}
            onClick={(e) => {
              e.stopPropagation()
              onToggleFav(tool.id)
            }}
          >
            <Star size={15} fill={isFav ? 'currentColor' : 'none'} />
          </button>
        </div>
      </div>
      <div>
        <h3 className="rg-tool-card-title">{tool.name}</h3>
        <p className="rg-tool-card-desc">{tool.description}</p>
      </div>
      <div className="rg-tool-card-foot">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          {tool.processing === 'cloud' ? <Cloud size={12} /> : <Lock size={12} />}
          {tool.processing === 'cloud' ? 'Cloud API' : 'Local in browser'}
        </span>
        <span className="rg-tool-card-open">
          Open <ArrowRight size={13} />
        </span>
      </div>
    </div>
  )
}

function ToolRow({
  tool,
  isFav,
  onOpen,
  onToggleFav,
}: {
  tool: ToolDefinition
  isFav: boolean
  onOpen: (id: string) => void
  onToggleFav: (id: string) => void
}) {
  const Icon = tool.icon
  return (
    <div
      className="rg-tool-row"
      role="button"
      tabIndex={0}
      onClick={() => onOpen(tool.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpen(tool.id)
        }
      }}
    >
      <span
        className="rg-squircle-icon"
        style={{ background: tool.accent, width: 36, height: 36, borderRadius: 11 }}
        aria-hidden="true"
      >
        <Icon size={18} />
      </span>
      <div className="rg-tool-row-body">
        <div className="rg-tool-row-title">{tool.name}</div>
        <div className="rg-tool-row-desc">{tool.description}</div>
      </div>
      {tool.tag && (
        <span className={`rg-tag-pill ${tool.processing === 'cloud' ? 'rg-tag-cloud' : ''}`}>
          {tool.tag}
        </span>
      )}
      <button
        type="button"
        className={`rg-fav-btn ${isFav ? 'is-fav' : ''}`}
        aria-label={isFav ? `Unpin ${tool.name}` : `Pin ${tool.name}`}
        onClick={(e) => {
          e.stopPropagation()
          onToggleFav(tool.id)
        }}
      >
        <Star size={15} fill={isFav ? 'currentColor' : 'none'} />
      </button>
      <ChevronRight size={16} style={{ color: 'var(--text-tertiary)' }} />
    </div>
  )
}

export default function App() {
  const { settings, wallpaperUrl, update } = useGlass()
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash))
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [layoutMode, setLayoutMode] = useState<'grid' | 'list'>('grid')
  const [favorites, setFavorites] = useState<string[]>(() => readIdList(FAV_KEY))
  const [recent, setRecent] = useState<string[]>(() => readIdList(RECENT_KEY))

  const navigate = useCallback((hash: string) => {
    window.location.hash = hash
    setRoute(parseRoute(hash))
    setDrawerOpen(false)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [])

  const openTool = useCallback(
    (id: string) => {
      setRecent((prev) => {
        const next = [id, ...prev.filter((x) => x !== id)].slice(0, 5)
        writeIdList(RECENT_KEY, next)
        return next
      })
      navigate(`#/tool/${encodeURIComponent(id)}`)
    },
    [navigate],
  )

  const toggleFav = useCallback((id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      writeIdList(FAV_KEY, next)
      return next
    })
  }, [])

  useEffect(() => {
    const onHash = () => setRoute(parseRoute(window.location.hash))
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const activeTool = route.page === 'tool' ? tools.find((t) => t.id === route.toolId) : undefined
  const activeToolIndex = activeTool ? tools.findIndex((t) => t.id === activeTool.id) : -1
  const activeWorkspace =
    route.page === 'workspace'
      ? workspaces.find((w) => w.id === route.workspaceId)
      : activeTool
        ? workspaces.find((w) => w.id === activeTool.workspace)
        : undefined

  const pageKey: Page = route.page

  useEffect(() => {
    if (activeTool) document.title = `${activeTool.name} · ToolBox Online`
    else if (route.page === 'workspace' && activeWorkspace)
      document.title = `${activeWorkspace.label} · ToolBox Online`
    else if (route.page === 'glass-lab') document.title = 'Glass Lab · ToolBox Online'
    else if (route.page === 'about') document.title = 'About · ToolBox Online'
    else if (route.page === 'not-found') document.title = 'Not found · ToolBox Online'
    else document.title = 'ToolBox Online — Liquid Glass Workspace'
  }, [activeTool, activeWorkspace, route.page])

  const pageHeading = activeTool
    ? activeTool.category
    : route.page === 'workspace' && activeWorkspace
      ? activeWorkspace.label
      : route.page === 'glass-lab'
        ? 'Glass Lab'
        : route.page === 'about'
          ? 'About'
          : route.page === 'not-found'
            ? 'Not Found'
            : 'ToolBox'

  const favoriteTools = favorites
    .map((id) => tools.find((t) => t.id === id))
    .filter((t): t is ToolDefinition => Boolean(t))

  const recentTools = recent
    .map((id) => tools.find((t) => t.id === id))
    .filter((t): t is ToolDefinition => Boolean(t))

  const visibleWorkspaces =
    route.page === 'workspace' && activeWorkspace ? [activeWorkspace] : workspaces

  const SelectedTool = activeTool?.component
  const SelectedIcon = activeTool?.icon

  return (
    <>
      <div
        className="rg-wallpaper"
        aria-hidden="true"
        style={wallpaperUrl ? { backgroundImage: `url(${wallpaperUrl})` } : undefined}
      />
      <div className="rg-wallpaper-scrim" aria-hidden="true" />

      <div className="rg-shell">
        {drawerOpen && (
          <div
            className="rg-drawer-backdrop"
            role="presentation"
            onClick={() => setDrawerOpen(false)}
          />
        )}

        {/* Detached Floating Liquid Glass Sidebar (rust-glass signature shell) */}
        <aside className={`rg-sidebar-slot ${drawerOpen ? 'open' : ''}`} aria-label="Sidebar">
          <div className="rg-sidebar">
            <button
              type="button"
              className="rg-brand"
              onClick={() => navigate('#/')}
              aria-label="ToolBox Online home"
            >
              <img src="./icon.svg" alt="" className="rg-brand-icon" />
              <span>
                <span className="rg-brand-name">ToolBox</span>
                <span className="rg-brand-sub">Liquid Glass · 13 tools</span>
              </span>
            </button>

            <button
              type="button"
              className="rg-sidebar-search"
              onClick={() => {
                setDrawerOpen(false)
                setPaletteOpen(true)
              }}
            >
              <Search size={15} />
              <span>Search tools…</span>
              <kbd>⌘K</kbd>
            </button>

            <div className="rg-nav-section-label">Library</div>
            <nav className="rg-nav" aria-label="Workspaces">
              <button
                type="button"
                className={`rg-nav-item ${pageKey === 'overview' ? 'active' : ''}`}
                onClick={() => navigate('#/')}
              >
                <span
                  className="rg-nav-badge-icon"
                  style={{ background: 'linear-gradient(135deg, #0A84FF, #5856D6)' }}
                >
                  <LayoutGrid size={13} />
                </span>
                <span>All Tools</span>
                <span className="rg-nav-count">{tools.length}</span>
              </button>

              {workspaces.map((ws) => {
                const Icon = ws.icon
                const count = tools.filter((t) => t.workspace === ws.id).length
                const isActive =
                  (route.page === 'workspace' && route.workspaceId === ws.id) ||
                  activeTool?.workspace === ws.id
                return (
                  <button
                    key={ws.id}
                    type="button"
                    className={`rg-nav-item ${isActive ? 'active' : ''}`}
                    onClick={() => navigate(`#/workspace/${ws.id}`)}
                  >
                    <span className="rg-nav-badge-icon" style={{ background: ws.accent }}>
                      <Icon size={13} />
                    </span>
                    <span>{ws.shortLabel}</span>
                    <span className="rg-nav-count">{count}</span>
                  </button>
                )
              })}
            </nav>

            <div className="rg-sidebar-divider" />

            <nav className="rg-nav" aria-label="Preferences">
              <button
                type="button"
                className={`rg-nav-item ${pageKey === 'glass-lab' ? 'active' : ''}`}
                onClick={() => navigate('#/glass')}
              >
                <span
                  className="rg-nav-badge-icon"
                  style={{ background: 'linear-gradient(135deg, #30B0C7, #0A84FF)' }}
                >
                  <Sliders size={13} />
                </span>
                <span>Glass Lab</span>
              </button>
              <button
                type="button"
                className={`rg-nav-item ${pageKey === 'about' ? 'active' : ''}`}
                onClick={() => navigate('#/about')}
              >
                <span
                  className="rg-nav-badge-icon"
                  style={{ background: 'linear-gradient(135deg, #64748B, #475569)' }}
                >
                  <Info size={13} />
                </span>
                <span>About</span>
              </button>
            </nav>

            {/* Live rust-glass controls anchored at bottom of sidebar */}
            <div className="rg-sidebar-controls">
              <div>
                <div className="rg-tuner-label">
                  <span>Glass: clear to tinted</span>
                  <span>{Math.round(settings.glassTint * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={settings.glassTint}
                  onChange={(e) => update({ glassTint: Number(e.target.value) })}
                  aria-label="Glass tint"
                />
              </div>

              <div>
                <div className="rg-tuner-label">
                  <span>Appearance</span>
                </div>
                <SegmentedControl<AppearanceMode>
                  size="sm"
                  ariaLabel="Appearance"
                  value={settings.appearance}
                  onChange={(appearance) => update({ appearance })}
                  options={[
                    { value: 'auto', label: 'Auto' },
                    { value: 'light', label: 'Light' },
                    { value: 'dark', label: 'Dark' },
                  ]}
                />
              </div>

              <div>
                <div className="rg-tuner-label">
                  <span>Wallpaper</span>
                </div>
                <div className="rg-select-pill">
                  <select
                    value={settings.wallpaper}
                    onChange={(e) => update({ wallpaper: e.target.value as WallpaperId })}
                    aria-label="Wallpaper"
                  >
                    {WALLPAPERS.map((wp) => (
                      <option key={wp.id} value={wp.id}>
                        {wp.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={15} className="rg-select-chevron" />
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Workspace Canvas */}
        <main className="rg-main" id="main-content">
          <header className="rg-topbar">
            <div className="rg-topbar-left">
              <button
                type="button"
                className="rg-btn rg-btn-icon rg-mobile-menu-btn"
                aria-label="Open menu"
                onClick={() => setDrawerOpen(true)}
              >
                <Menu size={18} />
              </button>
              <h1 className="rg-page-title">{pageHeading}</h1>
            </div>
            <div className="rg-topbar-actions">
              <button
                type="button"
                className="rg-btn rg-btn-clear"
                onClick={() => setPaletteOpen(true)}
                aria-label="Search tools"
              >
                <Search size={15} />
                <span className="rg-hide-mobile">Search</span>
              </button>
              <button
                type="button"
                className="rg-btn rg-btn-icon rg-btn-clear"
                aria-label="Glass Lab settings"
                onClick={() => navigate('#/glass')}
              >
                <Sliders size={16} />
              </button>
              <a
                className="rg-btn rg-btn-clear rg-hide-mobile"
                href={REPO}
                target="_blank"
                rel="noreferrer"
              >
                <Github size={15} />
                <span>GitHub</span>
              </a>
            </div>
          </header>

          {route.page === 'glass-lab' ? (
            <GlassLabView />
          ) : route.page === 'about' ? (
            <AboutView />
          ) : route.page === 'not-found' ? (
            <section className="rg-glass-thick rg-empty">
              <h3>That tool isn&apos;t here.</h3>
              <p>The link may be outdated or the tool name may have changed.</p>
              <button
                type="button"
                className="rg-btn rg-btn-prominent"
                onClick={() => navigate('#/')}
              >
                Back to All Tools
              </button>
            </section>
          ) : activeTool && SelectedTool ? (
            <>
              <div className="rg-tool-window rg-glass-thick">
                <div className="rg-window-chrome">
                  <div className="rg-window-identity">
                    <span
                      className="rg-squircle-icon"
                      style={{ background: activeTool.accent, width: 46, height: 46 }}
                      aria-hidden="true"
                    >
                      {SelectedIcon && <SelectedIcon size={22} />}
                    </span>
                    <div>
                      <h2 style={{ margin: 0, fontSize: '1.22rem', fontWeight: 700, letterSpacing: '-0.02em' }}>
                        {activeTool.name}
                      </h2>
                      <p>{activeTool.description}</p>
                    </div>
                  </div>

                  <div className="rg-window-controls">
                    <button
                      type="button"
                      className="rg-btn rg-btn-sm rg-btn-clear"
                      onClick={() => navigate(`#/workspace/${activeTool.workspace}`)}
                    >
                      <ChevronLeft size={15} /> Back
                    </button>
                    <button
                      type="button"
                      className={`rg-btn rg-btn-icon rg-btn-sm rg-btn-clear ${favorites.includes(activeTool.id) ? 'rg-fav-btn is-fav' : ''}`}
                      aria-label={
                        favorites.includes(activeTool.id) ? 'Remove from pinned' : 'Pin tool'
                      }
                      aria-pressed={favorites.includes(activeTool.id)}
                      onClick={() => toggleFav(activeTool.id)}
                    >
                      <Star
                        size={15}
                        fill={favorites.includes(activeTool.id) ? 'currentColor' : 'none'}
                      />
                    </button>
                    <div className="rg-btn-group" role="group" aria-label="Switch tool">
                      <button
                        type="button"
                        aria-label="Previous tool"
                        disabled={activeToolIndex <= 0}
                        onClick={() => {
                          if (activeToolIndex > 0) openTool(tools[activeToolIndex - 1].id)
                        }}
                      >
                        <ChevronLeft size={15} />
                      </button>
                      <button
                        type="button"
                        aria-label="Next tool"
                        disabled={activeToolIndex >= tools.length - 1}
                        onClick={() => {
                          if (activeToolIndex < tools.length - 1)
                            openTool(tools[activeToolIndex + 1].id)
                        }}
                      >
                        <ChevronRight size={15} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Single clean render of the selected tool (fixes previous duplicate mount bug) */}
                <div className="rg-window-body">
                  <Suspense fallback={<ToolSkeleton />}>
                    <SelectedTool />
                  </Suspense>
                </div>
              </div>

              <div className="rg-glass rg-privacy-bar" role="status" aria-live="polite">
                <div className="rg-privacy-lead">
                  <span
                    className="rg-privacy-dot"
                    style={{
                      background:
                        activeTool.processing === 'cloud' ? 'var(--rg-orange)' : 'var(--rg-green)',
                    }}
                  >
                    {activeTool.processing === 'cloud' ? <Cloud size={15} /> : <Shield size={15} />}
                  </span>
                  <span>
                    <strong>
                      {activeTool.id === 'remove-bg'
                        ? 'Processed locally on your device.'
                        : activeTool.processing === 'cloud'
                          ? 'Processed via external API.'
                          : 'Processed locally on your device.'}
                    </strong>{' '}
                    {activeTool.id === 'remove-bg'
                      ? 'Your image never leaves this tab; open-source model weights cache once in your browser.'
                      : activeTool.processing === 'cloud'
                        ? 'Images are sent server-side to protect API credentials.'
                        : 'Nothing is uploaded or sent to any server by this tool.'}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <>
              {route.page === 'overview' && (
                <section
                  className="rg-glass-thick rg-hero-card rg-glass-sheen"
                  onPointerMove={trackPointerGlow}
                >
                  <div className="rg-hero-copy">
                    <span className="rg-hero-kicker">
                      <Sparkles size={13} /> Zero sign-ups · Local-first utilities
                    </span>
                    <h2 className="rg-hero-title">Every everyday file tool, under one pane of glass.</h2>
                    <p className="rg-hero-desc">
                      Rearranged across five workspaces. Resize exam photos, combine PDFs, erase
                      backgrounds, mix gradients, and tune glass optics live from the sidebar.
                    </p>
                  </div>
                  <div className="rg-hero-actions">
                    <button
                      type="button"
                      className="rg-btn rg-btn-prominent rg-btn-lg"
                      onClick={() => openTool('photo')}
                    >
                      Exam Photo Resizer <ArrowRight size={16} />
                    </button>
                    <button
                      type="button"
                      className="rg-btn rg-btn-lg rg-btn-clear"
                      onClick={() => openTool('merge-pdf')}
                    >
                      Merge PDFs
                    </button>
                  </div>
                </section>
              )}

              {route.page === 'overview' && (favoriteTools.length > 0 || recentTools.length > 0) && (
                <section className="rg-strip" aria-label="Pinned and recent tools">
                  <div className="rg-strip-title">
                    {favoriteTools.length > 0 ? 'Pinned Tools' : 'Recently Opened'}
                  </div>
                  <div className="rg-strip-row">
                    {(favoriteTools.length > 0 ? favoriteTools : recentTools).map((t) => {
                      const Icon = t.icon
                      return (
                        <button
                          key={t.id}
                          type="button"
                          className="rg-glass rg-quick-chip"
                          onClick={() => openTool(t.id)}
                        >
                          <span
                            className="rg-squircle-icon"
                            style={{ background: t.accent, width: 26, height: 26, borderRadius: 8 }}
                          >
                            <Icon size={14} />
                          </span>
                          <span>{t.name}</span>
                        </button>
                      )
                    })}
                  </div>
                </section>
              )}

              <div className="rg-catalog-bar">
                <div className="rg-catalog-meta">
                  {route.page === 'workspace' && activeWorkspace
                    ? activeWorkspace.description
                    : `${tools.length} tools organized across ${workspaces.length} workspaces`}
                </div>
                <div className="rg-view-toggle">
                  <SegmentedControl<'grid' | 'list'>
                    size="sm"
                    ariaLabel="Tool layout"
                    value={layoutMode}
                    onChange={setLayoutMode}
                    options={[
                      { value: 'grid', label: 'Cards' },
                      { value: 'list', label: 'List' },
                    ]}
                  />
                </div>
              </div>

              {visibleWorkspaces.map((ws) => {
                const wsTools = tools.filter((t) => t.workspace === ws.id)
                return (
                  <section className="rg-workspace-section" key={ws.id}>
                    {route.page === 'overview' && (
                      <div className="rg-section-head">
                        <h2>{ws.label}</h2>
                        <p>{ws.description}</p>
                      </div>
                    )}
                    {layoutMode === 'grid' ? (
                      <div className="rg-tool-grid">
                        {wsTools.map((tool) => (
                          <ToolCard
                            key={tool.id}
                            tool={tool}
                            isFav={favorites.includes(tool.id)}
                            onOpen={openTool}
                            onToggleFav={toggleFav}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="rg-glass-thick rg-tool-list">
                        {wsTools.map((tool) => (
                          <ToolRow
                            key={tool.id}
                            tool={tool}
                            isFav={favorites.includes(tool.id)}
                            onOpen={openTool}
                            onToggleFav={toggleFav}
                          />
                        ))}
                      </div>
                    )}
                  </section>
                )
              })}
            </>
          )}

          <footer className="rg-glass rg-footer">
            <span>
              © {new Date().getFullYear()} ToolBox Online · Open source · Built by{' '}
              <a href={DARKI} target="_blank" rel="noreferrer" style={{ fontWeight: 600 }}>
                DARKI
              </a>
            </span>
            <div className="rg-footer-links">
              <button type="button" onClick={() => navigate('#/glass')}>
                Glass Lab
              </button>
              <button type="button" onClick={() => navigate('#/about')}>
                About
              </button>
              <a href={RUST_GLASS_REPO} target="_blank" rel="noreferrer">
                rust-glass <ArrowUpRight size={12} />
              </a>
              <a href={`${REPO}/issues`} target="_blank" rel="noreferrer">
                Report issue <ArrowUpRight size={12} />
              </a>
            </div>
          </footer>
        </main>
      </div>

      {/* Mobile floating capsule tab bar */}
      <nav className="rg-tabbar" aria-label="Mobile navigation">
        <button
          type="button"
          className={`rg-tabbar-btn ${pageKey === 'overview' || pageKey === 'workspace' ? 'active' : ''}`}
          onClick={() => navigate('#/')}
        >
          <LayoutGrid size={19} />
          <span>Tools</span>
        </button>
        <button
          type="button"
          className="rg-tabbar-btn"
          onClick={() => setPaletteOpen(true)}
        >
          <Search size={19} />
          <span>Search</span>
        </button>
        <button
          type="button"
          className={`rg-tabbar-btn ${pageKey === 'glass-lab' ? 'active' : ''}`}
          onClick={() => navigate('#/glass')}
        >
          <Sliders size={19} />
          <span>Glass</span>
        </button>
        <button
          type="button"
          className={`rg-tabbar-btn ${pageKey === 'about' ? 'active' : ''}`}
          onClick={() => navigate('#/about')}
        >
          <Info size={19} />
          <span>About</span>
        </button>
      </nav>

      {paletteOpen && (
        <CommandPalette onClose={() => setPaletteOpen(false)} onSelect={openTool} />
      )}
    </>
  )
}
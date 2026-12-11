import {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import { flushSync } from 'react-dom'
import { categories, searchTools, tools } from './tools/registry'
import { HeroDemo } from './HeroDemo'
import { TileArt, tileSize } from './tiles'
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Check,
  CircleHelp,
  Copy,
  Globe,
  Grid2X2,
  Info,
  Lock,
  Menu,
  Search,
  Shield,
  Sparkles,
  X,
  Zap,
} from 'lucide-react'

const REPO = 'https://github.com/nur12islam/Toolbox'
const DARKI = 'https://me.darki.online'

const steps = [
  {
    n: 1,
    title: 'Pick a tool',
    text: 'Search or browse the cards. Every tool says exactly what it does.',
  },
  {
    n: 2,
    title: 'Add your file',
    text: 'Drag it in or tap to choose it. It never leaves your device.',
  },
  {
    n: 3,
    title: 'Download the result',
    text: 'Tweak the options, preview it live, then save it in one click.',
  },
]

const stagger = (index: number) => ({ '--i': index }) as CSSProperties

/** Category filter with keyboard navigation */
function CategoryTabs({
  value,
  onChange,
}: {
  value: string
  onChange: (category: string) => void
}) {
  const trackRef = useRef<HTMLDivElement>(null)
  const chipRefs = useRef<Map<string, HTMLButtonElement>>(new Map())

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, category: string) => {
    const catArray = categories
    const idx = catArray.indexOf(category)
    if (idx === -1) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      const dir = e.key === 'ArrowRight' ? 1 : -1
      const nextIdx = (idx + dir + catArray.length) % catArray.length
      const nextCat = catArray[nextIdx]
      onChange(nextCat)
      setTimeout(() => chipRefs.current.get(nextCat)?.focus(), 0)
    }
  }

  return (
    <div className="category-tabs" role="group" aria-label="Filter tools by category">
      {categories.map((c) => (
        <button
          key={c}
          type="button"
          className={`category-tab ${value === c ? 'active' : ''}`}
          aria-pressed={value === c}
          onClick={() => onChange(c)}
          onKeyDown={(e) => handleKeyDown(e, c)}
          ref={(el) => { if (el) chipRefs.current.set(c, el); }}
        >
          {c}
        </button>
      ))}
    </div>
  )
}

function ToolSkeleton() {
  return (
    <div className="tool-skeleton" role="status" aria-label="Loading tool">
      <div aria-hidden="true" />
      <div aria-hidden="true" />
    </div>
  )
}

function Footer({ onHome, onAbout }: { onHome: () => void; onAbout: () => void }) {
  const year = new Date().getFullYear()
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div className="footer-brand">
          <button className="brand" onClick={onHome} aria-label="ToolBox Online home">
            <span className="brand-mark" aria-hidden="true">
              <Grid2X2 size={22} />
            </span>
            <span>ToolBox<span className="text-muted"> Online</span></span>
          </button>
          <p className="footer-tagline">
            Free tools for students and creators. Simple, fast and private. Everything runs in your
            browser.
          </p>
        </div>
        <div>
          <h4 className="footer-title">Explore</h4>
          <div className="footer-links">
            <button onClick={onHome}>All tools</button>
            <button onClick={onAbout}>About</button>
            <a href={REPO} target="_blank" rel="noreferrer">
              GitHub <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
        <div>
          <h4 className="footer-title">Project</h4>
          <div className="footer-links">
            <a href={`${REPO}/issues`} target="_blank" rel="noreferrer">
              Report an issue
            </a>
            <a href={REPO} target="_blank" rel="noreferrer">
              Contribute
            </a>
            <a href={`${REPO}/blob/main/LICENSE`} target="_blank" rel="noreferrer">
              MIT License
            </a>
          </div>
        </div>
      </div>
      <div className="footer-divider" />
      <div className="footer-bottom">
        <span>© {year} ToolBox Online · Open source</span>
        <span className="footer-credit">
          Created by
          <a href={DARKI} target="_blank" rel="noreferrer">
            DARKI 🌐 <ArrowUpRight size={12} />
          </a>
        </span>
      </div>
    </footer>
  )
}

type Route = { page: string; active: string }

function parseRoute(hash: string): Route {
  if (hash === '#/about') return { page: 'about', active: '' }
  if (hash.startsWith('#/tool/')) {
    const id = decodeURIComponent(hash.slice('#/tool/'.length))
    return tools.some((tool) => tool.id === id)
      ? { page: 'tools', active: id }
      : { page: 'not-found', active: '' }
  }
  return { page: 'tools', active: '' }
}

type TransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { finished: Promise<void> }
}

function withTransition(update: () => void, from?: string, to?: string) {
  const doc = document as TransitionDocument
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!doc.startViewTransition || reduce) {
    update()
    return
  }
  const iconEl = from
    ? document.querySelector<HTMLElement>(`[data-tool="${from}"] .card-icon`)
    : null
  iconEl?.style.setProperty('view-transition-name', 'tool-icon')
  const transition = doc.startViewTransition(() => {
    flushSync(update)
    const nextIcon = to
      ? document.querySelector<HTMLElement>(`[data-tool="${to}"] .card-icon`)
      : null
    nextIcon?.style.setProperty('view-transition-name', 'tool-icon')
  })
  void transition.finished.finally(() => {
    document
      .querySelectorAll<HTMLElement>('.card-icon')
      .forEach((icon) => icon.style.removeProperty('view-transition-name'))
  })
}

export default function App() {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash))
  const { page, active } = route
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All tools')
  const [focused, setFocused] = useState(false)
  const [sel, setSel] = useState(0)
  const [navOpen, setNavOpen] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)
  const selected = tools.find((t) => t.id === active)
  const SelectedIcon = selected?.icon
  const filtered = searchTools(query).filter(
    (tool) => category === 'All tools' || tool.category === category,
  )
  const results = query.trim() ? searchTools(query).slice(0, 6) : []
  const SelectedTool = selected?.component

  const applyRoute = useCallback(() => setRoute(parseRoute(window.location.hash)), [])

  const navigate = (hash: string, from?: string, to?: string) => {
    withTransition(
      () => {
        window.location.hash = hash
        applyRoute()
        setQuery('')
        setFocused(false)
        setNavOpen(false)
        window.scrollTo(0, 0)
      },
      from,
      to,
    )
  }
  const open = (id: string) => navigate(`/tool/${id}`, id)
  const goHome = () => navigate('/', undefined, active || undefined)
  const goAbout = () => navigate('/about')
  const focusSearch = () => {
    if (page === 'tools' && !selected) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      window.setTimeout(() => searchRef.current?.focus(), 250)
    } else {
      navigate('/')
      window.setTimeout(() => searchRef.current?.focus(), 350)
    }
  }

  useEffect(() => {
    window.addEventListener('hashchange', applyRoute)
    return () => window.removeEventListener('hashchange', applyRoute)
  }, [applyRoute])

  useEffect(() => {
    document.title =
      page === 'about'
        ? 'About · ToolBox Online'
        : page === 'not-found'
        ? 'Not found · ToolBox Online'
        : selected
        ? `${selected.name} · ToolBox Online`
        : 'ToolBox Online — useful tools, no uploads'
  }, [page, selected])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        window.location.hash = '/'
        setTimeout(() => {
          searchRef.current?.focus()
          searchRef.current?.select()
        }, 60)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const onSearchKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSel((s) => Math.min(s + 1, Math.max(results.length - 1, 0)))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSel((s) => Math.max(s - 1, 0))
    } else if (e.key === 'Enter' && results[sel]) {
      open(results[sel].id)
    } else if (e.key === 'Escape') {
      setFocused(false)
      searchRef.current?.blur()
    }
  }

  const glow = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
  }

  const onHome = page === 'tools' && !selected

  return (
    <div className="app-shell">
      <header className="topbar" role="banner">
        <div className="topbar-inner">
          <button className="brand" onClick={goHome} aria-label="ToolBox Online home">
            <span className="brand-mark" aria-hidden="true">
              <Grid2X2 size={20} />
            </span>
            <span>ToolBox<span className="text-muted"> Online</span></span>
          </button>

          <nav className={`nav ${navOpen ? 'open' : ''}`} aria-label="Main navigation">
            <button className={onHome ? 'nav-link active' : 'nav-link'} onClick={goHome}>
              All tools
            </button>
            <button className={page === 'about' ? 'nav-link active' : 'nav-link'} onClick={goAbout}>
              About
            </button>
            <a className="nav-link" href={REPO} target="_blank" rel="noreferrer">
              GitHub <ArrowUpRight size={14} />
            </a>
            <a className="nav-credit" href={DARKI} target="_blank" rel="noreferrer">
              By DARKI 🌐
            </a>
          </nav>

          <button
            className="mobile-menu"
            onClick={() => setNavOpen(!navOpen)}
            aria-expanded={navOpen}
            aria-label={navOpen ? 'Close menu' : 'Open menu'}
            aria-controls="main-nav"
          >
            {navOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

      {page === 'about' ? (
        <main className="content" id="main-content">
          <div className="about-page">
            <span className="hero-badge">
              <Sparkles size={14} /> The Idea
            </span>
            <h1>
              Useful tools.
              <br />
              <span className="accent">Less friction.</span>
            </h1>
            <p className="hero-copy">
              ToolBox Online is a community-built collection of small, practical utilities for
              students and creators. No sign-ups, no clutter. Most file tools run right in your
              browser.
            </p>

            <div className="about-features">
              <div className="feature-card">
                <Shield size={24} />
                <h3>Privacy-first</h3>
                <p>
                  Most tools process files locally. Background Remover sends images to remove.bg for
                  processing.
                </p>
              </div>
              <div className="feature-card">
                <Lock size={24} />
                <h3>Free &amp; open source</h3>
                <p>
                  Inspect the code, report issues, suggest ideas, or contribute improvements on
                  GitHub.
                </p>
              </div>
              <div className="feature-card">
                <Zap size={24} />
                <h3>Built for real life</h3>
                <p>
                  Student form preparation, image handling, quick design helpers and more practical
                  utilities.
                </p>
              </div>
            </div>

            <div className="about-actions">
              <a className="btn btn-primary btn-lg" href={REPO} target="_blank" rel="noreferrer">
                Contribute on GitHub <ArrowUpRight size={18} />
              </a>
              <a className="btn btn-secondary btn-lg" href={DARKI} target="_blank" rel="noreferrer">
                Created by DARKI 🌐
              </a>
            </div>
          </div>
        </main>
      ) : page === 'not-found' ? (
        <main className="content" id="main-content">
          <div className="not-found">
            <span className="eyebrow">404</span>
            <h1>That tool isn't here.</h1>
            <p className="hero-copy">The link may be old or the tool name may be misspelled.</p>
            <button className="btn btn-primary btn-lg" onClick={goHome}>
              Browse all tools
            </button>
          </div>
        </main>
      ) : selected && SelectedTool ? (
        <main className="content tool-page" id="main-content">
          <button className="back-link" onClick={goHome} aria-label="Back to all tools">
            <ChevronLeft size={18} /> All tools
          </button>

          <header className="tool-header">
            <div className="tool-icon-large" aria-hidden="true">
              {SelectedIcon && <SelectedIcon size={28} />}
            </div>
            <div className="tool-info">
              <span className="tool-category">{selected.category.toUpperCase()} TOOL</span>
              <h1>{selected.name}</h1>
              <p>{selected.description}</p>
            </div>
          </header>

          <div className="tool-layout">
            <aside className="tool-panel">
              <Suspense fallback={<ToolSkeleton />}>
                <SelectedTool />
              </Suspense>
            </aside>

            <section className="preview-panel" aria-label="Preview">
              <div className="preview-heading">
                <span>Preview</span>
                <span className="text-muted">Live result</span>
              </div>
              <div className="preview-area">
                <Suspense fallback={<ToolSkeleton />}>
                  <SelectedTool />
                </Suspense>
              </div>
            </section>
          </div>

          <div className="privacy-note" role="status" aria-live="polite">
            <div className="privacy-icon">
              <Shield size={18} />
            </div>
            <div className="privacy-content">
              <strong>
                {active === 'remove-bg'
                  ? 'Image sent to remove.bg for processing.'
                  : 'Your files stay on your device.'}
              </strong>
              <span>
                {active === 'remove-bg'
                  ? 'The image is sent through Cloudflare to remove.bg. The API key stays server-side.'
                  : 'Processing happens in your browser. Nothing is sent to a server by this tool.'}
              </span>
            </div>
          </div>
        </main>
      ) : (
        <main className="content" id="main-content">
          <section className="hero">
            <span className="hero-badge">
              <Check size={12} /> Free &amp; open source · <Zap size={12} /> Works in your browser
            </span>
            <h1>
              Small tools.
              <br />
              <span className="accent">Big time saved.</span>
            </h1>
            <p className="hero-copy">
              Resize photos for exam forms, make PDFs and QR codes, pick colors and more. No
              sign-up. No uploads.
            </p>

            <div className="hero-actions">
              <button className="btn btn-primary btn-lg" type="button" onClick={() => open('photo')}>
                Fix a form photo <ArrowRight size={16} />
              </button>
              <button
                className="btn btn-secondary btn-lg"
                type="button"
                onClick={() => document.getElementById('tools')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Browse all tools <ArrowRight size={16} />
              </button>
            </div>

            <div className="search-wrap">
              <div className="search-box">
                <Search size={22} />
                <input
                  ref={searchRef}
                  id="tool-search"
                  role="combobox"
                  aria-haspopup="listbox"
                  aria-autocomplete="list"
                  aria-label="Search tools"
                  aria-controls="tool-search-results"
                  aria-expanded={Boolean(focused && query.trim() && results.length)}
                  aria-activedescendant={
                    focused && results[sel] ? `tool-option-${results[sel].id}` : undefined
                  }
                  autoComplete="off"
                  placeholder="Search tools… try &ldquo;resize photo&rdquo;"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value)
                    setSel(0)
                  }}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setTimeout(() => setFocused(false), 120)}
                  onKeyDown={onSearchKey}
                />
                {query ? (
                  <button
                    className="clear-btn"
                    onClick={() => {
                      setQuery('')
                      searchRef.current?.focus()
                    }}
                    aria-label="Clear search"
                  >
                    <X size={16} />
                  </button>
                ) : (
                  <span className="search-hint">
                    <kbd>⌘</kbd> <kbd>K</kbd> to search
                  </span>
                )}
              </div>
              {focused && query.trim() && (
                <div id="tool-search-results" className="search-results" role="listbox">
                  {results.length ? (
                    results.map((t, i) => {
                      const Icon = t.icon
                      return (
                        <button
                          key={t.id}
                          id={`tool-option-${t.id}`}
                          role="option"
                          aria-selected={i === sel}
                          className={`search-result ${i === sel ? 'sel' : ''}`}
                          onMouseEnter={() => setSel(i)}
                          onMouseDown={(e) => {
                            e.preventDefault()
                            open(t.id)
                          }}
                        >
                          <span className="ico">
                            <Icon size={20} />
                          </span>
                          <span>
                            <strong>{t.name}</strong>
                            <small>{t.description}</small>
                          </span>
                          <span className="cat">{t.category}</span>
                        </button>
                      )
                    })
                  ) : (
                    <div className="search-empty" role="status" aria-live="polite">
                      No tools match &ldquo;{query}&rdquo;.
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="trust-row">
              <span className="trust-badge">
                <Lock size={16} /> 100% private
              </span>
              <span className="trust-badge">
                <Zap size={16} /> In-browser
              </span>
              <span className="trust-badge">
                <Check size={16} /> Free forever
              </span>
              <span className="trust-badge">
                <Sparkles size={16} /> Open source
              </span>
            </div>

            <HeroDemo />
          </section>

          <section className="tools-section" id="tools" aria-labelledby="tools-heading">
            <div className="section-header">
              <div>
                <span className="section-label">The Toolkit</span>
                <h2 id="tools-heading" className="section-title">What do you need today?</h2>
              </div>
              <span className="section-count">
                {filtered.length} of {tools.length} tools
              </span>
            </div>

            <CategoryTabs value={category} onChange={setCategory} />

            <div className="tool-grid" role="list" aria-label="Available tools">
              {filtered.length ? (
                filtered.map((t, i) => {
                  const Icon = t.icon
                  const isFeatured = tileSize(t.id) === 'featured'
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={`tool-card ${isFeatured ? 'featured' : ''}`}
                      data-tool={t.id}
                      style={stagger(i)}
                      onClick={() => open(t.id)}
                      onMouseMove={glow}
                      role="listitem"
                      aria-label={`${t.name} — ${t.description}`}
                    >
                      <div className="card-header">
                        <span className="card-icon">
                          <Icon size={24} />
                        </span>
                        {t.tag && <span className="card-tag">{t.tag}</span>}
                      </div>
                      <div className="card-body">
                        <span className="card-category">{t.category}</span>
                        <h3 className="card-title">{t.name}</h3>
                        <p className="card-desc">{t.description}</p>
                      </div>
                      <div className="card-footer">
                        <span className="card-meta">Ready to use</span>
                        <span className="card-arrow" aria-hidden="true">
                          <ArrowRight size={18} />
                        </span>
                      </div>
                    </button>
                  )
                })
              ) : (
                <div className="no-results" role="status">
                  <CircleHelp size={48} />
                  <strong>No tools found</strong>
                  <span>Try a different search or category.</span>
                  <button
                    className="btn btn-secondary"
                    onClick={() => {
                      setQuery('')
                      setCategory('All tools')
                    }}
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </div>
          </section>

          <section className="steps" aria-label="How it works">
            {steps.map((s) => (
              <div className="step" key={s.n}>
                <span className="step-number">{s.n}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </section>

          <section className="privacy-banner" aria-label="Privacy promise">
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div className="privacy-icon" style={{ flexShrink: 0 }}>
                <Shield size={24} />
              </div>
              <div>
                <h3 style={{ margin: '0 0 4px', fontSize: '1.1rem' }}>Private by default.</h3>
                <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  Most file tools run on your device. Background Remover sends images to remove.bg for
                  processing.
                </p>
              </div>
            </div>
            <span className="trust-badge" style={{ marginLeft: 'auto', whiteSpace: 'nowrap' }}>
              <Check size={14} /> Local by default
            </span>
          </section>
        </main>
      )}

      <Footer onHome={goHome} onAbout={goAbout} />

      <nav className="tabbar" aria-label="Primary navigation">
        <button
          type="button"
          className={onHome ? 'tabbar-item active' : 'tabbar-item'}
          aria-current={onHome ? 'page' : undefined}
          onClick={goHome}
        >
          <Grid2X2 size={24} />
          <span>Tools</span>
        </button>
        <button type="button" className="tabbar-item" onClick={focusSearch}>
          <Search size={24} />
          <span>Search</span>
        </button>
        <button
          type="button"
          className={page === 'about' ? 'tabbar-item active' : 'tabbar-item'}
          aria-current={page === 'about' ? 'page' : undefined}
          onClick={goAbout}
        >
          <Info size={24} />
          <span>About</span>
        </button>
        <a className="tabbar-item" href={DARKI} target="_blank" rel="noreferrer">
          <Globe size={24} />
          <span>DARKI</span>
        </a>
      </nav>
    </div>
  )
}
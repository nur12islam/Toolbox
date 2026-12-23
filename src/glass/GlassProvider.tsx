import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { WALLPAPERS, renderWallpaperDataUrl, type WallpaperId } from './wallpapers'

export type AppearanceMode = 'auto' | 'light' | 'dark'

export interface GlassSettings {
  appearance: AppearanceMode
  wallpaper: WallpaperId
  /** Matches Theme::glass_tint in rust-glass (0 = clearest, 1 = fully tinted, default 0.35) */
  glassTint: number
  reduceTransparency: boolean
  reduceMotion: boolean
  increaseContrast: boolean
}

const DEFAULT_SETTINGS: GlassSettings = {
  appearance: 'auto',
  wallpaper: 'aurora',
  glassTint: 0.35,
  reduceTransparency: false,
  reduceMotion: false,
  increaseContrast: false,
}

const STORAGE_KEY = 'toolbox.rustglass.settings.v1'

function loadSettings(): GlassSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_SETTINGS
    const parsed = JSON.parse(raw) as Partial<GlassSettings>
    const validWp = WALLPAPERS.some((w) => w.id === parsed.wallpaper)
      ? (parsed.wallpaper as WallpaperId)
      : DEFAULT_SETTINGS.wallpaper
    const validApp: AppearanceMode =
      parsed.appearance === 'light' || parsed.appearance === 'dark' || parsed.appearance === 'auto'
        ? parsed.appearance
        : DEFAULT_SETTINGS.appearance
    const tint =
      typeof parsed.glassTint === 'number' && Number.isFinite(parsed.glassTint)
        ? Math.max(0, Math.min(1, parsed.glassTint))
        : DEFAULT_SETTINGS.glassTint
    return {
      appearance: validApp,
      wallpaper: validWp,
      glassTint: tint,
      reduceTransparency: Boolean(parsed.reduceTransparency),
      reduceMotion: Boolean(parsed.reduceMotion),
      increaseContrast: Boolean(parsed.increaseContrast),
    }
  } catch {
    return DEFAULT_SETTINGS
  }
}

interface GlassContextValue {
  settings: GlassSettings
  isDark: boolean
  wallpaperUrl: string
  update: (patch: Partial<GlassSettings>) => void
  reset: () => void
}

const GlassContext = createContext<GlassContextValue | null>(null)

export function GlassProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<GlassSettings>(loadSettings)
  const [wallpaperUrl, setWallpaperUrl] = useState('')

  const wpDef = useMemo(
    () => WALLPAPERS.find((w) => w.id === settings.wallpaper) || WALLPAPERS[0],
    [settings.wallpaper],
  )

  const isDark =
    settings.appearance === 'auto' ? wpDef.dark : settings.appearance === 'dark'

  const update = useCallback((patch: Partial<GlassSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }))
  }, [])

  const reset = useCallback(() => setSettings(DEFAULT_SETTINGS), [])

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
    } catch {
      // Ignore storage quota errors
    }
  }, [settings])

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      setWallpaperUrl(renderWallpaperDataUrl(settings.wallpaper))
    })
    return () => window.cancelAnimationFrame(id)
  }, [settings.wallpaper])

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = isDark ? 'dark' : 'light'
    root.dataset.reduceTransparency = settings.reduceTransparency ? 'true' : 'false'
    root.dataset.reduceMotion = settings.reduceMotion ? 'true' : 'false'
    root.dataset.increaseContrast = settings.increaseContrast ? 'true' : 'false'

    const tint = settings.reduceTransparency ? 0.96 : settings.glassTint
    // Mirrors rust-glass Material::REGULAR / THICK tint_above_default ramp
    const blurRegular = settings.reduceTransparency ? 0 : Math.round(14 + tint * 16)
    const blurThick = settings.reduceTransparency ? 0 : Math.round(24 + tint * 22)
    const sat = settings.reduceTransparency ? 100 : Math.round(145 + tint * 25)

    // Surface fills adapted for dark vs light glass (matching theme.rs)
    if (isDark) {
      const regA = settings.reduceTransparency ? 0.94 : +(0.18 + tint * 0.56).toFixed(3)
      const thickA = settings.reduceTransparency ? 0.96 : +(0.26 + tint * 0.56).toFixed(3)
      const sidebarA = settings.reduceTransparency ? 0.96 : +(0.28 + tint * 0.54).toFixed(3)
      const controlA = settings.reduceTransparency ? 0.9 : +(0.1 + tint * 0.2).toFixed(3)
      root.style.setProperty('--glass-bg', `rgba(28, 30, 38, ${regA})`)
      root.style.setProperty('--glass-bg-thick', `rgba(24, 26, 33, ${thickA})`)
      root.style.setProperty('--glass-bg-sidebar', `rgba(22, 24, 30, ${sidebarA})`)
      root.style.setProperty('--glass-bg-control', `rgba(255, 255, 255, ${controlA})`)
    } else {
      const regA = settings.reduceTransparency ? 0.95 : +(0.34 + tint * 0.52).toFixed(3)
      const thickA = settings.reduceTransparency ? 0.97 : +(0.46 + tint * 0.45).toFixed(3)
      const sidebarA = settings.reduceTransparency ? 0.97 : +(0.48 + tint * 0.44).toFixed(3)
      const controlA = settings.reduceTransparency ? 0.9 : +(0.42 + tint * 0.42).toFixed(3)
      root.style.setProperty('--glass-bg', `rgba(250, 251, 255, ${regA})`)
      root.style.setProperty('--glass-bg-thick', `rgba(252, 253, 255, ${thickA})`)
      root.style.setProperty('--glass-bg-sidebar', `rgba(248, 250, 255, ${sidebarA})`)
      root.style.setProperty('--glass-bg-control', `rgba(255, 255, 255, ${controlA})`)
    }

    root.style.setProperty('--glass-blur', `${blurRegular}px`)
    root.style.setProperty('--glass-blur-thick', `${blurThick}px`)
    root.style.setProperty('--glass-sat', `${sat}%`)
    root.style.setProperty('--wallpaper-fallback', wpDef.fallbackBg)
    root.style.setProperty('--glass-tint-val', String(tint))

    const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (themeMeta) themeMeta.content = isDark ? '#071126' : '#e6edf6'
  }, [isDark, settings, wpDef.fallbackBg])

  const value = useMemo(
    () => ({ settings, isDark, wallpaperUrl, update, reset }),
    [settings, isDark, wallpaperUrl, update, reset],
  )

  return <GlassContext.Provider value={value}>{children}</GlassContext.Provider>
}

export function useGlass() {
  const ctx = useContext(GlassContext)
  if (!ctx) throw new Error('useGlass must be used inside GlassProvider')
  return ctx
}

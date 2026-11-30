// The app's theme: a handful of choices kept in localStorage and written onto <html> as attributes, which
// packages/styles/themes.css turns into every colour, corner and size. The inline script in layouts/Html.astro applies
// the same attributes before first paint (keep the two in step), so a reload never flashes the default.
import { createSignal } from 'solid-js'
import { KIT_SERIES, brandSeries } from '../theme/charts'

export type Theme = {
  mode: 'light' | 'dark' | 'system'
  /** A #rrggbb accent, or null for the kit's indigo. */
  accent: string | null
  /** A second #rrggbb accent for highlights, badges and selected states, or null for none. */
  accent2: string | null
  /** Tinted neutrals take the accent's hue. */
  neutral: 'warm' | 'grey' | 'slate' | 'tinted'
  radius: 'sharp' | 'default' | 'round'
  density: 'compact' | 'default' | 'comfortable'
  /** The type pairing: Newsreader over Inter, Inter throughout, mono headings, or rounded Nunito throughout. */
  type: 'editorial' | 'modern' | 'technical' | 'friendly'
  /** How the sheet and cards stand off the canvas. */
  surface: 'flat' | 'bordered' | 'raised' | 'glass'
  /** The primary button: solid accent, a soft tint of it, or an outline. */
  buttons: 'solid' | 'soft' | 'outline'
  /** A pattern on the canvas behind the work. */
  backdrop: 'none' | 'dots' | 'grid' | 'grain' | 'glow'
  /** One stroke weight for every icon. */
  icons: 'thin' | 'regular' | 'bold'
  /** Chart series colours: the kit's, or led by the accent (theme/charts.ts). */
  charts: 'kit' | 'brand'
}

export const DEFAULT_THEME: Theme = {
  mode: 'light', accent: null, accent2: null, neutral: 'warm', radius: 'default', density: 'default', type: 'editorial',
  surface: 'bordered', buttons: 'solid', backdrop: 'none', icons: 'regular', charts: 'kit',
}
export const THEME_KEY = 'base.theme'
/** The active organization's brand theme, cached so the first paint has it (stores/brand.ts keeps it current). */
export const BRAND_THEME_KEY = 'base.brand.theme'

/** Accents that hold up as a button in the light and, lifted, in the dark. */
export const ACCENTS: { name: string; value: string | null; swatch: string }[] = [
  { name: 'Indigo', value: null, swatch: '#2f3572' },
  { name: 'Blue', value: '#1f5fa8', swatch: '#1f5fa8' },
  { name: 'Teal', value: '#17645c', swatch: '#17645c' },
  { name: 'Forest', value: '#2f6238', swatch: '#2f6238' },
  { name: 'Ochre', value: '#8a5a12', swatch: '#8a5a12' },
  { name: 'Rust', value: '#a24a26', swatch: '#a24a26' },
  { name: 'Plum', value: '#7a3272', swatch: '#7a3272' },
  { name: 'Ink', value: '#2b2b28', swatch: '#2b2b28' },
]

/** One-click looks: each just fills in the choices below it. */
const look = (t: Partial<Theme>): Theme => ({ ...DEFAULT_THEME, ...t })
/** One-click looks: each just fills in the choices below it. */
export const PRESETS: { name: string; theme: Theme; chip: [string, string] }[] = [
  { name: 'Paper', theme: DEFAULT_THEME, chip: ['#f2f0e8', '#2f3572'] },
  { name: 'Slate', theme: look({ accent: '#1f5fa8', neutral: 'slate', type: 'modern' }), chip: ['#eef0f4', '#1f5fa8'] },
  { name: 'Forest', theme: look({ accent: '#2f6238', radius: 'round', type: 'friendly' }), chip: ['#f2f0e8', '#2f6238'] },
  { name: 'Mono', theme: look({ accent: '#2b2b28', neutral: 'grey', radius: 'sharp', density: 'compact', type: 'technical' }), chip: ['#f0f0f0', '#2b2b28'] },
  { name: 'Midnight', theme: look({ mode: 'dark', neutral: 'slate', type: 'modern' }), chip: ['#16181d', '#a3aef0'] },
  { name: 'Ember', theme: look({ mode: 'dark', accent: '#a24a26' }), chip: ['#191813', '#e9a184'] },
  { name: 'Aurora', theme: look({ mode: 'dark', accent: '#17645c', accent2: '#a8327a', neutral: 'tinted', radius: 'round', type: 'modern', surface: 'glass', buttons: 'soft', backdrop: 'glow', charts: 'brand' }), chip: ['#141c1b', '#5fc4b4'] },
  { name: 'Studio', theme: look({ accent: '#a24a26', accent2: '#1f5fa8', neutral: 'grey', radius: 'sharp', type: 'technical', surface: 'flat', buttons: 'outline', backdrop: 'grid', icons: 'thin', charts: 'brand' }), chip: ['#f0f0f0', '#a24a26'] },
  { name: 'Candy', theme: look({ accent: '#7a3272', accent2: '#8a5a12', neutral: 'tinted', radius: 'round', density: 'comfortable', type: 'friendly', surface: 'raised', buttons: 'soft', backdrop: 'dots', icons: 'bold', charts: 'brand' }), chip: ['#f5eef4', '#7a3272'] },
]

const HEX = /^#[0-9a-f]{6}$/i
const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(v as T) ? (v as T) : fallback)

/** Anything (a parsed localStorage value, an organization's metadata) as a Theme, each field checked on its own. */
const hex = (v: unknown) => (typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : null)
export const toTheme = (t: any): Theme => ({
  mode: pick(t?.mode, ['light', 'dark', 'system'] as const, 'light'),
  accent: hex(t?.accent),
  accent2: hex(t?.accent2),
  neutral: pick(t?.neutral, ['warm', 'grey', 'slate', 'tinted'] as const, 'warm'),
  radius: pick(t?.radius, ['sharp', 'default', 'round'] as const, 'default'),
  density: pick(t?.density, ['compact', 'default', 'comfortable'] as const, 'default'),
  type: pick(t?.type, ['editorial', 'modern', 'technical', 'friendly'] as const, 'editorial'),
  surface: pick(t?.surface, ['flat', 'bordered', 'raised', 'glass'] as const, 'bordered'),
  buttons: pick(t?.buttons, ['solid', 'soft', 'outline'] as const, 'solid'),
  backdrop: pick(t?.backdrop, ['none', 'dots', 'grid', 'grain', 'glow'] as const, 'none'),
  icons: pick(t?.icons, ['thin', 'regular', 'bold'] as const, 'regular'),
  charts: pick(t?.charts, ['kit', 'brand'] as const, 'kit'),
})
const stored = (key: string): Theme | null => {
  try { const raw = localStorage.getItem(key); return raw ? toTheme(JSON.parse(raw)) : null } catch { return null }
}

const prefersDark = () => matchMedia('(prefers-color-scheme: dark)').matches

// Three layers, the first one set wins: a theme being tried out (the Brand settings), your own choice on this device
// (the Theme pill), the organization's brand. With none, the kit's own look.
const browser = typeof localStorage !== 'undefined'
const [own, setOwn] = createSignal<Theme | null>(browser ? stored(THEME_KEY) : null)
const [brand, setBrand] = createSignal<Theme | null>(browser ? stored(BRAND_THEME_KEY) : null)
const [trial, setTrial] = createSignal<Theme | null>(null)
const theme = () => trial() ?? own() ?? brand() ?? DEFAULT_THEME
/** Bumps after the page has been repainted in a new theme: canvases that copy colours out of CSS re-read them on it. */
const [painted, setPainted] = createSignal(0)
export { theme, painted as themePainted, brand as brandTheme }
/** Whether you've chosen a theme of your own here (so Reset has something to undo). */
export const hasOwnTheme = () => !!own()

/** Light or dark, with "system" settled. */
export const resolvedMode = (t: Theme = theme()) => (t.mode === 'system' ? (prefersDark() ? 'dark' : 'light') : t.mode)

const attr = (name: string, value: string | null) => {
  const d = document.documentElement
  value === null ? d.removeAttribute(name) : d.setAttribute(name, value)
}
let easing: ReturnType<typeof setTimeout> | undefined
const apply = (t: Theme, ease = true) => {
  const d = document.documentElement
  if (ease) { d.setAttribute('data-theming', ''); clearTimeout(easing); easing = setTimeout(() => d.removeAttribute('data-theming'), 260) }
  attr('data-mode', resolvedMode(t))
  attr('data-neutral', t.neutral === 'warm' ? null : t.neutral)
  attr('data-radius', t.radius === 'default' ? null : t.radius)
  attr('data-density', t.density === 'default' ? null : t.density)
  attr('data-type', t.type === 'editorial' ? null : t.type)
  attr('data-accent', t.accent ? '' : null)
  t.accent ? d.style.setProperty('--seed', t.accent) : d.style.removeProperty('--seed')
  attr('data-accent2', t.accent2 ? '' : null)
  t.accent2 ? d.style.setProperty('--seed2', t.accent2) : d.style.removeProperty('--seed2')
  attr('data-surface', t.surface === 'bordered' ? null : t.surface)
  attr('data-buttons', t.buttons === 'solid' ? null : t.buttons)
  attr('data-backdrop', t.backdrop === 'none' ? null : t.backdrop)
  attr('data-icons', t.icons === 'regular' ? null : t.icons)
  const series = seriesFor(t)
  for (let i = 0; i < 6; i++) series[i] ? d.style.setProperty(`--chart-${i + 1}`, series[i]) : d.style.removeProperty(`--chart-${i + 1}`)
  setPainted(n => n + 1)
}

const keep = (key: string, t: Theme | null) => {
  try { t ? localStorage.setItem(key, JSON.stringify(t)) : localStorage.removeItem(key) } catch { /* private mode: this tab only */ }
}
/** Your own choice, on this device: a change to whatever is showing now. */
export const setTheme = (patch: Partial<Theme>) => { const next = { ...(own() ?? brand() ?? DEFAULT_THEME), ...patch }; setOwn(next); keep(THEME_KEY, next); apply(theme()) }
/** Back to the organization's brand (or the kit's look, without one). */
export const resetTheme = () => { setOwn(null); keep(THEME_KEY, null); apply(theme()) }
/** The organization's brand theme, or null when it has none. */
export const setBrandTheme = (t: Theme | null) => { setBrand(t); keep(BRAND_THEME_KEY, t); apply(theme()) }
/** Tries a theme on over everything else without saving it; null takes it off again. */
export const tryTheme = (t: Theme | null) => { setTrial(t); apply(theme()) }
export const sameTheme = (a: Theme, b: Theme) => (Object.keys(DEFAULT_THEME) as (keyof Theme)[]).every(k => a[k] === b[k])

/** The chart series colours a theme sets as --chart-1…6, or none for the kit's (charts fall back to KIT_SERIES). */
const seriesFor = (t: Theme): string[] =>
  t.charts === 'brand' ? brandSeries([t.accent ?? '#2f3572', ...(t.accent2 ? [t.accent2] : [])], resolvedMode(t)) : []

/** The attributes that dress one element in a theme: for a preview that doesn't touch the page around it. */
export const themeAttrs = (t: Theme) => ({
  'data-mode': resolvedMode(t), 'data-neutral': t.neutral, 'data-radius': t.radius, 'data-type': t.type,
  'data-surface': t.surface, 'data-buttons': t.buttons, 'data-backdrop': t.backdrop, 'data-icons': t.icons,
  'data-accent': t.accent ? '' : undefined, 'data-accent2': t.accent2 ? '' : undefined,
  style: {
    '--seed': t.accent ?? '#2f3572', ...(t.accent2 ? { '--seed2': t.accent2 } : {}),
    ...Object.fromEntries(seriesFor(t).map((c, i) => [`--chart-${i + 1}`, c])),
  } as Record<string, string>,
})

/** The series colours to draw charts in now, as plain hex: the theme's, or the kit's. Re-read on themePainted. */
export const chartSeries = (): string[] => { const s = seriesFor(theme()); return s.length ? s : KIT_SERIES }

if (typeof window !== 'undefined') {
  apply(theme(), false)
  // "System" follows the OS as it flips; another tab's change is picked up too.
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (theme().mode === 'system') apply(theme()) })
  window.addEventListener('storage', e => {
    if (e.key === THEME_KEY) { setOwn(stored(THEME_KEY)); apply(theme()) }
    if (e.key === BRAND_THEME_KEY) { setBrand(stored(BRAND_THEME_KEY)); apply(theme()) }
  })
}

/** A CSS colour (a token like "--border", or any colour) as plain rgb()/rgba(), for canvas libraries that can't parse
    var() or oklch(). `alpha` multiplies its opacity. */
let probe: CanvasRenderingContext2D | null | undefined
export const cssColor = (color: string, alpha = 1) => {
  const value = color.startsWith('--') ? getComputedStyle(document.documentElement).getPropertyValue(color).trim() : color
  probe ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  if (!probe) return value
  probe.clearRect(0, 0, 1, 1)
  probe.fillStyle = '#000'
  probe.fillStyle = value
  probe.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data
  return `rgba(${r}, ${g}, ${b}, ${+((a / 255) * alpha).toFixed(3)})`
}

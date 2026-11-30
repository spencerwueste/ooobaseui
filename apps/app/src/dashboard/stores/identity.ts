// What the product is called and how it looks before anybody signs in: its name, a line under it, its logo, and the
// sign-in page's layout. It belongs to the organization's brand (stores/brand.ts saves it with the theme) and is
// cached on this device, so the sign-in page, the tab title and the favicon have it before anything has loaded. The
// inline script in layouts/Html.astro applies the cached name and favicon before first paint (keep the two in step).
import { createEffect, createRoot, createSignal } from 'solid-js'
import { SITE } from '@base/config'
import { theme } from './theme'

export type SignInLayout = 'picture' | 'brand' | 'centered'
export type Identity = {
  /** The product's name, or null for the kit's. */
  name: string | null
  /** A line under the name on the sign-in page's brand panel. */
  tagline: string | null
  /** The logo as a data: URL (a PNG, scaled down on upload), or null for a monogram of the name / the kit's mark. */
  logo: string | null
  /** A logo much wider than tall (a wordmark): it stands alone in the header, and the favicon falls back to a monogram. */
  logoWide: boolean
  /** The logo already spells the name, so the header doesn't repeat it beside the logo. */
  logoHasName: boolean
  signIn: SignInLayout
}
export const NO_IDENTITY: Identity = { name: null, tagline: null, logo: null, logoWide: false, logoHasName: false, signIn: 'picture' }
export const IDENTITY_KEY = 'base.brand.identity'

const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null)
/** Anything (a parsed cache, an organization's metadata) as an Identity, each field checked on its own. */
export const toIdentity = (v: any): Identity => ({
  name: text(v?.name, 40),
  tagline: text(v?.tagline, 120),
  // Only an image we scaled ourselves: a data URL of a PNG, and not an outsized one.
  logo: typeof v?.logo === 'string' && /^data:image\/png;base64,[a-z0-9+/=]+$/i.test(v.logo) && v.logo.length < 300_000 ? v.logo : null,
  logoWide: v?.logoWide === true,
  logoHasName: v?.logoHasName === true,
  signIn: v?.signIn === 'brand' || v?.signIn === 'centered' ? v.signIn : 'picture',
})
export const sameIdentity = (a: Identity, b: Identity) => (Object.keys(NO_IDENTITY) as (keyof Identity)[]).every(k => a[k] === b[k])

const browser = typeof localStorage !== 'undefined'
const cached = (): Identity => { try { return toIdentity(JSON.parse(localStorage.getItem(IDENTITY_KEY) || '{}')) } catch { return NO_IDENTITY } }
const [saved, setSaved] = createSignal<Identity>(browser ? cached() : NO_IDENTITY)
// One being tried out in the Brand settings, worn by the whole app until the tab closes.
const [trial, setTrial] = createSignal<Identity | null>(null)

/** The identity showing now. */
export const identity = () => trial() ?? saved()
/** The product's name as people should see it. */
export const productName = () => identity().name ?? SITE.name
/** The organization's identity (null clears it back to the kit's), kept on this device for next time. */
export const setIdentity = (i: Identity | null) => {
  setSaved(i ?? NO_IDENTITY)
  try { i ? localStorage.setItem(IDENTITY_KEY, JSON.stringify(i)) : localStorage.removeItem(IDENTITY_KEY) } catch { /* private mode */ }
}
export const tryIdentity = (i: Identity | null) => setTrial(i)

/** A square tile with the name's first letter, in the accent: the mark for a product with a name and no square logo. */
export function monogramSvg(name: string, accent: string) {
  const letter = (name.match(/[\p{L}\p{N}]/u)?.[0] ?? '?').toUpperCase()
  const [r, g, b] = [1, 3, 5].map(i => parseInt(accent.slice(i, i + 2), 16))
  const ink = 0.299 * r + 0.587 * g + 0.114 * b > 160 ? '#191813' : '#ffffff'
  const esc = letter.replace(/[<>&'"]/g, '')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="9" fill="${accent}"/><text x="16" y="21.5" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="17" font-weight="600" fill="${ink}">${esc}</text></svg>`
}

if (browser) {
  // The tab's title and icon follow the identity. Titles read "<page> · <product>", or just the product.
  let shownName: string = SITE.name
  createRoot(() => createEffect(() => {
    const id = identity(), name = productName(), accent = theme().accent ?? '#2f3572'
    if (document.title.endsWith(shownName)) document.title = document.title.slice(0, -shownName.length) + name
    shownName = name
    const icon = id.logo && !id.logoWide ? id.logo
      : id.name ? `data:image/svg+xml,${encodeURIComponent(monogramSvg(id.name, accent))}` : '/favicon.svg'
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.append(link) }
    if (link.getAttribute('href') !== icon) { link.href = icon; link.type = icon.startsWith('data:image/png') ? 'image/png' : 'image/svg+xml' }
  }))
}

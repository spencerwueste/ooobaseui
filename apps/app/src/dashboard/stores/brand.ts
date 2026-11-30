// The active organization's brand: the brief somebody wrote, the theme chosen from it, and its identity (name, logo,
// sign-in page: stores/identity.ts). Kept in the organization's
// metadata on the auth service (owners and admins may change it), so everybody in the organization gets the theme;
// each person can still lay their own choice over it with the Theme pill.
import { createEffect, createRoot, createSignal, on } from 'solid-js'
import { account, authClient } from '../auth'
import { NO_TONES, type Tones } from '../brand/generate'
import { resetTheme, setBrandTheme, toTheme, type Theme } from './theme'
import { NO_IDENTITY, setIdentity, toIdentity, type Identity } from './identity'

/** `theme` is null for a brand that only names the product and leaves the look as it is. */
export type Brand = { description: string; tones: Tones; color: string | null; theme: Theme | null; option: string | null; identity: Identity }

const tone = (v: unknown) => (typeof v === 'number' && v >= -2 && v <= 2 ? Math.round(v) : 0)
const toBrand = (b: any): Brand | null => (b && typeof b === 'object' && (b.theme || b.identity) ? {
  description: typeof b.description === 'string' ? b.description.slice(0, 600) : '',
  tones: { playful: tone(b.tones?.playful), warmth: tone(b.tones?.warmth), modern: tone(b.tones?.modern), airy: tone(b.tones?.airy) },
  color: typeof b.color === 'string' && /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : null,
  theme: b.theme ? toTheme(b.theme) : null,
  option: typeof b.option === 'string' ? b.option : null,
  identity: toIdentity(b.identity),
} : null)
// better-auth hands metadata back as it was stored: an object, or the JSON text of one.
const parse = (m: unknown): Record<string, unknown> => {
  if (m && typeof m === 'object') return m as Record<string, unknown>
  try { const v = JSON.parse(String(m ?? '')); return v && typeof v === 'object' ? v : {} } catch { return {} }
}

const [brand, setBrand] = createSignal<Brand | null>(null)
/** The organization the brand above belongs to; null while it's still being fetched. */
const [loadedFor, setLoadedFor] = createSignal<string | null>(null)
let metadata: Record<string, unknown> = {}

const load = async (organizationId: string) => {
  const r = await authClient.organization.getFullOrganization({ query: { organizationId } })
  if (account.activeOrgId() !== organizationId) return // switched away meanwhile
  if (r.error) { setLoadedFor(organizationId); return } // keep the cached theme: better than a flash back to default
  metadata = parse((r.data as { metadata?: unknown } | null)?.metadata)
  const b = toBrand(metadata.brand)
  setBrand(b); setBrandTheme(b?.theme ?? null); setIdentity(b?.identity ?? null); setLoadedFor(organizationId)
}

// Follows whichever organization is active. Signed out, the brand stays as cached so the sign-in page keeps the look.
createRoot(() => createEffect(on(account.activeOrgId, id => { setLoadedFor(null); if (id) void load(id); else setBrand(null) })))

const write = async (next: Brand | null) => {
  const organizationId = account.activeOrgId()
  if (!organizationId) throw new Error('No organization is active.')
  const data = { ...metadata, brand: next ?? undefined }
  const r = await authClient.organization.update({ organizationId, data: { metadata: data } })
  if (r.error) throw new Error(r.error.message ?? 'The brand couldn’t be saved.')
  metadata = data
  setBrand(next); setBrandTheme(next?.theme ?? null); setIdentity(next?.identity ?? null)
}

export { brand }
export const brandLoaded = () => loadedFor() === account.activeOrgId()
/** Saves the brand for the whole organization, and drops your own theme on this device so you see it as others will. */
export const saveBrand = async (b: Brand) => { await write(b); resetTheme() }
export const removeBrand = () => write(null)
export const EMPTY_BRIEF = { description: '', tones: NO_TONES, color: null as string | null, identity: NO_IDENTITY }

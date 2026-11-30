// Settings is a dialog over whatever page is open, as the provider portal's (and Pixposa's): opened from the profile
// card at the foot of the rail, or with ⌘, / Ctrl+,. Kept in `?settings=<part>` so a link can open it.
import { createSignal } from 'solid-js'

/** The parts of the Settings dialog, in the order its side list shows them. */
export const SETTINGS_TABS = ['account', 'organization', 'team', 'brand', 'billing', 'notifications', 'preferences', 'shortcuts'] as const
export type SettingsTab = (typeof SETTINGS_TABS)[number]

const fromUrl = (): SettingsTab | null => {
  const t = new URLSearchParams(location.search).get('settings')
  return (SETTINGS_TABS as readonly string[]).includes(t ?? '') ? (t as SettingsTab) : null
}
const [tab, setTab] = createSignal<SettingsTab | null>(fromUrl())
const write = (t: SettingsTab | null) => {
  const u = new URL(location.href)
  t ? u.searchParams.set('settings', t) : u.searchParams.delete('settings')
  history.replaceState(history.state, '', u)
  setTab(t)
}
export const settingsTab = tab
export const openSettings = (t: SettingsTab = 'account') => write(t)
export const closeSettings = () => write(null)

// Whether the activity column beside a request is open. Collapsed by default; the choice is kept per browser.
import { createSignal } from 'solid-js'

const KEY = 'base:activity-open'
const [open, set] = createSignal(typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === '1')

export const activityOpen = open
export const toggleActivity = () => {
  const v = !open()
  set(v)
  try { localStorage.setItem(KEY, v ? '1' : '0') } catch { /* private mode */ }
}

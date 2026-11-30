// The look choices the Theme pill (ThemePicker.tsx) and Settings → Brand both offer, with their labels, so the two
// never disagree on what an option is called. What each one changes is in packages/styles/themes.css.
import type { Theme } from '../stores/theme'

type Choice<K extends keyof Theme> = { key: K; label: string; options: { value: Theme[K]; label: string }[] }

export const NEUTRALS: Choice<'neutral'> = { key: 'neutral', label: 'Neutrals', options: [{ value: 'warm', label: 'Warm' }, { value: 'grey', label: 'Grey' }, { value: 'slate', label: 'Slate' }, { value: 'tinted', label: 'Tinted' }] }
export const SURFACES: Choice<'surface'> = { key: 'surface', label: 'Surfaces', options: [{ value: 'flat', label: 'Flat' }, { value: 'bordered', label: 'Bordered' }, { value: 'raised', label: 'Raised' }, { value: 'glass', label: 'Glass' }] }
export const BUTTONS: Choice<'buttons'> = { key: 'buttons', label: 'Buttons', options: [{ value: 'solid', label: 'Solid' }, { value: 'soft', label: 'Soft' }, { value: 'outline', label: 'Outline' }] }
export const BACKDROPS: Choice<'backdrop'> = { key: 'backdrop', label: 'Backdrop', options: [{ value: 'none', label: 'None' }, { value: 'dots', label: 'Dots' }, { value: 'grid', label: 'Grid' }, { value: 'grain', label: 'Grain' }, { value: 'glow', label: 'Glow' }] }
export const ICONS: Choice<'icons'> = { key: 'icons', label: 'Icons', options: [{ value: 'thin', label: 'Thin' }, { value: 'regular', label: 'Regular' }, { value: 'bold', label: 'Bold' }] }
export const CHARTS: Choice<'charts'> = { key: 'charts', label: 'Charts', options: [{ value: 'kit', label: 'Kit colours' }, { value: 'brand', label: 'From the accent' }] }

/** The newer look choices, in the order both panels show them. */
export const LOOK = [SURFACES, BUTTONS, BACKDROPS, ICONS, CHARTS] as const

/** Second accents that sit well beside any of the main ones. */
export const ACCENTS_2: { name: string; value: string }[] = [
  { name: 'Coral', value: '#b5452f' },
  { name: 'Amber', value: '#8a5a12' },
  { name: 'Lime', value: '#4d6b12' },
  { name: 'Teal', value: '#17645c' },
  { name: 'Sky', value: '#1f5fa8' },
  { name: 'Magenta', value: '#a8327a' },
]

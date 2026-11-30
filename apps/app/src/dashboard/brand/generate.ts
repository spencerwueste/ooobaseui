// From a description of a brand to themes for it, by rule: no model, no network, the same answer every time.
//
// 1. readBrief: words in the description that say something (an industry, a mood, a colour) nudge four tones and
//    suggest a hue. The Brand settings show what was picked up, and the tones as sliders the person can overrule.
// 2. generate: the tones and hue become a Theme (accent, neutrals, corners, type, density), plus two variations on it,
//    each with the reasons behind its choices so nothing is a black box. That covers the newer choices too: how
//    surfaces stand off the canvas, the button style, a backdrop, icon weight, a second accent and brand charts.
// The accent is always darkened until it reads on the card surface (WCAG 4.5:1), whatever it started as.
import type { Theme } from '../stores/theme'

/** Each from -2 to 2. */
export type Tones = {
  /** serious (-) to playful (+) */ playful: number
  /** cool (-) to warm (+) */ warmth: number
  /** classic (-) to modern (+) */ modern: number
  /** dense (-) to airy (+) */ airy: number
}
export const NO_TONES: Tones = { playful: 0, warmth: 0, modern: 0, airy: 0 }
export type Brief = { description: string; tones: Tones; /** A colour the brand already has (#rrggbb), kept as the accent. */ color: string | null }
export type Reading = { tones: Tones; hue: number | null; hueFrom: string | null; technical: boolean; heard: string[] }
export type Option = { name: string; blurb: string; theme: Theme; reasons: string[] }

type Cue = { words: string[]; label: string; tones?: Partial<Tones>; hue?: number; technical?: boolean }
// Stems, matched at the start of a word: "bank" hears "banking", "playful" hears "playfully".
const CUES: Cue[] = [
  // Industries
  { label: 'finance', words: ['bank', 'financ', 'fintech', 'account', 'bookkeep', 'invoic', 'tax', 'payroll', 'insur', 'invest', 'payment', 'lending', 'mortgage'], tones: { playful: -1, warmth: -1 }, hue: 250 },
  { label: 'legal', words: ['legal', 'law', 'lawyer', 'attorney', 'complian', 'contract', 'notary', 'audit'], tones: { playful: -2, modern: -1 }, hue: 265 },
  { label: 'health', words: ['health', 'medic', 'clinic', 'dental', 'pharma', 'patient', 'therap', 'wellness', 'care', 'hospital', 'nurs'], tones: { playful: -1, airy: 1 }, hue: 190 },
  { label: 'nature', words: ['eco', 'garden', 'organic', 'sustainab', 'farm', 'plant', 'outdoor', 'forest', 'climate', 'solar', 'nature', 'green energy'], tones: { warmth: 1 }, hue: 150 },
  { label: 'children', words: ['kid', 'child', 'toy', 'nursery', 'preschool', 'family', 'parent'], tones: { playful: 2, warmth: 1, airy: 1 }, hue: 55 },
  { label: 'food', words: ['food', 'coffee', 'cafe', 'bakery', 'restaurant', 'kitchen', 'recipe', 'catering', 'brew', 'wine', 'grocer'], tones: { warmth: 2, playful: 1 }, hue: 45 },
  { label: 'developer tools', words: ['developer', 'devtool', 'api', 'sdk', 'infrastructure', 'cloud', 'devops', 'database', 'open source', 'engineer', 'code', 'terminal', 'observab', 'deploy'], tones: { modern: 2, warmth: -1, airy: -1 }, hue: 265, technical: true },
  { label: 'data', words: ['data', 'analytic', 'dashboard', 'metric', 'report', 'monitor'], tones: { modern: 1, airy: -1 }, hue: 240 },
  { label: 'security', words: ['security', 'secure', 'privacy', 'encrypt', 'identity', 'fraud'], tones: { playful: -2, warmth: -1 }, hue: 255 },
  { label: 'luxury', words: ['luxury', 'premium', 'boutique', 'jewel', 'couture', 'bespoke', 'exclusive', 'atelier'], tones: { playful: -1, modern: -2, airy: 2 }, hue: 75 },
  { label: 'creative', words: ['creative', 'design', 'studio', 'art', 'agency', 'media', 'music', 'photo', 'film', 'fashion'], tones: { playful: 1, modern: 1 }, hue: 320 },
  { label: 'education', words: ['educat', 'school', 'learn', 'course', 'student', 'teach', 'tutor', 'universit', 'training'], tones: { playful: 1, warmth: 1 }, hue: 235 },
  { label: 'community', words: ['nonprofit', 'non-profit', 'charity', 'communit', 'volunteer', 'church', 'neighbo', 'cooperative'], tones: { warmth: 2, modern: -1 }, hue: 30 },
  { label: 'travel', words: ['travel', 'hotel', 'hospitality', 'tour', 'booking', 'flight', 'holiday'], tones: { airy: 1, warmth: 1 }, hue: 215 },
  { label: 'property', words: ['real estate', 'property', 'home', 'housing', 'architect', 'interior', 'construction'], tones: { modern: -1, warmth: 1 }, hue: 60 },
  { label: 'fitness', words: ['fitness', 'gym', 'sport', 'athlet', 'workout', 'running', 'cycling'], tones: { playful: 1, modern: 1, airy: -1 }, hue: 30 },
  { label: 'logistics', words: ['logistic', 'shipping', 'freight', 'warehouse', 'supply chain', 'fleet', 'operations', 'procurement'], tones: { playful: -1, airy: -1 }, hue: 245 },
  { label: 'people', words: ['hr', 'hiring', 'recruit', 'people team', 'talent', 'onboarding'], tones: { warmth: 1, playful: 1 }, hue: 290 },
  // Moods
  { label: 'calm', words: ['calm', 'quiet', 'gentle', 'soft', 'peaceful', 'soothing', 'relax'], tones: { playful: -1, airy: 1 } },
  { label: 'trustworthy', words: ['trust', 'reliable', 'dependable', 'professional', 'serious', 'formal', 'corporate', 'enterprise'], tones: { playful: -2 } },
  { label: 'playful', words: ['playful', 'fun', 'quirky', 'cheerful', 'joy', 'bold', 'vibrant', 'energetic', 'loud', 'lively', 'colourful', 'colorful'], tones: { playful: 2 } },
  { label: 'friendly', words: ['friendly', 'approachable', 'human', 'welcoming', 'kind', 'casual', 'simple'], tones: { playful: 1, warmth: 1 } },
  { label: 'warm', words: ['warm', 'cozy', 'cosy', 'homely', 'handmade', 'craft', 'rustic', 'earthy'], tones: { warmth: 2 } },
  { label: 'cool', words: ['cool', 'crisp', 'clinical', 'icy', 'sleek'], tones: { warmth: -2 } },
  { label: 'modern', words: ['modern', 'minimal', 'clean', 'contemporary', 'fresh', 'startup', 'tech', 'futur', 'innovat'], tones: { modern: 2 } },
  { label: 'classic', words: ['classic', 'tradition', 'heritage', 'timeless', 'elegant', 'established', 'vintage', 'editorial', 'literary'], tones: { modern: -2 } },
  { label: 'airy', words: ['airy', 'spacious', 'roomy', 'breathing', 'light'], tones: { airy: 2 } },
  { label: 'dense', words: ['dense', 'compact', 'efficient', 'power user', 'information', 'fast'], tones: { airy: -2 } },
  // Colours, named outright: these beat an industry's usual hue.
  { label: 'red', words: ['red', 'crimson', 'scarlet'], hue: 25 },
  { label: 'orange', words: ['orange', 'amber', 'terracotta', 'rust'], hue: 55 },
  { label: 'yellow', words: ['yellow', 'gold', 'mustard', 'ochre'], hue: 85 },
  { label: 'green', words: ['green', 'emerald', 'olive', 'sage', 'mint'], hue: 150 },
  { label: 'teal', words: ['teal', 'turquoise', 'aqua', 'cyan'], hue: 195 },
  { label: 'blue', words: ['blue', 'navy', 'azure', 'cobalt'], hue: 250 },
  { label: 'purple', words: ['purple', 'violet', 'indigo', 'lavender', 'plum'], hue: 300 },
  { label: 'pink', words: ['pink', 'rose', 'magenta', 'coral'], hue: 350 },
]
const COLOUR_WORDS = new Set(['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink'])

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** What the description says: the tones it suggests, a hue if it points at one, and the cues that were heard. */
export function readBrief(description: string): Reading {
  const text = ` ${description.toLowerCase().replace(/[^a-z0-9\- ]+/g, ' ')} `
  const tones = { ...NO_TONES }
  const heard: string[] = []
  let hue: number | null = null, hueFrom: string | null = null, named = false, technical = false
  // Short words ("red", "tax", "art") must be the whole word, give or take a plural; longer ones are stems.
  const at = (w: string) => (w.length <= 4 ? new RegExp(` ${w}s? `).test(text) : text.includes(` ${w}`))
  const negated = (w: string) => new RegExp(` (not|no|never|isn t|aren t|without|less) (too |very |so |that )?${w}`).test(text)
  for (const cue of CUES) {
    const hits = cue.words.filter(at)
    // "not playful", "isn't corporate": a cue that only appears after a negation is skipped.
    if (!hits.length || hits.every(negated)) continue
    heard.push(cue.label)
    for (const k of Object.keys(cue.tones ?? {}) as (keyof Tones)[]) tones[k] += cue.tones![k]!
    if (cue.technical) technical = true
    const colour = COLOUR_WORDS.has(cue.label)
    if (cue.hue !== undefined && (hue === null || (colour && !named))) { hue = cue.hue; hueFrom = cue.label; named = colour }
  }
  for (const k of Object.keys(tones) as (keyof Tones)[]) tones[k] = clamp(tones[k], -2, 2)
  return { tones, hue, hueFrom, technical, heard }
}

// ---- Colour: OKLCH in and out of sRGB hex, and WCAG contrast ----
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)
const rgbOf = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)

export function hexToOklch(hex: string): { l: number; c: number; h: number } {
  const [r, g, b] = rgbOf(hex).map(toLinear)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return { l: L, c: Math.hypot(A, B), h: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360 }
}
const oklchToRgb = (L: number, C: number, H: number) => {
  const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180)
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
}
/** OKLCH as #rrggbb; a colour the screen can't show loses chroma until it can. */
export function oklchToHex(L: number, C: number, H: number): string {
  let rgb = oklchToRgb(L, C, H)
  while (C > 0 && rgb.some(v => v < -0.0005 || v > 1.0005)) { C = Math.max(0, C - 0.004); rgb = oklchToRgb(L, C, H) }
  return '#' + rgb.map(v => Math.round(clamp(toGamma(clamp(v, 0, 1)), 0, 1) * 255).toString(16).padStart(2, '0')).join('')
}
const luminance = (hex: string) => { const [r, g, b] = rgbOf(hex).map(toLinear); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
export const contrast = (a: string, b: string) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05) }

const CARD = '#faf9f4' // the lightest surface an accent sits on, as a link or a button
/** The colour, darkened only as far as it takes to read on the card surface. */
export function readable(hex: string): string {
  let { l, c, h } = hexToOklch(hex), out = hex.toLowerCase()
  while (contrast(out, CARD) < 4.5 && l > 0.1) { l -= 0.01; out = oklchToHex(l, c, h) }
  return out
}

/** The colour a logo is mostly made of, ignoring its whites, blacks and greys. Null when it has none (a mono mark). */
export async function logoColor(file: File): Promise<string | null> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    await new Promise<void>((ok, fail) => { img.onload = () => ok(); img.onerror = () => fail(new Error('That file couldn’t be read as an image.')); img.src = url })
    const size = 64, canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0, size, size)
    const px = ctx.getImageData(0, 0, size, size).data
    // Pixels vote by hue, in 12 buckets of 30°, weighted by how saturated they are; the winning bucket's average is the colour.
    const buckets = Array.from({ length: 12 }, () => ({ w: 0, r: 0, g: 0, b: 0 }))
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 128) continue
      const hex = '#' + [px[i], px[i + 1], px[i + 2]].map(v => v.toString(16).padStart(2, '0')).join('')
      const { c, h, l } = hexToOklch(hex)
      if (c < 0.04 || l > 0.95 || l < 0.12) continue
      const k = buckets[Math.floor(h / 30) % 12]
      k.w += c; k.r += px[i] * c; k.g += px[i + 1] * c; k.b += px[i + 2] * c
    }
    const top = buckets.reduce((a, b) => (b.w > a.w ? b : a))
    if (top.w < 1) return null
    return '#' + [top.r, top.g, top.b].map(v => Math.round(v / top.w).toString(16).padStart(2, '0')).join('')
  } finally { URL.revokeObjectURL(url) }
}

const HUE_NAMES: [number, string][] = [[38, 'red'], [70, 'orange'], [110, 'ochre'], [165, 'green'], [215, 'teal'], [270, 'blue'], [315, 'violet'], [345, 'plum'], [361, 'rose']]
const hueName = (h: number) => HUE_NAMES.find(([end]) => h < end)![1]
const ROUNDER = { sharp: 'default', default: 'round', round: 'round' } as const
const SHARPER = { round: 'default', default: 'sharp', sharp: 'sharp' } as const

/** Three themes for the brief: the direct reading of it, a louder take and a quieter one. */
export function generate(brief: Brief, mode: Theme['mode'] = 'light'): Option[] {
  const read = readBrief(brief.description)
  const t = brief.tones
  const why: string[] = []

  // The accent. A colour the brand already has is kept; otherwise the hue comes from what was said, else the tone.
  let hue: number, chroma = clamp(0.1 + 0.02 * t.playful, 0.06, 0.15), light = clamp(0.4 + 0.03 * t.playful, 0.34, 0.47)
  let fixed: string | null = null
  if (brief.color) {
    fixed = readable(brief.color)
    const o = hexToOklch(fixed)
    hue = o.h; chroma = o.c; light = o.l
    why.push(fixed === brief.color.toLowerCase() ? 'Your brand colour, as it is' : 'Your brand colour, darkened a little so text in it stays readable')
  } else if (read.hue !== null) {
    hue = read.hue
    why.push(`${cap(hueName(hue))} because you mentioned ${read.hueFrom}`)
  } else {
    hue = t.warmth >= 1 ? 45 : t.warmth <= -1 ? 250 : 277
    why.push(t.warmth >= 1 ? 'A warm ochre to match the tone' : t.warmth <= -1 ? 'A cool blue to match the tone' : 'The kit’s indigo, as nothing pointed to a colour')
  }
  const accent = (l: number, c: number, h: number) => readable(oklchToHex(l, c, (h + 360) % 360))

  const neutral: Theme['neutral'] = t.warmth >= 1 ? 'warm' : t.warmth <= -1 ? 'slate' : t.modern >= 1 ? 'grey' : 'warm'
  why.push({ warm: 'Warm paper neutrals', slate: 'Cool slate neutrals', grey: 'Plain grey neutrals, for a modern feel' }[neutral])

  const radius: Theme['radius'] = t.playful >= 1 ? 'round' : t.playful <= -1 && t.modern >= 0 ? 'sharp' : 'default'
  why.push({ round: 'Round corners, because it’s playful', sharp: 'Sharp corners, because it’s serious', default: 'Moderate corners' }[radius])

  const type: Theme['type'] = read.technical ? 'technical' : t.playful >= 2 || (t.playful >= 1 && t.warmth >= 1) ? 'friendly' : t.modern >= 1 ? 'modern' : 'editorial'
  why.push({ technical: 'Mono headings, for a technical product', friendly: 'Rounded Nunito throughout, for a friendly voice', modern: 'Inter throughout, for a modern feel', editorial: 'Serif headings, for a classic, considered voice' }[type])

  const density: Theme['density'] = t.airy >= 1 ? 'comfortable' : t.airy <= -1 ? 'compact' : 'default'
  if (density !== 'default') why.push(density === 'comfortable' ? 'Roomy spacing' : 'Compact spacing, to fit more on screen')

  // Surfaces: a soft lift when it's airy or playful, flat sheets when it's modern and dense, the kit's hairlines otherwise.
  const surface: Theme['surface'] = t.airy >= 1 || (t.playful >= 1 && t.modern >= 0) ? 'raised' : t.modern >= 1 && t.airy <= -1 ? 'flat' : 'bordered'
  why.push({ raised: 'Raised cards with a soft shadow, for an open feel', flat: 'Flat sheets without borders, to keep it lean', bordered: 'Hairline borders, the classic way', glass: '' }[surface])

  const backdrop: Theme['backdrop'] = read.technical ? 'grid' : t.warmth >= 1 && t.modern <= 0 ? 'grain' : t.playful >= 1 ? 'dots' : t.modern >= 2 ? 'glow' : 'none'
  if (backdrop !== 'none') why.push({ grid: 'A faint grid behind the work, like graph paper', grain: 'Paper grain on the canvas, for warmth', dots: 'A dot pattern on the canvas, for some fun', glow: 'A soft glow of the accent behind the work', none: '' }[backdrop])

  const buttons: Theme['buttons'] = read.technical ? 'outline' : t.playful >= 1 ? 'soft' : 'solid'
  if (buttons !== 'solid') why.push(buttons === 'soft' ? 'Soft tinted buttons, friendlier than solid ones' : 'Outlined buttons, for a precise, tool-like look')

  const icons: Theme['icons'] = t.playful >= 2 || (t.playful >= 1 && t.airy <= 0) ? 'bold' : t.modern <= -1 || t.airy >= 2 ? 'thin' : 'regular'
  if (icons !== 'regular') why.push(icons === 'bold' ? 'Bold icons, to match the playful tone' : 'Thin icons, for a light, refined touch')

  // A second accent across the wheel for playful brands; the others keep to one colour.
  const accent2 = t.playful >= 1 ? accent(clamp(light + 0.04, 0.34, 0.5), clamp(chroma, 0.09, 0.16), hue + 150) : null
  if (accent2) why.push(`A second accent in ${hueName((hue + 150) % 360)}, for badges and highlights`)

  const base: Theme = { mode, accent: fixed ?? accent(light, chroma, hue), accent2, neutral, radius, density, type, surface, buttons, backdrop, icons, charts: 'brand' }
  why.push('Charts in the brand’s colours')
  const bolder: Theme = {
    ...base,
    // A brand colour is never swapped for another hue: it only gets more saturated.
    accent: accent(clamp(light + 0.04, 0.3, 0.5), clamp(chroma + 0.05, 0.1, 0.2), fixed ? hue : hue + 18),
    radius: ROUNDER[radius],
    type: type === 'editorial' ? 'modern' : type,
    // Turned up: neutrals that lean into the accent, a second accent, more lift, and a glow if there's no backdrop.
    accent2: accent2 ?? accent(clamp(light + 0.04, 0.34, 0.5), clamp(chroma + 0.03, 0.1, 0.17), hue + 150),
    neutral: 'tinted',
    surface: surface === 'bordered' ? 'raised' : surface === 'raised' ? 'glass' : surface,
    backdrop: backdrop === 'none' ? 'glow' : backdrop,
    buttons: buttons === 'solid' && t.playful >= 0 ? 'soft' : buttons,
  }
  const quieter: Theme = {
    ...base,
    accent: accent(clamp(light - 0.05, 0.26, 0.42), chroma * 0.45, hue),
    neutral: neutral === 'slate' ? 'grey' : neutral,
    radius: SHARPER[radius],
    type: type === 'friendly' ? 'modern' : type,
    // Toned down: one colour, no backdrop, flat or hairline surfaces, solid buttons, lighter icons.
    accent2: null,
    surface: surface === 'raised' ? 'bordered' : surface,
    backdrop: 'none',
    buttons: 'solid',
    icons: icons === 'bold' ? 'regular' : icons === 'regular' && t.modern <= 0 ? 'thin' : icons,
  }
  return [
    { name: 'Signature', blurb: 'The direct reading of your brief.', theme: base, reasons: why },
    { name: 'Bolder', blurb: 'Same direction, turned up.', theme: bolder, reasons: [fixed ? 'Your colour, more saturated' : `A brighter ${hueName((hue + 18) % 360)}, a step around the wheel`, 'Rounder corners', ...(bolder.type !== type ? ['Inter headings, for more punch'] : []), 'Neutrals tinted with the accent', ...(!accent2 ? ['A second accent across the colour wheel'] : []), ...(bolder.surface !== surface ? [bolder.surface === 'glass' ? 'Frosted-glass surfaces' : 'Raised cards'] : []), ...(bolder.backdrop !== backdrop ? ['A glow of the accent behind the work'] : []), ...(bolder.buttons !== buttons ? ['Soft tinted buttons'] : [])] },
    { name: 'Quieter', blurb: 'Same direction, toned down.', theme: quieter, reasons: ['A darker, greyer cut of the accent', 'Tighter corners', ...(quieter.neutral !== neutral ? ['Neutral greys'] : []), ...(quieter.type !== type ? ['Inter in place of Nunito'] : []), 'One colour, no backdrop', ...(quieter.icons !== icons ? [quieter.icons === 'thin' ? 'Thin icons' : 'Regular icons'] : [])] },
  ]
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

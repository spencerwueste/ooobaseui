// Chart colours. "Kit" is the palette the charts have always had. "Brand" leads with the accent (and the second
// accent, when there is one), then fills in from a validated categorical palette, in an order where every pair of
// neighbours stays apart for normal vision (OKLab ΔE ≥ 15) and for the three kinds of colour blindness (ΔE ≥ 8).
//
// The checks are the ones in the dataviz palette validator. Swept offline over every accent hue in steps of 5°, with
// and without a second accent, and over 3,000 random brand colours, in both modes: every palette this returns passes
// the validator's hard checks (lightness band, chroma floor, CVD separation, normal-vision floor). When an accent
// leaves too little room (fewer than four colours would stand apart), the validated palette is used as it is.

/** The validated palette, light and dark: the same hues stepped for each surface. */
const REFERENCE = {
  light: ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#6250d6', '#e34948'],
  dark: ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#0ca30c', '#9085e9', '#e66767'],
}
/** The kit's own series colours, as the charts drew them before there was a choice. */
export const KIT_SERIES = ['#5560c4', '#d9822b', '#2f9e6e', '#c2467d', '#7a5cc9', '#3b9bb5', '#b8a02a', '#d64b4b', '#6b7a2f', '#8a6d5a']

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)
const linear = (hex: string) => [1, 3, 5].map(i => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255))
const oklab = ([r, g, b]: number[]) => {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}
const oklch = (hex: string) => { const [L, a, b] = oklab(linear(hex)); return { l: L, c: Math.hypot(a, b), h: (Math.atan2(b, a) * 180 / Math.PI + 360) % 360 } }
const fromOklch = (L: number, C: number, H: number) => {
  const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180)
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
}
const hex = (L: number, C: number, H: number) => {
  let rgb = fromOklch(L, C, H)
  while (C > 0 && rgb.some(v => v < 0 || v > 1)) { C -= 0.004; rgb = fromOklch(L, C, H) }
  return '#' + rgb.map(v => Math.round(clamp(toGamma(clamp(v, 0, 1)), 0, 1) * 255).toString(16).padStart(2, '0')).join('')
}

// Colour-blindness simulation (Machado et al. 2009, severity 1), as the validator does it.
const CVD = [
  [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
]
const simulate = (rgb: number[], m: number[][]) => m.map(row => clamp(row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2], 0, 1))
const deltaE = (a: number[], b: number[]) => { const x = oklab(a), y = oklab(b); return 100 * Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) }
const normalDelta = (a: string, b: string) => deltaE(linear(a), linear(b))
/** 1 or more when two colours stand apart for everyone: ΔE 15 to normal vision, 8 under each kind of CVD. */
const apart = (a: string, b: string) => {
  const la = linear(a), lb = linear(b)
  return Math.min(deltaE(la, lb) / 15, ...CVD.map(m => deltaE(simulate(la, m), simulate(lb, m)) / 8))
}

/** An accent as a chart mark: light enough to read as a mark, inside the validator's lightness band, never greyish. */
const asMark = (seed: string, mode: 'light' | 'dark') => {
  const { l, c, h } = oklch(seed)
  let L = mode === 'dark' ? 0.66 : clamp(l + 0.12, 0.52, 0.62), out = hex(L, Math.max(c, 0.13), h)
  while (oklch(out).c < 0.11 && L < (mode === 'dark' ? 0.65 : 0.74)) { L += 0.02; out = hex(L, Math.max(c, 0.13), h) }
  return out
}

/** Up to `n` series colours led by the accent(s). */
export function brandSeries(accents: string[], mode: 'light' | 'dark', n = 6): string[] {
  const lead = accents.map(a => asMark(a, mode))
  if (lead.length > 1 && apart(lead[0], lead[1]) < 1) lead.pop() // a second accent too like the first adds nothing
  const pool = REFERENCE[mode].filter(r => lead.every(m => normalDelta(r, m) >= 15))
  // The longest run where every neighbour stands apart, trying the reference order first.
  let best = lead
  const walk = (seq: string[], left: string[]) => {
    if (seq.length > best.length) best = seq
    if (seq.length >= n || best.length >= n) return
    for (const r of left) if (apart(seq[seq.length - 1], r) >= 1) walk([...seq, r], left.filter(x => x !== r))
  }
  walk(lead, pool)
  return best.length >= Math.min(4, n) ? best : REFERENCE[mode].slice(0, n)
}

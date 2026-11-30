// The logo library: original starter logos, one for each kind of business and mood, to try on as the product's own
// (Logos page). Every mark is drawn on a 64×64 grid and comes as SVG text, so it can be shown inline, downloaded, or
// turned into the PNG the brand keeps (stores/identity.ts). The names are made up: swap in your own.

export type Vibe = 'Trustworthy' | 'Modern' | 'Playful' | 'Warm' | 'Calm' | 'Bold' | 'Elegant' | 'Natural' | 'Technical' | 'Friendly'
export const VIBES: Vibe[] = ['Trustworthy', 'Modern', 'Playful', 'Warm', 'Calm', 'Bold', 'Elegant', 'Natural', 'Technical', 'Friendly']

export type Face = 'serif' | 'sans' | 'rounded' | 'mono' | 'condensed'
export const FONTS: Record<Face, string> = {
  serif: "'Iowan Old Style','Palatino Linotype',Palatino,Georgia,serif",
  sans: "Inter,ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif",
  rounded: "ui-rounded,'SF Pro Rounded','Nunito','Varela Round',system-ui,sans-serif",
  mono: "ui-monospace,'SF Mono',Menlo,Consolas,monospace",
  condensed: "'Avenir Next Condensed','Roboto Condensed','Arial Narrow',Inter,sans-serif",
}

export type BrandLogo = {
  id: string
  name: string
  industry: string
  vibes: [Vibe, Vibe]
  /** Where it fits best. */
  useCase: string
  tagline: string
  /** The wordmark's colour on a light ground, and the brand's palette (first is the main colour). */
  ink: string
  palette: string[]
  /** The wordmark: its typeface, weight, letter spacing (em) and whether it's set in capitals. */
  type: { face: Face; weight: number; tracking: number; caps?: boolean }
  /** The mark's SVG body on a 64×64 grid. `uid` keeps gradient ids apart when one mark shows many times. */
  mark: (uid: string) => string
}

// A lightning bolt in pixels (8×8 cells of 6, from 8,8).
const BOLT = ['....##..', '...##...', '..##....', '.######.', '....##..', '...##...', '..##....', '.##.....']
const bolt = (fill: string, hi: string) => BOLT.flatMap((row, y) => [...row].map((c, x) => c === '#'
  ? `<rect x="${8 + x * 6}" y="${8 + y * 6}" width="6" height="6" fill="${y === 3 ? hi : fill}"/>` : '')).join('')

export const LOGOS: BrandLogo[] = [
  {
    id: 'ledgerline', name: 'Ledgerline', industry: 'Finance', vibes: ['Trustworthy', 'Modern'], useCase: 'Banking apps, invoicing, accounting tools',
    tagline: 'Books that balance themselves', ink: '#1e3a8a', palette: ['#1e3a8a', '#93c5fd', '#eff6ff'],
    type: { face: 'sans', weight: 650, tracking: -0.02 },
    mark: () => `<rect width="64" height="64" rx="14" fill="#1e3a8a"/><rect x="14" y="36" width="8" height="14" rx="2" fill="#93c5fd"/><rect x="28" y="26" width="8" height="24" rx="2" fill="#bfdbfe"/><rect x="42" y="14" width="8" height="36" rx="2" fill="#fff"/>`,
  },
  {
    id: 'kindred', name: 'Kindred Health', industry: 'Healthcare', vibes: ['Calm', 'Trustworthy'], useCase: 'Clinics, telehealth, patient portals',
    tagline: 'Care that feels like family', ink: '#0f766e', palette: ['#0f766e', '#99f6e4', '#f0fdfa'],
    type: { face: 'sans', weight: 600, tracking: -0.01 },
    mark: () => `<circle cx="32" cy="32" r="30" fill="#0f766e"/><path d="M32 17v30M17 32h30" stroke="#fff" stroke-width="11" stroke-linecap="round"/><circle cx="32" cy="32" r="4" fill="#5eead4"/>`,
  },
  {
    id: 'nodeflow', name: 'Nodeflow', industry: 'SaaS', vibes: ['Modern', 'Technical'], useCase: 'Developer tools, workflow automation, APIs',
    tagline: 'Every system, connected', ink: '#4338ca', palette: ['#4f46e5', '#a5b4fc', '#eef2ff'],
    type: { face: 'sans', weight: 700, tracking: -0.035 },
    mark: () => `<rect width="64" height="64" rx="16" fill="#4f46e5"/><path d="M19 45 32 21l13 24H19" fill="none" stroke="#a5b4fc" stroke-width="4" stroke-linejoin="round"/><circle cx="19" cy="45" r="6.5" fill="#fff"/><circle cx="32" cy="21" r="6.5" fill="#fff"/><circle cx="45" cy="45" r="6.5" fill="#c7d2fe"/>`,
  },
  {
    id: 'lumen', name: 'Lumen AI', industry: 'Artificial intelligence', vibes: ['Modern', 'Bold'], useCase: 'AI assistants, copilots, research tools',
    tagline: 'Answers, illuminated', ink: '#6d28d9', palette: ['#7c3aed', '#db2777', '#faf5ff'],
    type: { face: 'sans', weight: 600, tracking: -0.02 },
    mark: uid => `<defs><linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c3aed"/><stop offset="1" stop-color="#db2777"/></linearGradient></defs><rect width="64" height="64" rx="18" fill="url(#${uid})"/><path d="M30 13c2 13 6 17 19 19-13 2-17 6-19 19-2-13-6-17-19-19 13-2 17-6 19-19Z" fill="#fff"/><path d="M47 10c.8 4.5 2.2 5.9 6.5 6.5-4.3.8-5.7 2.2-6.5 6.5-.8-4.3-2.2-5.7-6.5-6.5 4.3-.6 5.7-2 6.5-6.5Z" fill="#fbcfe8"/>`,
  },
  {
    id: 'ember', name: 'Ember & Oak', industry: 'Restaurant', vibes: ['Warm', 'Bold'], useCase: 'Restaurants, grills, food trucks, menus',
    tagline: 'Wood-fired since day one', ink: '#9a3412', palette: ['#9a3412', '#fb923c', '#fff7ed'],
    type: { face: 'serif', weight: 700, tracking: 0.01 },
    mark: () => `<circle cx="32" cy="32" r="30" fill="#9a3412"/><path d="M32 12c6 10 13 15 13 26a13 13 0 0 1-26 0c0-8 5-12 7-18 2 5 4 7 6 7 0-5 0-10 0-15Z" fill="#fb923c"/><path d="M32 30c4 5 6.5 7.5 6.5 11.5a6.5 6.5 0 0 1-13 0c0-4 3-7 6.5-11.5Z" fill="#fff7ed"/>`,
  },
  {
    id: 'ritual', name: 'Morning Ritual', industry: 'Café & coffee', vibes: ['Warm', 'Friendly'], useCase: 'Cafés, roasters, bakeries, subscriptions',
    tagline: 'Slow coffee for busy days', ink: '#78350f', palette: ['#78350f', '#fde68a', '#fffbeb'],
    type: { face: 'serif', weight: 600, tracking: -0.01 },
    mark: () => `<rect width="64" height="64" rx="20" fill="#fde68a"/><path d="M24 24c-3-4 3-6 0-10M32 24c-3-4 3-6 0-10M40 24c-3-4 3-6 0-10" fill="none" stroke="#78350f" stroke-width="3" stroke-linecap="round"/><path d="M15 29h30v7a15 15 0 0 1-30 0Z" fill="#78350f"/><path d="M45 32h2.5a5.5 5.5 0 0 1 0 11H43" fill="none" stroke="#78350f" stroke-width="3.5"/><path d="M13 54h34" stroke="#78350f" stroke-width="3.5" stroke-linecap="round"/>`,
  },
  {
    id: 'pulsepeak', name: 'Pulsepeak', industry: 'Fitness', vibes: ['Bold', 'Modern'], useCase: 'Gyms, training apps, wearables',
    tagline: 'Find your next summit', ink: '#b91c1c', palette: ['#dc2626', '#fecaca', '#fef2f2'],
    type: { face: 'condensed', weight: 800, tracking: 0.02, caps: true },
    mark: () => `<rect width="64" height="64" rx="12" fill="#dc2626"/><path d="M6 52 24 26l8 11 9-15 17 30Z" fill="#fca5a5" opacity=".45"/><path d="M8 38h11l4-8 6 16 6-23 5 15h16" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  {
    id: 'solace', name: 'Solace Energy', industry: 'Renewable energy', vibes: ['Friendly', 'Natural'], useCase: 'Solar installers, utilities, climate tech',
    tagline: 'Clean power, plainly priced', ink: '#0c4a6e', palette: ['#0c4a6e', '#fbbf24', '#f0f9ff'],
    type: { face: 'sans', weight: 600, tracking: 0 },
    mark: () => `<circle cx="32" cy="32" r="30" fill="#0c4a6e"/><path d="M17 38a15 15 0 0 1 30 0Z" fill="#fbbf24"/><path d="M32 13v6M17 20l4 4M47 20l-4 4M11 32h5M48 32h5" stroke="#fbbf24" stroke-width="3" stroke-linecap="round"/><path d="M12 44h40M19 50h26" stroke="#7dd3fc" stroke-width="3" stroke-linecap="round"/>`,
  },
  {
    id: 'fieldnote', name: 'Fieldnote', industry: 'Agriculture & organic', vibes: ['Natural', 'Calm'], useCase: 'Farms, grocers, organic goods, garden centres',
    tagline: 'Grown with care, close to home', ink: '#166534', palette: ['#15803d', '#bbf7d0', '#f0fdf4'],
    type: { face: 'serif', weight: 500, tracking: 0 },
    mark: () => `<rect width="64" height="64" rx="32" fill="#dcfce7"/><path d="M13 51c0-24 16-36 39-38 0 22-12 38-39 38Z" fill="#15803d"/><path d="M16 48 43 21M27 37h9M33 31v-8" fill="none" stroke="#dcfce7" stroke-width="2.6" stroke-linecap="round"/>`,
  },
  {
    id: 'arbor', name: 'Arbor & Vale', industry: 'Legal', vibes: ['Trustworthy', 'Elegant'], useCase: 'Law firms, advisory, compliance',
    tagline: 'Counsel you can stand on', ink: '#1f2937', palette: ['#1f2937', '#b45309', '#fafaf9'],
    type: { face: 'serif', weight: 600, tracking: 0.08, caps: true },
    mark: () => `<rect width="64" height="64" rx="6" fill="#1f2937"/><path d="M12 24 32 12l20 12Z" fill="#d6a656"/><rect x="16" y="27" width="6" height="19" fill="#fff"/><rect x="29" y="27" width="6" height="19" fill="#fff"/><rect x="42" y="27" width="6" height="19" fill="#fff"/><rect x="12" y="48" width="40" height="4" fill="#d6a656"/>`,
  },
  {
    id: 'keystone', name: 'Keystone Homes', industry: 'Real estate', vibes: ['Trustworthy', 'Friendly'], useCase: 'Agencies, property management, mortgages',
    tagline: 'The key to where you belong', ink: '#155e75', palette: ['#0e7490', '#a5f3fc', '#ecfeff'],
    type: { face: 'sans', weight: 700, tracking: -0.015 },
    mark: () => `<rect width="64" height="64" rx="14" fill="#0e7490"/><path d="M10 32 32 13l22 19" fill="none" stroke="#a5f3fc" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><rect x="18" y="30" width="28" height="22" rx="3" fill="#fff"/><circle cx="32" cy="38" r="4" fill="#0e7490"/><path d="M30 40h4l1.2 7h-6.4Z" fill="#0e7490"/>`,
  },
  {
    id: 'brightpath', name: 'Brightpath', industry: 'Education', vibes: ['Friendly', 'Playful'], useCase: 'Schools, tutoring, online courses',
    tagline: 'Learning that lights the way', ink: '#1d4ed8', palette: ['#2563eb', '#fde047', '#eff6ff'],
    type: { face: 'rounded', weight: 700, tracking: -0.01 },
    mark: () => `<rect width="64" height="64" rx="16" fill="#2563eb"/><path d="m32 7 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8Z" fill="#fde047"/><path d="M9 27c8-2 16 0 23 4v24c-7-4-15-6-23-4Z" fill="#fff"/><path d="M55 27c-8-2-16 0-23 4v24c7-4 15-6 23-4Z" fill="#bfdbfe"/>`,
  },
  {
    id: 'bubblebop', name: 'Bubblebop', industry: 'Kids & toys', vibes: ['Playful', 'Friendly'], useCase: 'Toy shops, kids’ apps, parties, play cafés',
    tagline: 'Big fun for small people', ink: '#db2777', palette: ['#f472b6', '#60a5fa', '#facc15'],
    type: { face: 'rounded', weight: 800, tracking: -0.02 },
    mark: () => `<rect width="64" height="64" rx="22" fill="#fdf2f8"/><g style="mix-blend-mode:multiply"><circle cx="24" cy="27" r="13" fill="#f472b6"/><circle cx="40" cy="27" r="13" fill="#60a5fa"/><circle cx="32" cy="41" r="13" fill="#facc15"/></g><circle cx="20" cy="22" r="3" fill="#fff" opacity=".8"/>`,
  },
  {
    id: 'lune', name: 'Maison Lune', industry: 'Fashion & beauty', vibes: ['Elegant', 'Calm'], useCase: 'Boutiques, skincare, jewellery, salons',
    tagline: 'Quiet luxury, after dark', ink: '#18181b', palette: ['#18181b', '#c9a227', '#faf7f0'],
    type: { face: 'serif', weight: 400, tracking: 0.22, caps: true },
    mark: () => `<circle cx="32" cy="32" r="30" fill="#18181b"/><circle cx="32" cy="32" r="25.5" fill="none" stroke="#c9a227" stroke-width="1"/><path d="M42 15a17 17 0 1 0 0 34 20 20 0 0 1 0-34Z" fill="#c9a227"/>`,
  },
  {
    id: 'wayfarer', name: 'Wayfarer', industry: 'Travel', vibes: ['Bold', 'Friendly'], useCase: 'Tour operators, booking sites, hostels, outdoor gear',
    tagline: 'Wherever the road bends', ink: '#075985', palette: ['#0369a1', '#fb923c', '#f0f9ff'],
    type: { face: 'condensed', weight: 700, tracking: 0.12, caps: true },
    mark: () => `<circle cx="32" cy="32" r="30" fill="#0369a1"/><circle cx="32" cy="32" r="22" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/><path d="m32 9 5 23H27Z" fill="#fb923c"/><path d="m32 55-5-23h10Z" fill="#fff"/><path d="m9 32 23-4v8ZM55 32l-23 4v-8Z" fill="#bae6fd"/><circle cx="32" cy="32" r="3" fill="#0369a1"/>`,
  },
  {
    id: 'pixelriot', name: 'Pixel Riot', industry: 'Gaming', vibes: ['Bold', 'Playful'], useCase: 'Game studios, esports teams, streaming',
    tagline: 'Press start on chaos', ink: '#7e22ce', palette: ['#9333ea', '#22d3ee', '#0b0b12'],
    type: { face: 'mono', weight: 800, tracking: -0.02, caps: true },
    mark: () => `<rect width="64" height="64" rx="10" fill="#0b0b12"/>${bolt('#a855f7', '#22d3ee')}`,
  },
  {
    id: 'bastion', name: 'Bastion', industry: 'Cybersecurity', vibes: ['Technical', 'Trustworthy'], useCase: 'Security software, identity, IT services',
    tagline: 'Locked down, never locked out', ink: '#111827', palette: ['#111827', '#22c55e', '#f9fafb'],
    type: { face: 'mono', weight: 700, tracking: 0.06, caps: true },
    mark: () => `<rect width="64" height="64" rx="14" fill="#ecfdf5"/><path d="M32 7 53 15v15c0 14-9 23-21 27C20 53 11 44 11 30V15Z" fill="#111827"/><path d="m22.5 32 6.5 6.5 13-13.5" fill="none" stroke="#22c55e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  {
    id: 'swiftcrate', name: 'Swiftcrate', industry: 'Logistics', vibes: ['Bold', 'Trustworthy'], useCase: 'Couriers, warehousing, e-commerce fulfilment',
    tagline: 'Packed today, there tomorrow', ink: '#c2410c', palette: ['#ea580c', '#1c1917', '#fff7ed'],
    type: { face: 'sans', weight: 800, tracking: -0.03 },
    mark: () => `<rect width="64" height="64" rx="14" fill="#1c1917"/><path d="m36 14 17 8.5L36 31l-17-8.5Z" fill="#fdba74"/><path d="M19 22.5 36 31v19l-17-8.5Z" fill="#ea580c"/><path d="M36 31l17-8.5v19L36 50Z" fill="#c2410c"/><path d="M6 29h8M4 37h10M8 45h6" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
  },
  {
    id: 'wavelength', name: 'Wavelength Studio', industry: 'Music & media', vibes: ['Bold', 'Modern'], useCase: 'Recording studios, podcasts, record labels',
    tagline: 'Sound, shaped by hand', ink: '#be123c', palette: ['#e11d48', '#fecdd3', '#fff1f2'],
    type: { face: 'sans', weight: 500, tracking: 0.04 },
    mark: () => `<circle cx="32" cy="32" r="30" fill="#e11d48"/>${[10, 18, 30, 22, 34, 16, 24, 12].map((h, i) => `<rect x="${12.5 + i * 5.3}" y="${32 - h / 2}" width="3.2" height="${h}" rx="1.6" fill="#fff"/>`).join('')}`,
  },
  {
    id: 'goodpaw', name: 'Good Paw', industry: 'Pet care', vibes: ['Friendly', 'Warm'], useCase: 'Vets, groomers, pet shops, dog walkers',
    tagline: 'Happy pets, happy people', ink: '#92400e', palette: ['#b45309', '#fcd34d', '#fffbeb'],
    type: { face: 'rounded', weight: 700, tracking: 0 },
    mark: () => `<rect width="64" height="64" rx="20" fill="#fcd34d"/><ellipse cx="32" cy="41" rx="11.5" ry="9.5" fill="#b45309"/><ellipse cx="17.5" cy="29" rx="4.8" ry="6" transform="rotate(-20 17.5 29)" fill="#b45309"/><ellipse cx="26.5" cy="19.5" rx="4.8" ry="6.2" transform="rotate(-6 26.5 19.5)" fill="#b45309"/><ellipse cx="37.5" cy="19.5" rx="4.8" ry="6.2" transform="rotate(6 37.5 19.5)" fill="#b45309"/><ellipse cx="46.5" cy="29" rx="4.8" ry="6" transform="rotate(20 46.5 29)" fill="#b45309"/>`,
  },
  {
    id: 'ironframe', name: 'Ironframe', industry: 'Construction', vibes: ['Bold', 'Trustworthy'], useCase: 'Builders, contractors, architecture, trades',
    tagline: 'Built square, built to last', ink: '#1c1917', palette: ['#facc15', '#1c1917', '#fefce8'],
    type: { face: 'condensed', weight: 800, tracking: 0.06, caps: true },
    mark: () => `<rect width="64" height="64" rx="8" fill="#facc15"/><path d="M10 49 32 14l22 35Z" fill="none" stroke="#1c1917" stroke-width="5" stroke-linejoin="round"/><path d="M21 49 32 31.5 43 49M32 31.5V49" fill="none" stroke="#1c1917" stroke-width="3.5" stroke-linejoin="round"/>`,
  },
  {
    id: 'stillwater', name: 'Stillwater', industry: 'Wellness', vibes: ['Calm', 'Natural'], useCase: 'Meditation apps, spas, yoga studios, therapy',
    tagline: 'Breathe in. Begin again.', ink: '#5b21b6', palette: ['#7c3aed', '#c4b5fd', '#f5f3ff'],
    type: { face: 'serif', weight: 400, tracking: 0.02 },
    mark: () => `<circle cx="32" cy="32" r="30" fill="#ede9fe"/><circle cx="32" cy="23" r="8" fill="#a78bfa"/><path d="M12 38c5-5 10-5 15 0s10 5 15 0 7-4 10-1" fill="none" stroke="#7c3aed" stroke-width="3.5" stroke-linecap="round"/><path d="M16 46c4-4 8-4 12 0s8 4 12 0 6-3 8-1" fill="none" stroke="#7c3aed" stroke-opacity=".45" stroke-width="3.5" stroke-linecap="round"/>`,
  },
]

export const INDUSTRIES = [...new Set(LOGOS.map(l => l.industry))].sort()

let n = 0
/** The mark as a whole SVG document, at `size` pixels (its grid is 64). */
export const markSvg = (l: BrandLogo, size = 64) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}">${l.mark(`${l.id}-${++n}`)}</svg>`

const esc = (s: string) => s.replace(/[<>&'"]/g, c => `&#${c.charCodeAt(0)};`)
/** The mark beside the name, as one SVG. The name's width is measured in the browser so the lockup hugs it. */
export function lockupSvg(l: BrandLogo, name = l.name, dark = false) {
  const text = l.type.caps ? name.toUpperCase() : name
  const size = 30, gap = 14, h = 64
  const ctx = document.createElement('canvas').getContext('2d')!
  ctx.font = `${l.type.weight} ${size}px ${FONTS[l.type.face]}`
  const w = Math.ceil(ctx.measureText(text).width + text.length * l.type.tracking * size)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${h + gap + w + 4} ${h}" width="${h + gap + w + 4}" height="${h}">${l.mark(`${l.id}-${++n}`)}`
    + `<text x="${h + gap}" y="${h / 2}" dominant-baseline="central" font-family="${esc(FONTS[l.type.face])}" font-size="${size}" font-weight="${l.type.weight}" letter-spacing="${l.type.tracking}em" fill="${dark ? '#fff' : l.ink}">${esc(text)}</text></svg>`
}

/** The mark as a square PNG data URL, as the brand keeps a logo. */
export async function markPng(l: BrandLogo, size = 256): Promise<string> {
  const img = new Image()
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markSvg(l, size))}`
  await img.decode()
  const c = document.createElement('canvas'); c.width = c.height = size
  c.getContext('2d')!.drawImage(img, 0, 0, size, size)
  return c.toDataURL('image/png')
}

/** Hands the viewer a file to save. */
export function download(name: string, svg: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

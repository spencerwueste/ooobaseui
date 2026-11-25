// The picture beside the sign-in form, from the provider portal's Login page (itself Pixposa's): an ink wash soaking
// up a sheet of paper, with pages caught mid-fall, printed through one dither. Drawn from noise: no image to ship.
import { For } from 'solid-js'

const PIGMENT = '#2f3572' // --primary
const SHADOW = 'rgb(25 28 61 / 0.22)'

/** The picture beside the form: an ink wash soaking up a sheet of paper, drawn from noise so there is no image to ship. */
function InkWash() {
  const layers = [
    { d: 'M-80 520 C140 430 250 720 400 760 C560 800 660 430 880 300 L880 1100 L-80 1100Z', o: 0.16, seed: 3 },
    { d: 'M-80 680 C160 620 280 840 420 860 C580 880 690 620 880 540 L880 1100 L-80 1100Z', o: 0.3, seed: 11 },
    { d: 'M-80 830 C200 780 300 950 450 960 C600 970 710 790 880 720 L880 1100 L-80 1100Z', o: 0.55, seed: 23 },
    { d: 'M-80 930 C200 900 320 1010 460 1010 C620 1010 720 900 880 860 L880 1100 L-80 1100Z', o: 0.8, seed: 37 },
  ]
  return (
    <svg aria-hidden="true" viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice" class="absolute inset-0 size-full text-primary">
      <defs>
        <For each={layers}>{l => (
          <filter id={`wash-${l.seed}`} x="-20%" y="-40%" width="140%" height="180%" color-interpolation-filters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.009" numOctaves={5} seed={l.seed} result="coarse" />
            <feDisplacementMap in="SourceGraphic" in2="coarse" scale={190} xChannelSelector="R" yChannelSelector="G" result="edge" />
            <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves={2} seed={l.seed + 1} result="grain" />
            <feDisplacementMap in="edge" in2="grain" scale={16} xChannelSelector="G" yChannelSelector="R" result="stippled" />
            <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves={4} seed={l.seed + 2} />
            <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.6 0 0 0 -0.75" result="pool" />
            <feComposite in="stippled" in2="pool" operator="in" />
          </filter>
        )}</For>
        <linearGradient id="wash-deep" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.72" stop-color="currentColor" stop-opacity={0} />
          <stop offset="1" stop-color="currentColor" stop-opacity={0.5} />
        </linearGradient>
      </defs>
      <For each={layers}>{l => <path d={l.d} fill="currentColor" opacity={l.o} filter={`url(#wash-${l.seed})`} />}</For>
      <rect width={800} height={1000} fill="url(#wash-deep)" />
    </svg>
  )
}

/** Pages caught mid-fall, held still: each a letter-size sheet with a letterhead and ragged lines of type, bowed a
 *  little, tipped in 3D and shaded on the side turned from the light. Far ones small, soft and pale; near ones large and crisp. */
type Curl = 'bow' | 'wave' | 'roll'
const PAGES: { x: number; y: number; w: number; rx: number; ry: number; rz: number; bend: number; kind: Curl; blur: number; o: number }[] = [
  { x: 30, y: 7, w: 46, rx: 38, ry: -22, rz: -14, bend: 14, kind: 'wave', blur: 1.4, o: 0.75 },
  { x: 74, y: 13, w: 64, rx: -30, ry: 34, rz: 22, bend: -12, kind: 'roll', blur: 0.8, o: 0.9 },
  { x: 12, y: 30, w: 96, rx: 42, ry: 18, rz: -24, bend: 16, kind: 'bow', blur: 0, o: 1 },
  { x: 52, y: 34, w: 54, rx: -48, ry: -26, rz: 38, bend: -15, kind: 'roll', blur: 1.2, o: 0.8 },
  { x: 70, y: 50, w: 124, rx: 30, ry: -36, rz: 16, bend: 13, kind: 'bow', blur: 0, o: 1 },
  { x: 33, y: 60, w: 72, rx: -36, ry: 30, rz: -42, bend: -14, kind: 'wave', blur: 0.5, o: 0.95 },
  { x: 8, y: 76, w: 58, rx: 52, ry: -14, rz: 28, bend: 15, kind: 'bow', blur: 1, o: 0.85 },
  { x: 55, y: 82, w: 88, rx: -24, ry: -32, rz: -18, bend: -11, kind: 'roll', blur: 0, o: 1 },
]
// One paragraph's lines as [indent, width] out of a 61-wide measure; a short last line ends each paragraph.
const LINES = [[0, 61], [0, 58], [0, 60], [0, 34], [0, 59], [0, 61], [0, 56], [0, 60], [0, 22], [0, 60], [0, 57], [0, 41]]
/** Where a point of the flat sheet (85 × 110) ends up once the paper is bent, so type bends with the paper. */
function bent(kind: Curl, bend: number, x: number, y: number): [number, number] {
  const t = x / 85, u = y / 110
  if (kind === 'bow') return [x, y + 4 * bend * t * (1 - t)]
  if (kind === 'wave') return [x, y + 0.6 * bend * Math.sin(2 * Math.PI * t)]
  return [x + 4 * bend * u * (1 - u), y + 0.25 * bend * (2 * t - 1) * Math.sin(Math.PI * u)]
}
// How the light falls across each bend: the shading's direction, then how deep the shadow is from side to side.
const SHADE: Record<Curl, { dir: [number, number, number, number]; tones: number[] }> = {
  bow: { dir: [0, 0, 1, 0], tones: [0.82, 0.16, 0.62] },
  wave: { dir: [0, 0, 1, 0], tones: [0.34, 0.14, 0.68, 0.82, 0.38] },
  roll: { dir: [0, 0, 0, 1], tones: [0.78, 0.16, 0.58] },
}
function PaperSheet(props: { id: number; bend: number; kind: Curl }) {
  const { id, bend, kind } = props
  const at = (x: number, y: number) => bent(kind, bend, x, y).map(n => n.toFixed(2)).join(' ')
  const stroke = (x1: number, y1: number, x2: number, y2: number) => {
    const n = Math.max(2, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 4))
    return Array.from({ length: n + 1 }, (_, i) => `${i ? 'L' : 'M'}${at(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n)}`).join('')
  }
  const outline = [stroke(0, 2, 85, 2), stroke(85, 2, 85, 108), stroke(85, 108, 0, 108), stroke(0, 108, 0, 2)].join('').replace(/(?!^)M/g, 'L') + 'Z'
  const { dir, tones } = SHADE[kind]
  const shade = bend < 0 ? [...tones].reverse() : tones
  const [sx, sy] = bent(kind, bend, 12, 92)
  let y = 30
  const lines = LINES.map(([dx, w], i) => {
    if (i === 4 || i === 9) y += 3.2
    y += 3.6
    return stroke(12 + dx, y, 12 + dx + w, y)
  })
  return (
    <svg viewBox="0 0 85 110" class="block w-full overflow-visible">
      <defs>
        <linearGradient id={`sheet-${id}`} x1={dir[0]} y1={dir[1]} x2={dir[2]} y2={dir[3]}>
          <For each={shade}>{(a, i) => <stop offset={i() / (shade.length - 1)} stop-color="#000" stop-opacity={a} />}</For>
        </linearGradient>
        <filter id={`grain-${id}`} x="-10%" y="-20%" width="120%" height="140%" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency={0.8} numOctaves={1} seed={id + 5} />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3 0 0 0 -1" result="noise" />
          <feComposite in="SourceGraphic" in2="noise" operator="arithmetic" k2={1} k3={1} k4={-1} />
          <feComponentTransfer result="dots"><feFuncA type="linear" slope={60} /></feComponentTransfer>
          <feFlood flood-color="#c4bca8" flood-opacity={0.6} />
          <feComposite in2="dots" operator="in" />
        </filter>
      </defs>
      <path d={outline} fill="#f0ede4" stroke="#21211c" stroke-opacity={0.12} stroke-width={0.35} stroke-linejoin="round" />
      <path d={outline} fill={`url(#sheet-${id})`} filter={`url(#grain-${id})`} />
      <path d={`${stroke(12, 12, 17, 12)}L${at(17, 17)}L${at(12, 17)}Z`} fill={PIGMENT} opacity={0.85} />
      <path d={stroke(19.5, 14.5, 36.5, 14.5)} fill="none" stroke="#21211c" stroke-opacity={0.6} stroke-width={1.8} stroke-linecap="round" />
      <path d={stroke(12, 22.5, 38, 22.5)} fill="none" stroke="#21211c" stroke-opacity={0.3} stroke-width={1.1} stroke-linecap="round" />
      <For each={lines}>{d => <path d={d} fill="none" stroke="#21211c" stroke-opacity={0.26} stroke-width={1.1} stroke-linecap="round" />}</For>
      <path d="M0 0q3-5 6-1t5-2 4 2 6-1" transform={`translate(${sx} ${sy})`} fill="none" stroke={PIGMENT} stroke-opacity={0.7} stroke-width={0.7} stroke-linecap="round" />
    </svg>
  )
}
function FallingPages() {
  return (
    <div aria-hidden="true" class="pointer-events-none absolute inset-0">
      <For each={PAGES}>{(p, i) => (
        <div class="absolute" style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${p.w}px`, opacity: p.o,
          transform: `perspective(700px) rotateZ(${p.rz}deg) rotateX(${p.rx}deg) rotateY(${p.ry}deg)`,
          filter: `${p.blur ? `blur(${p.blur}px) ` : ''}drop-shadow(${p.w / 14}px ${p.w / 7}px ${p.w / 6}px ${SHADOW})` }}>
          <PaperSheet id={i()} bend={p.bend} kind={p.kind} />
        </div>
      )}</For>
    </div>
  )
}

/** Ink wash and falling pages, printed through one dither (a few flat tones with grain between them). Fills its positioned parent. */
export function LoginPicture() {
  return (
    <>
      <svg aria-hidden="true" class="absolute size-0">
        <filter id="picture-dither" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency={0.85} numOctaves={1} seed={4} />
          <feColorMatrix values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 1" result="noise" />
          <feComposite in="SourceGraphic" in2="noise" operator="arithmetic" k2={1} k3={0.36} k4={-0.18} />
          <feComponentTransfer>
            <feFuncR type="discrete" tableValues="0.06 0.19 0.32 0.45 0.58 0.71 0.84 0.95" />
            <feFuncG type="discrete" tableValues="0.06 0.19 0.32 0.45 0.58 0.71 0.84 0.95" />
            <feFuncB type="discrete" tableValues="0.06 0.19 0.32 0.45 0.58 0.71 0.84 0.95" />
          </feComponentTransfer>
        </filter>
      </svg>
      <div class="absolute inset-0 bg-background" style={{ filter: 'url(#picture-dither)' }}>
        <InkWash />
        <FallingPages />
      </div>
    </>
  )
}


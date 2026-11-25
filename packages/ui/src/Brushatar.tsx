// Ported from Pixposa (lettero/web/src/components/ui/brushatar.tsx), by way of the provider portal, so an organization
// or workspace is drawn the same way in every app. Keep the drawing code in step with that file: same seed, same tile.
import { For, Show, createMemo, createUniqueId } from 'solid-js'
import { cx } from './cx'

/**
 * A generated picture for an organization or a workspace, the way the blobatar is one for a person: the same string
 * always draws the same picture. Tapered brush strokes on a dark tile, in one of twelve palettes.
 *
 * A workspace takes its organization's palette (`palette`, normally the organization's id) and its own strokes
 * (`seed`, its own id), so every workspace of one organization is visibly of it and still different from its siblings.
 *
 * Decorative by default (`aria-hidden`), because a name is always written next to it. Pass `title` when it stands alone.
 */

type Pt = [number, number];

interface Palette {
  tile: string;
  inks: [string, string, string];
}

/** Each a dark ground with a bright, a pale and a middle ink — enough
 *  contrast to hold a stroke at 24px, and no two hues alike. */
const PALETTES: Palette[] = [
  { tile: "#3d4c14", inks: ["#bbd545", "#f2f0e8", "#8fa63a"] }, // olive (Beam's own)
  { tile: "#1f3d2b", inks: ["#7fd18b", "#e8f3e0", "#3f8a5c"] }, // forest
  { tile: "#134e4a", inks: ["#5eead4", "#ccfbf1", "#2a9d8f"] }, // teal
  { tile: "#1e2a4a", inks: ["#7aa2ff", "#e3ebff", "#4a6cc7"] }, // navy
  { tile: "#3b1f3f", inks: ["#e08ad9", "#f7e3f5", "#a3549b"] }, // plum
  { tile: "#5a2318", inks: ["#f29a6b", "#fde7d9", "#c4583a"] }, // terracotta
  { tile: "#4a3410", inks: ["#f3c14b", "#fbf0d4", "#b98516"] }, // amber
  { tile: "#2a2d33", inks: ["#c8ccd4", "#f4f5f7", "#7c828e"] }, // slate
  { tile: "#4a1d27", inks: ["#f48aa0", "#fde2e8", "#c24f69"] }, // rose
  { tile: "#262046", inks: ["#a99bff", "#ece8ff", "#6c5cc4"] }, // indigo
  { tile: "#0f3a4f", inks: ["#56c2f0", "#def4fd", "#2a86b0"] }, // ocean
  { tile: "#3f2a1d", inks: ["#e7b48a", "#f8ebdf", "#a87452"] }, // walnut
];

/** cyrb53: a fast string hash with good spread, so neighbouring ids
 *  ("team_1", "team_2") land far apart. */
function hash(text: string, salt = 0) {
  let h1 = 0xdeadbeef ^ salt;
  let h2 = 0x41c6ce57 ^ salt;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  // 21 bits of the high word: the sum must stay under 2^53, or the low bits
  // round away and `% n` lands on only a few of the n buckets.
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

/** mulberry32, seeded from the hash. */
function rng(seed: number) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f1 = (n: number) => n.toFixed(1);

function cubic(a: Pt, c1: Pt, c2: Pt, b: Pt, n = 24): Pt[] {
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    const u = 1 - t;
    const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    return [
      k[0] * a[0] + k[1] * c1[0] + k[2] * c2[0] + k[3] * b[0],
      k[0] * a[1] + k[1] * c1[1] + k[2] * c2[1] + k[3] * b[1],
    ];
  });
}

/** A spine as a filled shape, thick where it enters and pointed at the tip. */
/** Thick where it enters, pointed at the tip. */
const rising = (t: number) => Math.max(0, 1 - t) ** 0.7;
/** Pointed at both ends and full in the middle: a leaf. */
const leaf = (t: number) => Math.max(0, Math.sin(Math.PI * (0.12 + 0.88 * t))) ** 0.65;

function outline(pts: Pt[], width: number, profile: (t: number) => number = rising) {
  const left: Pt[] = [];
  const right: Pt[] = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = pts[Math.max(0, i - 1)];
    const [bx, by] = pts[Math.min(n - 1, i + 1)];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const [nx, ny] = [-(by - ay) / len, (bx - ax) / len];
    const w = (width / 2) * profile(i / (n - 1));
    left.push([pts[i][0] + nx * w, pts[i][1] + ny * w]);
    right.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
  }
  const line = (ps: Pt[]) => ps.map(([x, y], i) => `${i ? "L" : "M"}${f1(x)} ${f1(y)}`).join("");
  return `${line(left)}${line(right.reverse()).replace(/^M/, "L")}Z`;
}

interface Shape {
  d: string;
  /** Which of the palette's three inks. */
  ink: 0 | 1 | 2;
}

type Draw = (r: () => number) => Shape[];

/** Rise: four or five broad strokes from the bottom edge, leaning together. */
const rise: Draw = (r) => {
  const n = 4 + Math.floor(r() * 2);
  const lean = (r() - 0.5) * 50;
  return Array.from({ length: n }, (_, i) => {
    const x0 = 6 + ((i + 0.5) * 88) / n + (r() - 0.5) * 8;
    const tipY = 22 + r() * 34;
    const tipX = x0 + lean * (0.6 + r() * 0.8);
    return {
      d: outline(
        cubic([x0, 112], [x0 + (r() - 0.5) * 10, 84], [tipX - lean * 0.4, tipY + 24], [tipX, tipY]),
        20 + r() * 12,
      ),
      ink: (r() < 0.5 ? 0 : r() < 0.6 ? 1 : 2) as Shape["ink"],
    };
  });
};

/** Fan: three leaves from one root below the tile, opening outward. */
const fan: Draw = (r) => {
  const rootX = 30 + r() * 40;
  const spread = 26 + r() * 14;
  const inks: Shape["ink"][] = [2, 0, 1];
  return [-1, 0, 1].map((k, i) => {
    const tip: Pt = [50 + k * spread + (r() - 0.5) * 8, 20 + Math.abs(k) * 18 + r() * 8];
    return {
      d: outline(
        cubic([rootX, 116], [rootX + k * 6, 80], [tip[0] - k * 10, tip[1] + 18], tip),
        k === 0 ? 30 : 24,
        leaf,
      ),
      ink: inks[i],
    };
  });
};

const DRAWS = [rise, fan];


/** The shapes for one seed, on a 100 × 100 board, rising from the bottom. The
 *  family (rise or fan) is picked by the seed too. */
function draw(seed: string) {
  const r = rng(hash(seed, 7));
  return DRAWS[Math.floor(r() * DRAWS.length)](r);
}

export function Brushatar(props: {
  /** What the picture is for: an id, a slug, a name. Same string, same picture. */
  seed: string
  /** What picks the colours. Defaults to `seed`; a workspace passes its organization's id. */
  palette?: string
  kind?: 'organization' | 'workspace'
  title?: string
  class?: string
}) {
  const clip = `brushatar-${createUniqueId().replace(/[^\w-]/g, '')}`
  const colours = () => PALETTES[hash(props.palette ?? props.seed, 3) % PALETTES.length]
  const strokes = createMemo(() => draw(props.seed))
  return (
    <svg viewBox="0 0 100 100" class={cx('size-6 shrink-0', props.class)} role={props.title ? 'img' : undefined} aria-hidden={props.title ? undefined : true}>
      <Show when={props.title}><title>{props.title}</title></Show>
      <clipPath id={clip}>
        <rect width="100" height="100" rx={props.kind === 'workspace' ? 24 : 29} />
      </clipPath>
      <g clip-path={`url(#${clip})`}>
        <rect width="100" height="100" fill={colours().tile} />
        <For each={strokes()}>{s => <path d={s.d} fill={colours().inks[s.ink]} />}</For>
      </g>
    </svg>
  )
}

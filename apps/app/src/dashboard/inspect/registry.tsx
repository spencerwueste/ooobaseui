// What the inspector knows about a component, looked up by the name a page tags itself with (data-component="…").
// The Requests and Overview galleries already list every component their pages are built from, with a sentence about
// it, where to import it from, a live demo and its source, so the inspector reads those rather than keeping its own
// copy. This file is loaded the first time something is picked, not with the dashboard.
import { Dynamic } from 'solid-js/web'
import { squash, slugOf, sourceFor } from '../../gallery'
import { DEMOS as REQUEST_DEMOS } from '../requests/demos'
import { DEMOS as OVERVIEW_DEMOS } from '../overview/demos'
import { requests } from '../stores/requests'
import requestsSource from '../requests/demos.tsx?raw'
import overviewSource from '../overview/demos.tsx?raw'
import kitSource from '../../docs/demos.tsx?raw'

export type Found = {
  name: string
  group: string
  about: string
  from?: string
  also?: string[]
  wide?: boolean
  code?: string
  /** The component's own page in a gallery. */
  href: string
  gallery: string
  render: () => import('solid-js').JSX.Element
}

type Demo = { name: string; group: string; about: string; from?: string; also?: string[]; wide?: boolean; render: (p: any) => import('solid-js').JSX.Element }

const SOURCES = [
  { demos: OVERVIEW_DEMOS as Demo[], raw: overviewSource, base: '/app/overview/components', gallery: 'Overview gallery', wants: (p: string) => p === '/' },
  { demos: REQUEST_DEMOS as Demo[], raw: requestsSource, base: '/app/requests/components', gallery: 'Requests gallery', wants: (p: string) => p.startsWith('/requests') },
]

/** `path` is the app-relative page the pick was made on, so a component both galleries list opens in that page's own. */
export function lookup(name: string, path: string): Found | undefined {
  const order = [...SOURCES].sort((a, b) => Number(b.wants(path)) - Number(a.wants(path)))
  for (const s of order) {
    const d = s.demos.find(x => squash(x.name) === squash(name))
    if (!d) continue
    const kit = d.group === 'From the shared kit'
    return {
      name: d.name, group: d.group, about: d.about, from: d.from, also: d.also, wide: d.wide, gallery: s.gallery,
      href: `${s.base}/${slugOf(d.name)}`,
      code: sourceFor(kit ? kitSource : s.raw, d.name)?.replace(/<\/?Bleed>/g, '').replace(/p\.req\b/g, 'request'),
      render: () => <Dynamic component={d.render} req={requests[0]} />,
    }
  }
}

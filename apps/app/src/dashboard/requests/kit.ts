// Which shared-kit components the Requests pages use, and on which page. Plain data: ./demos.tsx turns it into gallery
// entries, and the build reads it to list the galleries' pages (src/pages/app/[...path].astro).
export type Where = 'list' | 'detail'

export const KIT_ON: Record<string, { on: Where[]; see?: { label: string; href: string } }> = {
  Button: { on: ['list', 'detail'] },
  Badge: { on: ['list', 'detail'] },
  Eyebrow: { on: ['detail'] },
  Section: { on: ['detail'] },
  Empty: { on: [], see: { label: 'a missing request', href: '/requests/REQ-0000' } },
  Count: { on: ['list'] },
  SearchButton: { on: ['list'] },
  Segmented: { on: ['list'] },
  Table: { on: ['list'] },
  EmptyRow: { on: ['list'] },
  Pagination: { on: ['list'] },
  Modal: { on: ['list'] },
  Field: { on: ['list'] },
  Input: { on: ['list'] },
  Select: { on: ['list'] },
  Textarea: { on: ['list'] },
}

// Names, addresses and source lookups for the galleries. No JSX and no components, so build-time code (the route
// lists in src/pages) can import it without pulling in the kit.

/** Spaces, case and punctuation don't matter: "status badge", "status-badge" and StatusBadge are one name. */
export const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
/** RequestHeader → "Request Header". */
export const titleOf = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, '$1 $2')
/** RequestHeader → "request-header", the last part of the component's address. */
export const slugOf = (name: string) => titleOf(name).toLowerCase().replace(/\s+/g, '-')
export const bySlug = <T extends { name: string }>(items: T[], slug: string | undefined) => (slug ? items.find(i => squash(i.name) === squash(slug)) : undefined)
export const matches = (item: { name: string; also?: string[] }, q: string) => {
  const k = squash(q)
  return !k || [item.name, ...(item.also ?? [])].some(n => squash(n).includes(k))
}

/** The demo's own source, cut out of its registry file (imported with ?raw): the demo function a registry line
 *  names (`render: ButtonDemo`), or the inline expression (`render: p => <RequestHeader req={p.req} />`). */
export function sourceFor(raw: string, name: string): string | undefined {
  const line = raw.split('\n').find(l => l.includes(`{ name: '${name}'`))
  if (!line) return
  const fn = line.match(/render: (\w+)\s*[,}]/)?.[1]
  if (fn) {
    const at = raw.indexOf(`function ${fn}(`), end = raw.indexOf('\n}\n', at)
    return at < 0 || end < 0 ? undefined : raw.slice(at, end + 2)
  }
  return line.match(/render: (.+?) \},?\s*$/)?.[1].replace(/^(\(\)|\w+) => /, '')
}

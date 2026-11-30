// Logos: a library of original starter logos for different industries and moods (brand/logos.ts). Filter them, see
// each with your own product's name, try one on across the app, keep it as the organization's logo, or download it.
import { createMemo, createSignal, For, onCleanup, Show } from 'solid-js'
import { Button, Empty, FIELD, Segmented, cx } from '@base/ui'
import Download from 'lucide-solid/icons/download'
import Check from 'lucide-solid/icons/check'
import Search from 'lucide-solid/icons/search'
import { Page } from '../components/Page'
import { canManage } from '../auth'
import { brand, saveBrand, EMPTY_BRIEF } from '../stores/brand'
import { identity, tryIdentity, type Identity } from '../stores/identity'
import { FONTS, INDUSTRIES, LOGOS, VIBES, download, lockupSvg, markPng, markSvg, type BrandLogo, type Vibe } from '../brand/logos'

type Ground = 'light' | 'dark'

function Wordmark(props: { logo: BrandLogo; name: string; dark?: boolean; class?: string }) {
  const t = () => props.logo.type
  return (
    <span class={cx('truncate leading-none', props.class)} style={{
      'font-family': FONTS[t().face], 'font-weight': t().weight, 'letter-spacing': `${t().tracking}em`,
      'text-transform': t().caps ? 'uppercase' : 'none', color: props.dark ? '#fff' : props.logo.ink,
    }}>{props.name}</span>
  )
}

export default function Logos() {
  const [query, setQuery] = createSignal('')
  const [industry, setIndustry] = createSignal('')
  const [vibes, setVibes] = createSignal<Vibe[]>([])
  const [name, setName] = createSignal('')
  const [ground, setGround] = createSignal<Ground>('light')
  const [tried, setTried] = createSignal<string | null>(null)
  const [note, setNote] = createSignal<{ id: string; text: string; bad?: boolean } | null>(null)
  onCleanup(() => tryIdentity(null))

  const shown = createMemo(() => {
    const q = query().trim().toLowerCase(), ind = industry(), vs = vibes()
    return LOGOS.filter(l => (!ind || l.industry === ind) && vs.every(v => l.vibes.includes(v))
      && (!q || [l.name, l.industry, l.useCase, l.tagline, ...l.vibes].some(s => s.toLowerCase().includes(q))))
  })
  const label = (l: BrandLogo) => name().trim() || l.name
  const toggleVibe = (v: Vibe) => setVibes(vs => vs.includes(v) ? vs.filter(x => x !== v) : [...vs, v])

  const identityWith = async (l: BrandLogo): Promise<Identity> => ({
    ...identity(), logo: await markPng(l), logoWide: false, logoHasName: false,
    name: name().trim() || identity().name || l.name,
  })
  const tryOn = async (l: BrandLogo) => {
    if (tried() === l.id) { tryIdentity(null); setTried(null); return }
    tryIdentity(await identityWith(l)); setTried(l.id)
    setNote({ id: l.id, text: 'Worn across the app in this tab. Look at the sidebar and the browser tab.' })
  }
  const keep = async (l: BrandLogo) => {
    try {
      const b = brand() ?? { ...EMPTY_BRIEF, theme: null, option: null }
      await saveBrand({ ...b, identity: await identityWith(l) })
      tryIdentity(null); setTried(null)
      setNote({ id: l.id, text: 'Saved as your organization’s logo.' })
    } catch (e) { setNote({ id: l.id, text: (e as Error).message, bad: true }) }
  }

  return (
    <Page crumbs={[{ label: 'Logo library' }]} count={shown().length}
      actions={<Segmented label="Ground" value={ground()} onChange={setGround} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />}>
      <div class="flex flex-col gap-3 border-b border-border p-5">
        <div class="flex flex-wrap items-center gap-2">
          <label class="relative min-w-[14rem] flex-1">
            <Search aria-hidden="true" class="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-faint" stroke-width={1.75} />
            <input type="search" aria-label="Search logos" placeholder="Search by name, industry or use…" value={query()} onInput={e => setQuery(e.currentTarget.value)} class={cx(FIELD, 'w-full pl-8')} />
          </label>
          <select aria-label="Industry" value={industry()} onChange={e => setIndustry(e.currentTarget.value)} class={cx(FIELD, 'pr-7')}>
            <option value="">All industries</option>
            <For each={INDUSTRIES}>{i => <option value={i}>{i}</option>}</For>
          </select>
          <input aria-label="Preview with your name" placeholder="Preview with your name" maxLength={40} value={name()} onInput={e => setName(e.currentTarget.value)} class={cx(FIELD, 'w-[13rem]')} />
        </div>
        <div role="group" aria-label="Vibe" class="flex flex-wrap gap-1.5">
          <For each={VIBES}>{v => (
            <button type="button" aria-pressed={vibes().includes(v)} onClick={() => toggleVibe(v)}
              class={cx('h-7 rounded-full border px-3 text-[0.78rem] font-medium transition-colors',
                vibes().includes(v) ? 'border-primary bg-primary text-primary-foreground' : 'border-input text-muted-foreground hover:text-foreground')}>{v}</button>
          )}</For>
          <Show when={vibes().length || industry() || query()}>
            <button type="button" class="h-7 px-2 text-[0.78rem] text-faint underline-offset-2 hover:underline" onClick={() => { setVibes([]); setIndustry(''); setQuery('') }}>Clear filters</button>
          </Show>
        </div>
      </div>

      <Show when={shown().length} fallback={<div class="p-10"><Empty text="No logos match. Try fewer vibes or another industry." /></div>}>
        <ul class="m-0 grid list-none gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          <For each={shown()}>{l => {
            const dark = () => ground() === 'dark'
            return (
              <li class="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
                <div class="grid h-40 place-items-center transition-colors" style={{ background: dark() ? '#141414' : l.palette[l.palette.length - 1] }}>
                  <div class="size-20" innerHTML={markSvg(l, 80)} />
                </div>
                <div class="flex h-14 items-center gap-2.5 border-y border-border px-4" style={{ background: dark() ? '#1f1f1f' : '#fff' }}>
                  <div class="size-8 shrink-0" innerHTML={markSvg(l, 32)} />
                  <Wordmark logo={l} name={label(l)} dark={dark()} class="text-[1.0625rem]" />
                </div>
                <div class="flex flex-1 flex-col gap-2 p-4">
                  <div class="flex items-baseline justify-between gap-2">
                    <h3 class="m-0 text-[0.9375rem] font-semibold">{l.name}</h3>
                    <span class="shrink-0 text-[0.75rem] text-muted-foreground">{l.industry}</span>
                  </div>
                  <p class="m-0 text-[0.8125rem] italic text-muted-foreground">“{l.tagline}”</p>
                  <p class="m-0 text-[0.78rem] text-faint">Best for: {l.useCase}</p>
                  <div class="flex items-center justify-between gap-2">
                    <div class="flex gap-1">
                      <For each={l.vibes}>{v => <span class="rounded-full bg-foreground/[0.06] px-2 py-0.5 text-[0.7rem] font-medium text-muted-foreground">{v}</span>}</For>
                    </div>
                    <div class="flex" aria-label={`Palette: ${l.palette.join(', ')}`}>
                      <For each={l.palette}>{c => <span title={c} class="-ml-1 size-4 rounded-full border-2 border-card first:ml-0" style={{ background: c }} />}</For>
                    </div>
                  </div>
                  <div class="mt-auto flex flex-wrap items-center gap-1.5 pt-2">
                    <Button size="sm" variant={tried() === l.id ? 'primary' : 'outline'} aria-pressed={tried() === l.id} onClick={() => void tryOn(l)}>
                      <Show when={tried() === l.id}><Check class="size-3.5" stroke-width={2} /></Show>{tried() === l.id ? 'Trying on' : 'Try on'}
                    </Button>
                    <Show when={canManage()}><Button size="sm" variant="ghost" onClick={() => void keep(l)}>Use as our logo</Button></Show>
                    <div class="ml-auto flex">
                      <Button size="sm" variant="ghost" title="Download the mark as SVG" onClick={() => download(`${l.id}-mark.svg`, markSvg(l, 512))}><Download class="size-3.5" stroke-width={1.75} />Mark</Button>
                      <Button size="sm" variant="ghost" title="Download the mark and name as SVG" onClick={() => download(`${l.id}-logo${dark() ? '-dark' : ''}.svg`, lockupSvg(l, label(l), dark()))}><Download class="size-3.5" stroke-width={1.75} />Logo</Button>
                    </div>
                  </div>
                  <Show when={note()?.id === l.id}><p role="status" class={cx('m-0 text-[0.75rem]', note()!.bad ? 'text-destructive' : 'text-muted-foreground')}>{note()!.text}</p></Show>
                </div>
              </li>
            )
          }}</For>
        </ul>
      </Show>
    </Page>
  )
}

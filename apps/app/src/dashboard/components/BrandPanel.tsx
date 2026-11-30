// Settings → Brand: name the product and give it a logo, describe the brand and pick a theme made from the
// description, fine-tune the look, and choose how the sign-in page is laid out.
//
// Nothing here calls a model: brand/generate.ts reads the description for cues (an industry, a mood, a colour), turns
// them into four tones you can overrule with the sliders, and builds three themes by rule, each with its reasons.
// Picking a card tries its theme on the whole app (and the name and logo are tried on as they're typed); Save keeps it
// all for everybody in the organization (stores/brand.ts, stores/identity.ts).
import { For, Show, createEffect, createMemo, createSignal, on, onCleanup, type JSX } from 'solid-js'
import Check from 'lucide-solid/icons/check'
import ImageUp from 'lucide-solid/icons/image-up'
import X from 'lucide-solid/icons/x'
import Send from 'lucide-solid/icons/send'
import { Button, Input, Segmented, Textarea, cx } from '@base/ui'
import { SITE } from '@base/config'
import { canManage } from '../auth'
import { generate, logoColor, readBrief, type Option, type Tones } from '../brand/generate'
import { brand, brandLoaded, removeBrand, saveBrand } from '../stores/brand'
import { sameTheme, themeAttrs, tryTheme, type Theme } from '../stores/theme'
import { NO_IDENTITY, sameIdentity, tryIdentity, type Identity, type SignInLayout } from '../stores/identity'
import { ACCENTS_2, LOOK, NEUTRALS } from '../theme/choices'
import { Swatches } from '../theme/Swatches'
import { BrandLogo, BrandMark } from './BrandMark'

const TONES: { key: keyof Tones; low: string; high: string }[] = [
  { key: 'playful', low: 'Serious', high: 'Playful' },
  { key: 'warmth', low: 'Cool', high: 'Warm' },
  { key: 'modern', low: 'Classic', high: 'Modern' },
  { key: 'airy', low: 'Dense', high: 'Airy' },
]
const EXAMPLES = ['A calm bookkeeping tool for freelancers', 'Developer tools for deploying to the cloud', 'A playful learning app for kids', 'A boutique hotel group, classic and elegant']

function Section(props: { title: string; hint?: string; children: JSX.Element }) {
  return (
    <section>
      <h3 class="m-0 text-[0.8125rem] font-medium text-muted-foreground">{props.title}</h3>
      <Show when={props.hint}><p class="m-0 mt-0.5 text-[0.75rem] text-faint">{props.hint}</p></Show>
      <div class="mt-2">{props.children}</div>
    </section>
  )
}

/** A slice of the app wearing one theme, whatever the page around it wears (the attributes scope it: themes.css). */
function Preview(props: { theme: Theme }) {
  return (
    <div {...themeAttrs(props.theme)} class="backdrop rounded-lg border border-border bg-background p-3 font-sans text-foreground">
      <div class="surface rounded-xl border p-3">
        <div class="flex items-baseline justify-between gap-2">
          <span class="font-serif text-[1.0625rem] leading-tight">Waiting on you</span>
          <span class="inline-flex items-center gap-1 rounded-full bg-info-subtle px-2 py-0.5 font-mono text-[0.625rem] text-info"><Send class="size-2.5" stroke-width={1.75} />submitted</span>
        </div>
        <p class="m-0 mt-1 text-[0.75rem] text-muted-foreground">Travel approval · <span class="text-primary underline">REQ-1037</span></p>
        {/* One column per chart colour, so the palette shows. */}
        <div class="mt-2.5 flex items-end gap-1" aria-hidden="true">
          <For each={[40, 65, 50, 85, 100, 70]}>{(h, i) => <span class="w-3 rounded-t-sm" style={{ height: `${h * 0.28}px`, background: `var(--chart-${i() + 1}, var(--mark))` }} />}</For>
          <span class="ml-auto font-serif text-xl leading-none">92%</span>
        </div>
        <div class="mt-3 flex gap-1.5">
          <span class="btn btn-primary inline-flex h-7 items-center gap-1 rounded-lg border px-2.5 text-[0.75rem] font-medium"><Check class="size-3.5" stroke-width={1.75} />Approve</span>
          <span class="btn inline-flex h-7 items-center rounded-lg border border-input bg-card px-2.5 text-[0.75rem] font-medium">Decline</span>
          <span class="count ml-auto inline-flex h-5 items-center self-center rounded-md bg-foreground/[0.07] px-1.5 font-mono text-[0.625rem] text-muted-foreground">3</span>
        </div>
      </div>
    </div>
  )
}

/** The fields Fine-tune can overrule on top of the picked card. */
const TWEAKABLE = ['neutral', 'accent2', 'surface', 'buttons', 'backdrop', 'icons', 'charts'] as const
type Tweaks = Partial<Pick<Theme, (typeof TWEAKABLE)[number]>>

const LAYOUTS: { value: SignInLayout; name: string; blurb: string }[] = [
  { value: 'picture', name: 'Picture', blurb: 'An ink-wash picture beside the form.' },
  { value: 'brand', name: 'Brand panel', blurb: 'Your colour, name and tagline beside the form.' },
  { value: 'centered', name: 'Centred card', blurb: 'The form alone, in a card on the backdrop.' },
]

/** A tiny drawing of a sign-in layout, in the theme being tried. */
function LayoutSketch(props: { layout: SignInLayout }) {
  const form = <div class="flex w-1/2 flex-col items-center justify-center gap-1"><span class="size-2 rounded-[3px] bg-primary" /><span class="h-1 w-8 rounded-full bg-foreground/25" /><span class="h-1.5 w-10 rounded-sm border border-input" /><span class="btn-primary h-1.5 w-10 rounded-sm" /></div>
  return (
    <div aria-hidden="true" class="flex h-20 overflow-hidden rounded-lg border border-border bg-card p-1">
      <Show when={props.layout !== 'centered'} fallback={
        <div class="backdrop grid flex-1 place-items-center rounded-md bg-background bg-[radial-gradient(circle,color-mix(in_oklab,var(--foreground)_18%,transparent)_1px,transparent_1.5px)] bg-[length:7px_7px]">
          <div class="surface flex h-14 w-16 flex-col items-center justify-center gap-1 rounded-md border"><span class="size-2 rounded-[3px] bg-primary" /><span class="h-1 w-8 rounded-full bg-foreground/25" /><span class="btn-primary h-1.5 w-10 rounded-sm" /></div>
        </div>}>
        <Show when={props.layout === 'brand'} fallback={<div class="w-1/2 rounded-md bg-background bg-[linear-gradient(to_bottom,transparent_45%,color-mix(in_oklab,var(--primary)_45%,transparent))]" />}>
          <div class="flex w-1/2 flex-col justify-between rounded-md bg-indigo-deep p-1.5"><span class="size-2.5 rounded-[3px] bg-white/85" /><span class="h-1.5 w-10 rounded-full bg-white/70" /></div>
        </Show>
        {form}
      </Show>
    </div>
  )
}

/** The logo, scaled to fit 512×128 and kept as a PNG data URL: small enough to keep in the organization's settings. */
async function scaleLogo(file: File): Promise<{ src: string; wide: boolean }> {
  if (!file.type.startsWith('image/')) throw new Error('That file isn’t an image.')
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    await new Promise<void>((ok, fail) => { img.onload = () => ok(); img.onerror = () => fail(new Error('That file couldn’t be read as an image.')); img.src = url })
    // An SVG without its own size reports 0: draw it as a square.
    const w = img.naturalWidth || 256, h = img.naturalHeight || 256
    const k = Math.min(512 / w, 128 / h, w > 512 || h > 128 ? 1 : 128 / h)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(w * k)); canvas.height = Math.max(1, Math.round(h * k))
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    const src = canvas.toDataURL('image/png')
    if (src.length > 280_000) throw new Error('That logo is too detailed to keep. Try a simpler PNG or an SVG.')
    return { src, wide: w / h > 1.6 }
  } finally { URL.revokeObjectURL(url) }
}

function BrandForm() {
  const saved = brand() // as it was when the tab opened: what the fields start from
  const [description, setDescription] = createSignal(saved?.description ?? '')
  // The sliders follow the description until one is moved by hand; from then on that one is yours.
  const heard = readBrief(saved?.description ?? '').tones
  const [moved, setMoved] = createSignal<Partial<Tones>>(saved ? Object.fromEntries(Object.entries(saved.tones).filter(([k, v]) => v !== heard[k as keyof Tones])) : {})
  const [color, setColor] = createSignal<string | null>(saved?.color ?? null)
  const [mode, setMode] = createSignal<Theme['mode']>(saved?.theme?.mode ?? 'light')
  const [picked, setPicked] = createSignal<string | null>(saved?.option ?? null)
  const [busy, setBusy] = createSignal(false)
  const [note, setNote] = createSignal<{ text: string; bad?: boolean } | null>(null)
  const [ident, setIdent] = createSignal<Identity>(saved?.identity ?? NO_IDENTITY)
  const patchId = (p: Partial<Identity>) => setIdent({ ...ident(), ...p })

  const reading = createMemo(() => readBrief(description()))
  const tones = createMemo<Tones>(() => ({ ...reading().tones, ...moved() }))
  const options = createMemo(() => generate({ description: description(), tones: tones(), color: color() }, mode()))
  const chosen = () => options().find(o => o.name === picked()) ?? null
  // Fine-tune starts as whatever the saved theme overruled on its card.
  const savedCard = saved?.theme ? options().find(o => o.name === saved.option) : undefined
  const [tweaks, setTweaks] = createSignal<Tweaks>(savedCard ? Object.fromEntries(TWEAKABLE.filter(k => saved!.theme![k] !== savedCard.theme[k]).map(k => [k, saved!.theme![k]])) : {})
  const tuned = (t: Theme): Theme => ({ ...t, ...tweaks() })
  /** The theme that would be saved: the picked card with Fine-tune over it, else the saved one. */
  const look = createMemo<Theme | null>(() => { const t = chosen()?.theme ?? brand()?.theme ?? null; return t ? tuned(t) : null })
  const tweak = <K extends (typeof TWEAKABLE)[number]>(k: K, v: Theme[K]) => {
    const base = chosen()?.theme ?? brand()?.theme
    const next = { ...tweaks() }
    if (base && base[k] === v) delete next[k]; else next[k] = v
    setTweaks(next)
  }
  const started = () => !!description().trim() || !!color() || Object.keys(moved()).length > 0
  const dirty = () => {
    const b = brand(), t = look()
    const themeChanged = !!t && !(b?.theme && sameTheme(b.theme, t))
    const wordsChanged = !!t && (b?.description ?? '') !== description().trim()
    return themeChanged || wordsChanged || !sameIdentity(ident(), b?.identity ?? NO_IDENTITY)
  }

  // Whatever is picked (and the name and logo as they're set) is worn by the whole app while this tab is open, and
  // taken off when it closes.
  // (Only once a card is picked or something tuned: until then the app shows what it showed, your own Theme included.)
  createEffect(on(look, t => tryTheme(chosen() || Object.keys(tweaks()).length ? t : null)))
  createEffect(on(ident, i => tryIdentity(i)))
  onCleanup(() => { tryTheme(null); tryIdentity(null) })

  const uploadLogo = async (file: File | undefined) => {
    if (!file) return
    setNote(null)
    try {
      const { src, wide } = await scaleLogo(file)
      patchId({ logo: src, logoWide: wide })
      // No brand colour yet: take the logo's.
      if (!color()) { const c = await logoColor(file).catch(() => null); if (c) { setColor(c); setNote({ text: 'Took the brand colour from your logo too. Change it below if it’s not right.' }) } }
    } catch (e) { setNote({ text: (e as Error).message, bad: true }) }
  }

  const fromLogo = async (file: File | undefined) => {
    if (!file) return
    try {
      const c = await logoColor(file)
      if (c) { setColor(c); setNote(null) } else setNote({ text: 'That logo has no colour to take: it’s black, white or grey. Pick one below instead.', bad: true })
    } catch (e) { setNote({ text: (e as Error).message, bad: true }) }
  }
  const save = async () => {
    const o = chosen()
    setBusy(true); setNote(null)
    try {
      await saveBrand({ description: description().trim(), tones: tones(), color: color(), theme: look(), option: o?.name ?? brand()?.option ?? null, identity: ident() })
      setNote({ text: 'Saved. Everybody in the organization now sees this theme.' })
    } catch (e) { setNote({ text: (e as Error).message, bad: true }) } finally { setBusy(false) }
  }
  const remove = async () => {
    setBusy(true); setNote(null)
    try { await removeBrand(); setPicked(null); setTweaks({}); setIdent(NO_IDENTITY); setNote({ text: 'Brand removed. The app is back to its own name and look.' }) }
    catch (e) { setNote({ text: (e as Error).message, bad: true }) } finally { setBusy(false) }
  }

  return (
    <div class="flex flex-col gap-7">
      <Section title="Name and logo" hint={`What people see in the sidebar, the browser tab and on the sign-in page. Leave the name empty to keep “${SITE.name}”.`}>
        <div class="surface grid gap-4 rounded-xl border px-5 py-4">
          <div class="grid gap-3 sm:grid-cols-2">
            <label class="block text-[0.75rem] text-muted-foreground">Product name
              <Input class="mt-1 w-full bg-card" maxLength={40} placeholder={SITE.name} value={ident().name ?? ''} onInput={e => patchId({ name: e.currentTarget.value.trim() ? e.currentTarget.value : null })} />
            </label>
            <label class="block text-[0.75rem] text-muted-foreground">Tagline
              <Input class="mt-1 w-full bg-card" maxLength={120} placeholder={SITE.tagline} value={ident().tagline ?? ''} onInput={e => patchId({ tagline: e.currentTarget.value.trim() ? e.currentTarget.value : null })} />
            </label>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <label class="relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-input bg-card px-2.5 text-[0.8125rem] font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring">
              <ImageUp class="size-4" stroke-width={1.75} />{ident().logo ? 'Replace logo' : 'Upload a logo'}
              <input type="file" accept="image/png,image/svg+xml,image/jpeg,image/webp" aria-label="Upload a logo" class="absolute inset-0 size-full cursor-pointer opacity-0" onChange={e => { void uploadLogo(e.currentTarget.files?.[0]); e.currentTarget.value = '' }} />
            </label>
            <Show when={ident().logo}>
              <Button variant="ghost" size="sm" onClick={() => patchId({ logo: null, logoWide: false, logoHasName: false })}><X class="size-3.5" stroke-width={1.75} />Remove logo</Button>
              <label class="ml-1 flex items-center gap-2 text-[0.8125rem] text-muted-foreground">
                <input type="checkbox" class="accent-primary" checked={ident().logoHasName} onChange={e => patchId({ logoHasName: e.currentTarget.checked })} />The logo already shows the name
              </label>
            </Show>
          </div>
          {/* How it reads in the sidebar's head and in a browser tab. */}
          <div class="flex flex-wrap items-end gap-3" aria-label="How it looks">
            <div class="flex h-12 min-w-[14rem] items-center rounded-lg border border-border bg-background px-4"><BrandLogo identity={ident()} /></div>
            <div class="flex h-8 max-w-[14rem] items-center gap-2 rounded-t-lg border border-b-0 border-border bg-background px-3 text-[0.75rem]">
              <Show when={ident().logo || ident().name} fallback={<img src="/favicon.svg" alt="" class="size-4" />}><BrandMark identity={{ ...ident(), logo: ident().logoWide ? null : ident().logo }} class="size-4" /></Show>
              <span class="truncate">Overview · {ident().name ?? SITE.name}</span>
            </div>
          </div>
          <p class="m-0 text-[0.75rem] text-faint">A square logo becomes the browser tab’s icon too; a wide one (a wordmark) stands alone in the sidebar, and the tab shows a monogram of the name. SVG or PNG works best. It’s scaled down and saved with the brand.</p>
        </div>
      </Section>

      <Section title="What are you building?" hint="A sentence or two: what it is, who it’s for, how it should feel.">
        <Textarea aria-label="Describe your brand" rows={3} maxLength={600} placeholder="e.g. A calm bookkeeping tool for freelancers" class="bg-card"
          value={description()} onInput={e => setDescription(e.currentTarget.value)} />
        <Show when={description().trim()} fallback={
          <div class="mt-2 flex flex-wrap gap-1.5">
            <For each={EXAMPLES}>{ex => (
              <button type="button" onClick={() => setDescription(ex)} class="cursor-pointer rounded-full border border-border bg-card px-2.5 py-1 text-[0.75rem] text-muted-foreground hover:bg-accent hover:text-foreground">{ex}</button>
            )}</For>
          </div>}>
          <p class="m-0 mt-2 text-[0.75rem] text-muted-foreground" aria-live="polite">
            <Show when={reading().heard.length} fallback="Nothing in that points to a look yet. Try naming the industry, a mood (calm, bold, friendly…) or a colour, or set the sliders yourself.">
              Picked up on: <For each={reading().heard}>{(h, i) => <><Show when={i()}>, </Show><span class="font-medium text-foreground">{h}</span></>}</For>.
            </Show>
          </p>
        </Show>
      </Section>

      <Section title="Tone" hint="Set from your description. Move any of them to overrule it.">
        <div class="grid gap-x-8 gap-y-3 rounded-xl border border-border bg-card px-5 py-4 sm:grid-cols-2">
          <For each={TONES}>{t => (
            <label class="block text-[0.75rem] text-muted-foreground">
              <span class="flex justify-between"><span>{t.low}</span><span>{t.high}</span></span>
              <input type="range" min="-2" max="2" step="1" aria-label={`${t.low} to ${t.high}`} class="mt-1 block w-full cursor-pointer accent-primary"
                value={tones()[t.key]} onInput={e => setMoved({ ...moved(), [t.key]: +e.currentTarget.value })} />
            </label>
          )}</For>
        </div>
        <Show when={Object.keys(moved()).length}>
          <button type="button" onClick={() => setMoved({})} class="mt-1.5 cursor-pointer border-0 bg-transparent p-0 text-[0.75rem] text-muted-foreground underline hover:text-foreground">Follow the description again</button>
        </Show>
      </Section>

      <Section title="Brand colour" hint="Optional. If you already have one it’s kept as the accent; otherwise one is chosen for you.">
        <div class="flex flex-wrap items-center gap-2">
          <label class="relative inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-input bg-card px-2.5 text-[0.8125rem] font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring">
            <span class="size-4 rounded-full border border-foreground/15" style={{ background: color() ?? 'conic-gradient(from 90deg, #d64b4b, #d9a02b, #4e9a4e, #3b9bb5, #5560c4, #c2467d, #d64b4b)' }} />
            {color() ? <span class="font-mono text-[0.75rem]">{color()}</span> : 'Pick a colour'}
            <input type="color" aria-label="Brand colour" class="absolute inset-0 size-full cursor-pointer opacity-0" value={color() ?? '#2f3572'} onInput={e => setColor(e.currentTarget.value)} />
          </label>
          <label class="relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-input bg-card px-2.5 text-[0.8125rem] font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring">
            <ImageUp class="size-4" stroke-width={1.75} />Take it from a logo
            <input type="file" accept="image/*" aria-label="Logo image" class="absolute inset-0 size-full cursor-pointer opacity-0" onChange={e => { void fromLogo(e.currentTarget.files?.[0]); e.currentTarget.value = '' }} />
          </label>
          <Show when={color()}><Button variant="ghost" size="sm" onClick={() => setColor(null)}><X class="size-3.5" stroke-width={1.75} />Clear</Button></Show>
        </div>
        <p class="m-0 mt-1.5 text-[0.75rem] text-faint">The logo is only read here in your browser for its main colour. It isn’t uploaded or kept.</p>
      </Section>

      <Section title="Themes for this brand" hint={started() ? 'Pick one to try it on the whole app. Nothing changes for anybody else until you save.' : 'Describe the brand above and these follow it. Until then they show the app’s own look.'}>
        <div class="mb-3"><Segmented<Theme['mode']> label="Mode" value={mode()} onChange={setMode} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'Match device' }]} /></div>
        <div role="radiogroup" aria-label="Themes" class="grid gap-3 lg:grid-cols-3">
          <For each={options()}>{(o: Option) => {
            const on = () => picked() === o.name
            return (
              <div role="radio" tabindex="0" aria-checked={on()} onClick={() => setPicked(o.name)}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPicked(o.name) } }}
                class={cx('flex cursor-pointer flex-col gap-2.5 rounded-xl border bg-card p-3 outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring', on() ? 'border-foreground shadow-[0_0_0_1px_var(--foreground)]' : 'border-border hover:border-input-hover')}>
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <div class="text-[0.875rem] font-medium">{o.name}</div>
                    <div class="text-[0.75rem] text-muted-foreground">{o.blurb}</div>
                  </div>
                  <span class={cx('grid size-5 shrink-0 place-items-center rounded-full border', on() ? 'border-foreground bg-foreground text-background' : 'border-input')}><Show when={on()}><Check class="size-3" stroke-width={2.5} /></Show></span>
                </div>
                <Preview theme={tuned(o.theme)} />
                <ul class="m-0 flex list-disc flex-col gap-0.5 pl-4 text-[0.75rem] text-muted-foreground">
                  <For each={o.reasons}>{r => <li>{r}</li>}</For>
                </ul>
              </div>
            )
          }}</For>
        </div>
      </Section>

      <Section title="Fine-tune" hint="Overrule any part of the picked theme. It applies over whichever card is picked, so you can still switch cards.">
        <Show when={look()} fallback={<p class="m-0 text-[0.8125rem] text-faint">Pick a theme above first.</p>}>
          {t => (
            <div class="surface grid gap-4 rounded-xl border px-5 py-4">
              <div>
                <span class="text-[0.75rem] text-muted-foreground">Second accent</span>
                <p class="m-0 text-[0.6875rem] text-faint">For badges, highlights and selected rows.</p>
                <div class="mt-1.5 max-w-[20rem]"><Swatches label="Second accent" value={t().accent2} onChange={v => tweak('accent2', v)} options={ACCENTS_2} /></div>
              </div>
              <For each={[NEUTRALS, ...LOOK]}>{c => (
                <div>
                  <span class="text-[0.75rem] text-muted-foreground">{c.label}</span>
                  <div class="mt-1.5"><Segmented<string> label={c.label} value={t()[c.key]} onChange={v => tweak(c.key, v as never)} options={c.options as { value: string; label: string }[]} /></div>
                </div>
              )}</For>
            </div>
          )}
        </Show>
        <Show when={Object.keys(tweaks()).length}>
          <button type="button" onClick={() => setTweaks({})} class="mt-1.5 cursor-pointer border-0 bg-transparent p-0 text-[0.75rem] text-muted-foreground underline hover:text-foreground">Use the theme as generated</button>
        </Show>
      </Section>

      <Section title="Sign-in page" hint="The first thing people see. It wears the brand’s theme, name and logo.">
        <div role="radiogroup" aria-label="Sign-in page layout" class="grid gap-3 sm:grid-cols-3">
          <For each={LAYOUTS}>{l => {
            const on = () => ident().signIn === l.value
            return (
              <div role="radio" tabindex="0" aria-checked={on()} onClick={() => patchId({ signIn: l.value })}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); patchId({ signIn: l.value }) } }}
                class={cx('flex cursor-pointer flex-col gap-2 rounded-xl border bg-card p-3 outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring', on() ? 'border-foreground shadow-[0_0_0_1px_var(--foreground)]' : 'border-border hover:border-input-hover')}>
                <LayoutSketch layout={l.value} />
                <div>
                  <div class="text-[0.875rem] font-medium">{l.name}</div>
                  <div class="text-[0.75rem] text-muted-foreground">{l.blurb}</div>
                </div>
              </div>
            )
          }}</For>
        </div>
        <p class="m-0 mt-1.5 text-[0.75rem] text-faint">Once saved, <a href="/app/preview/sign-in" target="_blank" rel="noopener" class="text-muted-foreground underline hover:text-foreground">open the sign-in page</a> to see it (it opens with sample details and sends nothing).</p>
      </Section>

      <div class="flex flex-wrap items-center gap-2">
        <Button variant="primary" disabled={!dirty() || busy()} onClick={save}>{busy() ? 'Saving…' : 'Save for the organization'}</Button>
        <Show when={brand()}><Button disabled={busy()} onClick={remove}>Remove brand</Button></Show>
        <Show when={note()}>{n => <span role="status" class={cx('text-[0.8125rem]', n().bad ? 'text-destructive' : 'text-muted-foreground')}>{n().text}</span>}</Show>
      </div>
      <p class="m-0 -mt-4 text-[0.75rem] text-faint">Saving also clears your own Theme choice on this device, so you see the brand as everybody else will. Anyone can still change mode, density and the rest of the look for themselves with the Theme button; the name, logo and sign-in page are the organization’s.</p>
    </div>
  )
}

export function BrandPanel() {
  return (
    <Show when={canManage()} fallback={
      <p class="m-0 rounded-xl border border-border bg-card px-5 py-4 text-[0.8438rem] text-muted-foreground">
        {brand() ? 'This organization has a brand. Only its owners and admins can change it; you can still lay your own choice over it with the Theme button.' : 'This organization has no brand theme yet. Its owners and admins can set one here.'}
      </p>}>
      {/* The form starts from the saved brand, so it waits for it. */}
      <Show when={brandLoaded()} fallback={<p class="m-0 text-[0.8438rem] text-faint">Loading…</p>}><BrandForm /></Show>
    </Show>
  )
}

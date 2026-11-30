// "Theme": the pill at the bottom right, beside Go to (or Alt+T). A small panel of choices (a preset, light or dark,
// the accents, the neutral tone, corners, type, density, and the look: surfaces, buttons, backdrop, icons, charts) that repaint the app as they're clicked and are kept for next time.
// What each one changes is in packages/styles/themes.css; the choices themselves live in stores/theme.ts.
import { createSignal, For, onCleanup, onMount, Show, type JSX } from 'solid-js'
import Palette from 'lucide-solid/icons/palette'
import Check from 'lucide-solid/icons/check'
import { cx, Segmented } from '@base/ui'
import { PILL, POPOVER } from '../preview/GoTo'
import { ACCENTS, PRESETS, hasOwnTheme, resetTheme, sameTheme, setTheme, theme, type Theme } from '../stores/theme'
import { ACCENTS_2, LOOK, NEUTRALS } from './choices'
import { Swatches } from './Swatches'

const Row = (p: { label: string; children: JSX.Element }) => (
  <div class="flex items-center justify-between gap-3 px-3.5 py-2">
    <span class="text-[0.8125rem] text-muted-foreground">{p.label}</span>
    {p.children}
  </div>
)

/** A choice with its label above it, for a row of options too wide to sit beside the label. */
const Block = (p: { label: string; children: JSX.Element }) => (
  <div class="px-3.5 py-2">
    <span class="text-[0.8125rem] text-muted-foreground">{p.label}</span>
    <div class="mt-2">{p.children}</div>
  </div>
)

export function ThemePicker() {
  const [open, setOpen] = createSignal(false)
  const mac = /Mac/.test(navigator.userAgent)
  const custom = () => !!theme().accent && !ACCENTS.some(a => a.value === theme().accent)

  onMount(() => {
    const key = (e: KeyboardEvent) => {
      if (e.altKey && e.code === 'KeyT') { e.preventDefault(); setOpen(!open()) }
      else if (e.key === 'Escape' && open()) setOpen(false)
    }
    const away = (e: PointerEvent) => { if (open() && !(e.target instanceof Element && e.target.closest('[data-theme-picker]'))) setOpen(false) }
    window.addEventListener('keydown', key)
    document.addEventListener('pointerdown', away)
    onCleanup(() => { window.removeEventListener('keydown', key); document.removeEventListener('pointerdown', away) })
  })

  return (
    <div data-theme-picker>
      <button type="button" aria-expanded={open()} aria-haspopup="dialog" title={`Theme (${mac ? '⌥' : 'Alt+'}T)`}
        onClick={() => setOpen(!open())}
        class={cx(PILL, open() ? 'border-foreground bg-foreground text-background' : 'border-border bg-card text-foreground hover:bg-accent')}>
        <Palette class="size-4 shrink-0" stroke-width={1.75} />Theme
      </button>
      <Show when={open()}>
        <div role="dialog" aria-label="Theme" class={cx(POPOVER, 'max-h-[calc(100svh-5rem)] w-[21rem] overflow-y-auto rounded-xl border border-border bg-card pb-1.5 text-left text-foreground shadow-[0_8px_32px_rgb(0_0_0/0.14)]')}>
          <div class="flex items-center justify-between px-3.5 pb-1 pt-3">
            <h3 class="m-0 text-[0.6875rem] font-medium uppercase tracking-[0.06em] text-faint">Presets</h3>
            <button type="button" disabled={!hasOwnTheme()} onClick={resetTheme}
              class="cursor-pointer rounded border-0 bg-transparent p-0 text-[0.75rem] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:opacity-0">Reset</button>
          </div>
          <div class="grid grid-cols-3 gap-1.5 px-3.5 pb-2.5">
            <For each={PRESETS}>{p => {
              const on = () => sameTheme(theme(), p.theme)
              return (
                <button type="button" aria-pressed={on()} onClick={() => setTheme(p.theme)}
                  class={cx('flex cursor-pointer items-center gap-2 rounded-lg border bg-transparent px-2 py-1.5 text-[0.8125rem] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                    on() ? 'border-foreground font-medium text-foreground' : 'border-border text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground')}>
                  {/* The preset's own surface and accent: a fixed picture of it, whatever theme is on now. */}
                  <span aria-hidden="true" class="grid size-4 shrink-0 place-items-center rounded-full border border-black/15" style={{ background: p.chip[0] }}>
                    <span class="size-2 rounded-full" style={{ background: p.chip[1] }} />
                  </span>
                  <span class="truncate">{p.name}</span>
                </button>
              )
            }}</For>
          </div>

          <div class="border-t border-border pt-1.5">
            <Row label="Mode">
              <Segmented<Theme['mode']> label="Mode" value={theme().mode} onChange={mode => setTheme({ mode })}
                options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'System' }]} />
            </Row>
            <div class="px-3.5 py-2">
              <span class="text-[0.8125rem] text-muted-foreground">Accent</span>
              <div role="radiogroup" aria-label="Accent" class="mt-2 flex items-center justify-between">
                <For each={ACCENTS}>{a => {
                  const on = () => theme().accent === a.value
                  return (
                    <button type="button" role="radio" aria-checked={on()} aria-label={a.name} title={a.name} onClick={() => setTheme({ accent: a.value })}
                      class={cx('grid size-7 cursor-pointer place-items-center rounded-full border border-foreground/15 p-0 text-white outline-none ring-offset-2 ring-offset-card transition-shadow focus-visible:ring-2 focus-visible:ring-ring', on() && 'ring-2 ring-foreground')}
                      style={{ background: a.swatch }}>
                      <Show when={on()}><Check class="size-3.5" stroke-width={2.5} /></Show>
                    </button>
                  )
                }}</For>
                {/* Any colour at all: the native picker under a rainbow disc. */}
                <label title="Custom colour"
                  class={cx('relative grid size-7 cursor-pointer place-items-center rounded-full ring-offset-2 ring-offset-card has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring', custom() && 'ring-2 ring-foreground')}
                  style={{ background: custom() ? theme().accent! : 'conic-gradient(from 90deg, #d64b4b, #d9a02b, #4e9a4e, #3b9bb5, #5560c4, #c2467d, #d64b4b)' }}>
                  <input type="color" aria-label="Custom accent colour" class="absolute inset-0 size-full cursor-pointer opacity-0"
                    value={theme().accent ?? '#2f3572'} onInput={e => setTheme({ accent: e.currentTarget.value })} />
                </label>
              </div>
            </div>
            <div class="px-3.5 py-2">
              <span class="text-[0.8125rem] text-muted-foreground">Second accent</span>
              <div class="mt-2"><Swatches label="Second accent" value={theme().accent2} onChange={accent2 => setTheme({ accent2 })} options={ACCENTS_2} /></div>
            </div>
            <Block label={NEUTRALS.label}>
              <Segmented<Theme['neutral']> label={NEUTRALS.label} value={theme().neutral} onChange={neutral => setTheme({ neutral })} options={NEUTRALS.options} />
            </Block>
            <Row label="Corners">
              <Segmented<Theme['radius']> label="Corners" value={theme().radius} onChange={radius => setTheme({ radius })}
                options={[{ value: 'sharp', label: 'Sharp' }, { value: 'default', label: 'Default' }, { value: 'round', label: 'Round' }]} />
            </Row>
            <div class="px-3.5 py-2">
              <span class="text-[0.8125rem] text-muted-foreground">Type</span>
              <div class="mt-2">
                <Segmented<Theme['type']> label="Type" value={theme().type} onChange={type => setTheme({ type })}
                  options={[{ value: 'editorial', label: 'Editorial' }, { value: 'modern', label: 'Modern' }, { value: 'technical', label: 'Mono' }, { value: 'friendly', label: 'Friendly' }]} />
              </div>
            </div>
            <Row label="Density">
              <Segmented<Theme['density']> label="Density" value={theme().density} onChange={density => setTheme({ density })}
                options={[{ value: 'compact', label: 'Compact' }, { value: 'default', label: 'Default' }, { value: 'comfortable', label: 'Roomy' }]} />
            </Row>
          </div>
          <div class="border-t border-border pt-1.5">
            <For each={LOOK}>{c => (
              <Block label={c.label}>
                <Segmented<string> label={c.label} value={theme()[c.key]} onChange={v => setTheme({ [c.key]: v } as Partial<Theme>)} options={c.options as { value: string; label: string }[]} />
              </Block>
            )}</For>
          </div>
        </div>
      </Show>
    </div>
  )
}

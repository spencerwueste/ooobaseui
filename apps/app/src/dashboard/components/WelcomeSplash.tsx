// The short full-screen welcome at the end of a flow, before the dashboard: the theme's indigo with the same dot
// clouds as the sign-in pages (drawn light here), the mark and one serif line, fading in. Shown after buying a plan
// (PlanOnboarding) and after accepting an invitation (InviteFlow).
import { onCleanup, onMount } from 'solid-js'
import { BrandMark } from './BrandMark'
import { DotBackdrop } from './DotBackdrop'

/** How long the welcome stays up before `onDone` moves on. */
export const WELCOME_MS = 2200

export function WelcomeSplash(p: { title: string; onDone?: () => void }) {
  onMount(() => {
    if (!p.onDone) return
    const t = setTimeout(p.onDone, WELCOME_MS)
    onCleanup(() => clearTimeout(t))
  })
  return (
    <div role="status" style={{ '--dots': 'var(--primary-foreground)' }}
      class="fixed inset-0 z-50 isolate grid place-items-center overflow-hidden bg-primary text-primary-foreground animate-in fade-in-0 duration-500 motion-reduce:animate-none">
      <DotBackdrop />
      <div data-dots-clear class="flex flex-col items-center gap-4 px-10 py-8 text-center animate-in fade-in-0 zoom-in-95 duration-700 motion-reduce:animate-none">
        <BrandMark invert class="size-14" />
        <p class="m-0 font-serif text-[2rem] leading-tight">{p.title}</p>
      </div>
    </div>
  )
}

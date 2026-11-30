// Builder: draw a workflow as steps on a canvas, n8n-style. Behind the same sign-in gate as every dashboard page. The
// canvas holds the flow; the panel on the right edits the selected step; the bar carries zoom, checks and save.
import { For, Show, createSignal } from 'solid-js'
import Trash from 'lucide-solid/icons/trash'
import RotateCcw from 'lucide-solid/icons/rotate-ccw'
import Save from 'lucide-solid/icons/save'
import CircleAlert from 'lucide-solid/icons/circle-exclamation-point'
import { Button, Input, Textarea } from '@base/ui'
import { Page } from '../components/Page'
import { Canvas } from '../builder/Canvas'
import { ZoomControl, type Camera } from '../builder/ZoomControl'
import { KINDS, checks, dirty, flow, init, labelEdge, patchNode, removeEdge, removeNode, reset, save, select, selected } from '../builder/model'

export default function Builder() {
  const [camera, setCamera] = createSignal<Camera>()
  const [problems, setProblems] = createSignal(false)
  // Load before the canvas mounts, so it frames the flow it will show.
  init()
  const node = () => flow.nodes.find(n => n.id === selected())
  const edgesOf = () => flow.edges.filter(e => e.from === selected())
  const name = (id: string) => flow.nodes.find(n => n.id === id)?.title ?? ''
  const issues = () => checks()

  return (
    <Page crumbs={[{ label: 'Builder' }]} actions={
      <>
        <Show when={issues().length}>
          <div class="relative">
            <button type="button" aria-expanded={problems()} onClick={() => setProblems(v => !v)}
              class="inline-flex h-8 items-center gap-1.5 rounded-full border border-destructive/40 bg-card px-2.5 text-xs font-medium text-destructive hover:bg-destructive/10">
              <CircleAlert class="size-3.5" aria-hidden="true" />{issues().length} to fix
            </button>
            <Show when={problems()}>
              <div role="dialog" aria-label="Checks" class="absolute right-0 top-full z-40 mt-2 w-80 rounded-xl border border-border bg-card p-3 shadow-lg">
                <p class="m-0 text-[0.8125rem] font-medium">Checks</p>
                <ul class="m-0 mt-1.5 list-none space-y-1.5 p-0"><For each={issues()}>{t => <li class="text-xs text-destructive">{t}</li>}</For></ul>
              </div>
            </Show>
          </div>
        </Show>
        <Button size="sm" variant="ghost" onClick={reset} title="Replace the flow with the example"><RotateCcw class="size-3.5" />Example</Button>
        <Button size="sm" variant="primary" disabled={!dirty()} onClick={save}><Save class="size-3.5" />{dirty() ? 'Save' : 'Saved'}</Button>
        <Show when={camera()}>{c => <ZoomControl camera={c()} />}</Show>
      </>
    }>
      <div class="flex h-full min-h-0">
        <div class="min-w-0 flex-1"><Canvas onCamera={setCamera} /></div>
        <Show when={node()}>{n => (
          <aside aria-label="Step settings" class="w-72 shrink-0 overflow-auto border-l border-border p-4">
            <p class="m-0 text-[10px] uppercase tracking-[0.15em] text-faint">{KINDS[n().kind].group} · {KINDS[n().kind].label}</p>
            <label class="mt-3 block text-xs font-medium" for="b-title">Name</label>
            <Input id="b-title" class="mt-1" value={n().title} onInput={e => patchNode(n().id, { title: e.currentTarget.value })} />
            <label class="mt-3 block text-xs font-medium" for="b-note">Details</label>
            <Textarea id="b-note" class="mt-1" rows={3} value={n().note} onInput={e => patchNode(n().id, { note: e.currentTarget.value })} />
            <Show when={edgesOf().length}>
              <p class="mb-1 mt-4 text-xs font-medium">Leads to</p>
              <ul class="m-0 list-none space-y-2 p-0">
                <For each={edgesOf()}>{e => (
                  <li class="flex items-center gap-2 text-xs">
                    <span class="min-w-0 flex-1 truncate">{name(e.to)}</span>
                    <Input class="w-20" placeholder="Label" aria-label={`Label for the line to ${name(e.to)}`} value={e.label ?? ''} onInput={ev => labelEdge(e.id, ev.currentTarget.value)} />
                    <button type="button" aria-label={`Cut the line to ${name(e.to)}`} class="text-muted-foreground hover:text-destructive" onClick={() => removeEdge(e.id)}>×</button>
                  </li>
                )}</For>
              </ul>
            </Show>
            <Button class="mt-5" size="sm" variant="outline" onClick={() => removeNode(n().id)}><Trash class="size-3.5" />Delete step</Button>
            <button type="button" class="ml-2 text-xs text-muted-foreground hover:text-foreground" onClick={() => select(null)}>Close</button>
          </aside>
        )}</Show>
      </div>
    </Page>
  )
}

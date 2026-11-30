import { Show } from 'solid-js'
import { A, useParams, useSearchParams } from '@solidjs/router'
import Blocks from 'lucide-solid/icons/blocks'
import { Empty, buttonClass, cx } from '@base/ui'
import { requests, loaded, update, edit, setNotes, comments, currentUser, postComment, editComment, deleteComment } from '../stores/requests'
import { Page } from '../components/Page'
import { DETAILS_LEVELS, HEADER_LEVELS, NOTES_LEVELS, RequestActions, RequestDetails, RequestHeader, RequestNotes, type DetailsLevel, type HeaderLevel, type NotesLevel } from '../components/RequestParts'
import { RequestActivity } from '../components/RequestActivity'
import { ActivityToggle } from '../components/ActivityToggle'
import { activityOpen } from '../stores/activityPanel'
import { namesOn } from '../requests/demos'
import { useSummon } from '../requests/summon'
import { useVariants } from '../inspect/variants'

// The parts carry data-component so /requests/:id/components can point at them (?show=<Name>, ../requests/summon.ts).
export default function RequestDetail() {
  const params = useParams<{ id: string }>()
  const r = () => requests.find(x => x.id === params.id)
  useSummon({ names: namesOn('detail') })
  // ?header=0…4 picks one of the RequestHeader levels (the gallery's “See it in …” sets it); the Variants menu beside Inspect changes it.
  const [search, setSearch] = useSearchParams<{ header?: string; details?: string; notes?: string }>()
  const level = () => { const n = Number(search.header ?? 1); return (Number.isInteger(n) && n >= 0 && n < HEADER_LEVELS.length ? n : 1) as HeaderLevel }
  const detailsLevel = () => { const n = Number(search.details ?? 3); return (Number.isInteger(n) && n >= 0 && n < DETAILS_LEVELS.length ? n : 3) as DetailsLevel }
  const notesLevel = () => { const n = Number(search.notes ?? 5); return (Number.isInteger(n) && n >= 0 && n < NOTES_LEVELS.length ? n : 5) as NotesLevel }
  useVariants([
    { label: 'Header', levels: HEADER_LEVELS, value: level, set: n => setSearch({ header: String(n) }) },
    { label: 'Details', levels: DETAILS_LEVELS, value: detailsLevel, set: n => setSearch({ details: String(n) }) },
    { label: 'Notes', levels: NOTES_LEVELS, value: notesLevel, set: n => setSearch({ notes: String(n) }) },
  ])
  const at = () => requests.findIndex(x => x.id === params.id)
  return (
    <Page crumbs={[{ label: 'Requests', href: '/requests' }, { label: params.id }]}
      actions={<>
        <Show when={r()}>
          <span data-component="RequestActions Button" class="flex items-center gap-2">
            <RequestActions status={r()!.status} onAction={(s, note) => update(params.id, s, note)} />
          </span>
        </Show>
        <A href={`/requests/${params.id}/components`} class={buttonClass('outline')} title="Every component this page is built from">
          <Blocks class="size-4" stroke-width={1.75} />Components
        </A>
        <ActivityToggle />
      </>}>
      <Show when={r()} fallback={<div data-component="Empty"><Empty text={loaded() ? `No request ${params.id}` : 'Loading…'} /></div>}>{req => (
        <div data-ask-scope={`request:${req().id}`} class="flex flex-col lg:h-full lg:flex-row">
          <div class="min-w-0 lg:flex-1 lg:overflow-y-auto">
            <div data-component="RequestHeader Eyebrow" class="vt-detail" data-request={req().id}><RequestHeader req={req()} level={level()} prev={requests[at() - 1]?.id} next={requests[at() + 1]?.id} position={at() >= 0 ? `${at() + 1} / ${requests.length}` : undefined} /></div>
            <div data-component="RequestDetails Section" class="vt-rise border-t border-border"><RequestDetails req={req()} level={detailsLevel()} onEdit={(patch, what) => edit(params.id, patch, what)} /></div>
            <div data-component="RequestNotes Section" class="vt-rise border-t border-border"><RequestNotes req={req()} level={notesLevel()} onSave={t => setNotes(params.id, t)} /></div>
          </div>
          {/* The feed scrolls on its own and its comment box stays at the bottom of the column. */}
          <aside data-component="RequestActivity" aria-label="Activity" aria-hidden={!activityOpen()} inert={!activityOpen()}
            class={cx('shrink-0 overflow-hidden transition-[width] duration-200 ease-linear motion-reduce:transition-none max-lg:hidden', activityOpen() && 'max-lg:block lg:w-[22rem]', !activityOpen() && 'lg:w-0')}>
            <div class="vt-rise flex h-full min-h-0 flex-col border-border px-4 pb-4 max-lg:h-[36rem] max-lg:border-t lg:w-[22rem] lg:border-l">
              <RequestActivity class="flex-1" req={req()} comments={comments[params.id] ?? []} me={currentUser()}
                onPost={(b, parent) => postComment(params.id, b, parent)} onEdit={(id, b) => editComment(params.id, id, b)} onDelete={id => deleteComment(params.id, id)} />
            </div>
          </aside>
        </div>
      )}</Show>
    </Page>
  )
}

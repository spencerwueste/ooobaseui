// Pixposa's pager (lettero web/src/components/data-table/data-table-pagination.tsx): a strip under the table with a
// summary on the left, then "Rows per page", "Page X of N" and first / previous / next / last. First and last only
// show on wide screens. Client-only (its rows-per-page picker is the Kobalte Select): import from '@base/ui/pagination'.
import { For, type JSX } from 'solid-js'
import ChevronLeft from 'lucide-solid/icons/chevron-left'
import ChevronRight from 'lucide-solid/icons/chevron-right'
import ChevronsLeft from 'lucide-solid/icons/chevrons-left'
import ChevronsRight from 'lucide-solid/icons/chevrons-right'
import { Select } from './Select'
import { cx } from './cx'

export type PaginationProps = {
  /** Zero-based page index. */
  page: number
  pageSize: number
  /** Rows across all pages (after filtering). */
  total: number
  onPage: (page: number) => void
  /** Changing the size re-slices the set, so callers should go back to page 0 (`pageCount` / `clampPage` help). */
  onPageSize: (size: number) => void
  pageSizeOptions?: number[]
  /** Sits on the left of the strip: a count, a selection summary. */
  summary?: JSX.Element
  class?: string
}

export const pageCount = (total: number, pageSize: number) => Math.max(1, Math.ceil(total / pageSize))
/** Keep a page index inside the range a total allows (after a filter shrinks the set, say). */
export const clampPage = (page: number, total: number, pageSize: number) => Math.min(Math.max(0, page), pageCount(total, pageSize) - 1)

const ICON_BUTTON = 'grid size-8 shrink-0 place-items-center rounded-lg border border-input bg-card text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.05)] outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-45'

export function Pagination(props: PaginationProps) {
  const count = () => pageCount(props.total, props.pageSize)
  const page = () => clampPage(props.page, props.total, props.pageSize)
  const canPrev = () => page() > 0
  const canNext = () => page() < count() - 1
  return (
    <nav aria-label="Pagination" class={cx('flex w-full flex-col-reverse items-center justify-between gap-4 sm:flex-row sm:gap-8', props.class)}>
      <div class="flex flex-1 items-center gap-3 whitespace-nowrap text-sm text-muted-foreground">{props.summary}</div>
      <div class="flex flex-col-reverse items-center gap-4 sm:flex-row sm:gap-6 lg:gap-8">
        <div class="flex items-center gap-2">
          <span aria-hidden="true" class="whitespace-nowrap text-sm font-medium">Rows per page</span>
          <Select value={String(props.pageSize)} onChange={e => props.onPageSize(Number(e.currentTarget.value))} aria-label="Rows per page" class="w-[4.5rem]">
            <For each={props.pageSizeOptions ?? [10, 20, 30, 40, 50]}>{n => <option value={String(n)}>{n}</option>}</For>
          </Select>
        </div>
        <p class="m-0 whitespace-nowrap text-sm font-medium" aria-live="polite">Page {page() + 1} of {count()}</p>
        <div class="flex items-center gap-2">
          <button type="button" aria-label="Go to first page" class={cx(ICON_BUTTON, 'hidden lg:grid')} disabled={!canPrev()} onClick={() => props.onPage(0)}>
            <ChevronsLeft class="size-4" stroke-width={1.75} />
          </button>
          <button type="button" aria-label="Go to previous page" class={ICON_BUTTON} disabled={!canPrev()} onClick={() => props.onPage(page() - 1)}>
            <ChevronLeft class="size-4" stroke-width={1.75} />
          </button>
          <button type="button" aria-label="Go to next page" class={ICON_BUTTON} disabled={!canNext()} onClick={() => props.onPage(page() + 1)}>
            <ChevronRight class="size-4" stroke-width={1.75} />
          </button>
          <button type="button" aria-label="Go to last page" class={cx(ICON_BUTTON, 'hidden lg:grid')} disabled={!canNext()} onClick={() => props.onPage(count() - 1)}>
            <ChevronsRight class="size-4" stroke-width={1.75} />
          </button>
        </div>
      </div>
    </nav>
  )
}

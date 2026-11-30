import { createEffect, createMemo, createSignal, For, on, onCleanup, onMount, Show, splitProps, type JSX } from 'solid-js'
import ChevronRight from 'lucide-solid/icons/chevron-right'
import File from 'lucide-solid/icons/file'
import FileCode from 'lucide-solid/icons/file-code'
import Folder from 'lucide-solid/icons/folder'
import FolderOpen from 'lucide-solid/icons/folder-open'
import { cx } from '../cx'

interface FileTreeItem {
  depth?: number
  expanded?: boolean
  id: string
  kind: 'file' | 'folder'
  name: string
  status?: 'added' | 'deleted' | 'modified'
}

interface FileTreeProps extends Omit<JSX.HTMLAttributes<HTMLElement>, 'onSelect'> {
  defaultSelectedId?: string
  items: FileTreeItem[]
  onSelect?: (id: string) => void
  selectedId?: string
  title?: string
}

interface TreeNode extends FileTreeItem {
  children: TreeNode[]
  changes: number
  parentId?: string
}

const statusCopy = { added: 'A', deleted: 'D', modified: 'M' }
const statusLabel = { added: 'Added', deleted: 'Deleted', modified: 'Modified' }

function buildTree(items: FileTreeItem[]) {
  const roots: TreeNode[] = []
  const stack: TreeNode[] = []
  for (const item of items) {
    const depth = item.depth ?? 0
    stack.length = Math.min(stack.length, depth)
    const parent = stack[depth - 1]
    const node: TreeNode = { ...item, children: [], changes: item.status ? 1 : 0, parentId: parent?.id }
    ;(parent ? parent.children : roots).push(node)
    stack[depth] = node
  }
  const count = (node: TreeNode): number => {
    if (node.kind === 'folder') node.changes = node.children.reduce((sum, child) => sum + count(child), 0)
    return node.changes
  }
  roots.forEach(count)
  return roots
}

function FileTree(props: FileTreeProps) {
  const [l, rest] = splitProps(props, ['class', 'defaultSelectedId', 'items', 'onSelect', 'selectedId', 'title'])
  const title = () => l.title ?? 'Files'
  const tree = createMemo(() => buildTree(l.items))
  const [expanded, setExpanded] = createSignal(new Set(l.items.filter(item => item.kind === 'folder' && item.expanded).map(item => item.id)))
  const [internalSelected, setInternalSelected] = createSignal(l.defaultSelectedId)
  const selected = () => l.selectedId ?? internalSelected()
  const [focusedId, setFocusedId] = createSignal(selected() ?? l.items[0]?.id)
  const refs = new Map<string, HTMLLIElement>()
  const rows = new Map<string, HTMLDivElement>()
  let listRef!: HTMLDivElement
  let indicatorRef!: HTMLSpanElement
  const [hoveredId, setHoveredId] = createSignal<string>()
  const [indicator, setIndicator] = createSignal<{ height: number; top: number }>()
  const totalChanges = () => tree().reduce((sum, node) => sum + node.changes, 0)

  const visible = createMemo(() => {
    const out: TreeNode[] = []
    const walk = (nodes: TreeNode[]) => {
      for (const node of nodes) {
        out.push(node)
        if (node.kind === 'folder' && expanded().has(node.id)) walk(node.children)
      }
    }
    walk(tree())
    return out
  })
  const tabbableId = () => (visible().some(item => item.id === focusedId()) ? focusedId() : visible()[0]?.id)
  const indicatorId = () => hoveredId() ?? selected()

  const measure = () => {
    const id = indicatorId()
    const row = id ? rows.get(id) : undefined
    if (!listRef || !row || !row.isConnected) return setIndicator(undefined)
    const top = row.getBoundingClientRect().top - listRef.getBoundingClientRect().top
    setIndicator({ height: row.offsetHeight, top })
  }

  onMount(() => {
    // After the rows of this pass are in the DOM: follow the hovered/selected row, and re-measure as folders open.
    createEffect(on([indicatorId, expanded, () => l.items], () => queueMicrotask(measure)))
    const observer = new ResizeObserver(() => measure())
    observer.observe(listRef.firstElementChild ?? listRef)
    const frame = requestAnimationFrame(() => indicatorRef.setAttribute('data-ready', 'true'))
    onCleanup(() => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    })
  })

  function toggle(id: string, open?: boolean) {
    setExpanded(current => {
      const next = new Set(current)
      if (open ?? !next.has(id)) next.add(id)
      else next.delete(id)
      return next
    })
  }

  function select(node: TreeNode) {
    if (node.kind === 'folder') return toggle(node.id)
    if (l.selectedId === undefined) setInternalSelected(node.id)
    l.onSelect?.(node.id)
  }

  function focus(id: string | undefined) {
    if (!id) return
    setFocusedId(id)
    refs.get(id)?.focus()
  }

  function onKeyDown(event: KeyboardEvent, node: TreeNode) {
    const list = visible()
    const index = list.findIndex(item => item.id === node.id)
    const open = node.kind === 'folder' && expanded().has(node.id)
    const keys: Record<string, () => void> = {
      ArrowDown: () => focus(list[index + 1]?.id),
      ArrowUp: () => focus(list[index - 1]?.id),
      Home: () => focus(list[0]?.id),
      End: () => focus(list.at(-1)?.id),
      ArrowRight: () => (node.kind !== 'folder' ? undefined : open ? focus(node.children[0]?.id) : toggle(node.id, true)),
      ArrowLeft: () => (open ? toggle(node.id, false) : focus(node.parentId)),
      Enter: () => select(node),
      ' ': () => select(node),
    }
    if (!keys[event.key]) return
    event.preventDefault()
    keys[event.key]()
  }

  function Nodes(p: { nodes: TreeNode[] }): JSX.Element {
    return (
      <For each={p.nodes}>{node => {
        const depth = node.depth ?? 0
        const isFolder = node.kind === 'folder'
        const isOpen = () => isFolder && expanded().has(node.id)
        const isSelected = () => node.id === selected()
        const FileGlyph = /\.tsx?$/.test(node.name) ? FileCode : File
        onCleanup(() => {
          refs.delete(node.id)
          rows.delete(node.id)
        })

        return (
          <li
            aria-expanded={isFolder ? isOpen() : undefined}
            aria-level={depth + 1}
            aria-selected={isFolder ? undefined : isSelected()}
            class="list-none outline-none [&:focus-visible>div]:ring-2 [&:focus-visible>div]:ring-ring/30"
            onFocusOut={event => {
              event.stopPropagation()
              if (!event.currentTarget.closest('[role="tree"]')?.contains(event.relatedTarget as Node | null)) setHoveredId(undefined)
            }}
            onFocusIn={event => {
              event.stopPropagation()
              setFocusedId(node.id)
              if (event.currentTarget.matches(':focus-visible')) setHoveredId(node.id)
            }}
            onKeyDown={event => {
              event.stopPropagation()
              onKeyDown(event, node)
            }}
            ref={element => refs.set(node.id, element)}
            role="treeitem"
            tabIndex={node.id === tabbableId() ? 0 : -1}
          >
            {/* Keyboard input is handled by the treeitem; the row only adds pointer selection. */}
            <div
              class={cx(
                'relative z-10 flex w-full cursor-default items-center gap-1.5 rounded-md py-1.5 pr-2 text-left text-sm transition-[color] duration-150 ease-[ease] hover:text-foreground',
                isSelected() && 'text-foreground',
              )}
              onMouseEnter={() => setHoveredId(node.id)}
              ref={element => rows.set(node.id, element)}
              onClick={() => {
                setFocusedId(node.id)
                select(node)
              }}
              style={{ 'padding-left': `${depth * 16 + 8}px` }}
            >
              <Show
                when={isFolder}
                fallback={
                  <>
                    <span class="w-3.5 shrink-0" />
                    <FileGlyph aria-hidden="true" class="size-4 shrink-0 text-muted-foreground" stroke-width={1.75} />
                  </>
                }
              >
                <ChevronRight
                  aria-hidden="true"
                  stroke-width={1.75}
                  class={cx(
                    'size-3.5 shrink-0 text-muted-foreground transition-[rotate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none',
                    isOpen() && 'rotate-90',
                  )}
                />
                <Show when={isOpen()} fallback={<Folder aria-hidden="true" class="size-4 shrink-0 text-muted-foreground" stroke-width={1.75} />}>
                  <FolderOpen aria-hidden="true" class="size-4 shrink-0 text-muted-foreground" stroke-width={1.75} />
                </Show>
              </Show>
              <span class="min-w-0 flex-1 truncate">{node.name}</span>
              <Show
                when={node.status}
                fallback={
                  <Show when={isFolder && node.changes > 0 && !isOpen()}>
                    <span class="text-[10px] font-medium tabular-nums">
                      {node.changes}
                      <span class="sr-only"> changes</span>
                    </span>
                  </Show>
                }
              >{status => (
                <span
                  class={cx(
                    'text-[10px] font-medium',
                    status() === 'added' && 'text-emerald-600',
                    status() === 'deleted' && 'text-destructive',
                    status() === 'modified' && 'text-amber-600',
                  )}
                >
                  <span aria-hidden="true">{statusCopy[status()]}</span>
                  <span class="sr-only">{statusLabel[status()]}</span>
                </span>
              )}</Show>
            </div>
            <Show when={isOpen()}>
              <div class="rich-reveal">
                {/* role="group" is the ARIA tree pattern for nested items. */}
                <ul class="m-0 list-none space-y-0.5 p-0 pt-0.5" role="group">
                  <Nodes nodes={node.children} />
                </ul>
              </div>
            </Show>
          </li>
        )
      }}</For>
    )
  }

  return (
    <section
      data-slot="file-tree"
      {...rest}
      class={cx('rounded-[16px] bg-card p-2 font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card', l.class)}
    >
      <header class="flex items-center gap-2 px-2 py-1.5">
        <h3 class="m-0 card-heading text-muted-foreground">{title()}</h3>
        <Show when={totalChanges() > 0}>
          <span class="ml-auto text-xs leading-5 tabular-nums">
            {totalChanges()} {totalChanges() === 1 ? 'change' : 'changes'}
          </span>
        </Show>
      </header>
      <div class="relative mt-1" onMouseLeave={() => setHoveredId(undefined)} ref={listRef}>
        <ul aria-label={title()} class="m-0 list-none space-y-0.5 p-0" role="tree">
          <Nodes nodes={tree()} />
        </ul>
        <span
          aria-hidden="true"
          class="pointer-events-none absolute inset-x-0 top-0 z-0 rounded-md bg-[color-mix(in_oklch,var(--foreground)_7%,transparent)] data-[ready=true]:transition-[top,height,opacity] data-[ready=true]:duration-[220ms] data-[ready=true]:ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:data-[ready=true]:transition-opacity"
          ref={indicatorRef}
          style={{
            height: `${indicator()?.height ?? 0}px`,
            opacity: indicator() ? 1 : 0,
            top: `${indicator()?.top ?? 0}px`,
          }}
        />
      </div>
    </section>
  )
}

export { FileTree }
export type { FileTreeItem, FileTreeProps }

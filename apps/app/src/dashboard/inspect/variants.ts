// The parts of the current page that come in levels (RequestHeader, RequestDetails, RequestNotes, …). A page registers
// them with useVariants while it is mounted, and the Variants pill beside Inspect lists them so you can switch any part
// to any level without a row of switches in the page's own header.
import { createSignal, onCleanup } from 'solid-js'

export type VariantPart = {
  label: string
  levels: readonly { name: string; adds: string }[]
  value: () => number
  set: (n: number) => void
}

const [parts, setParts] = createSignal<VariantPart[]>([])
export { parts as variantParts }

/** Call from a page component: its parts show in the Variants menu until the page unmounts. */
export function useVariants(list: VariantPart[]) {
  setParts(list)
  onCleanup(() => setParts(p => (p === list ? [] : p)))
}

// Shared between the Ask pop-up (AskLayer.tsx) and the Assistant page: whether point mode is switched on, and a
// conversation the pop-up hands over when you choose "Open in Assistant".
import { createSignal } from 'solid-js'

export type AskTurn = { q: string; a: string }
export type AskHandoff = { context: string[]; turns: AskTurn[] }

/** Point mode, switched on with the Ask pill or ⌥A (holding ⌥ turns it on only while held). */
export const [askMode, setAskMode] = createSignal(false)

let pending: AskHandoff | undefined
export const handOff = (h: AskHandoff) => { pending = h }
/** The conversation waiting for the Assistant page, once: taking it clears it. */
export const takeHandoff = () => { const h = pending; pending = undefined; return h }

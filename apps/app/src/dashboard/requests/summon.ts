// "See it here" from a requests gallery: the page opens with ?show=<Name>, drops the parameter (so reload or Back
// doesn't repeat it), then scrolls to whatever on the page is tagged data-component="… Name …" and rings it briefly.
// The page's parts render once the requests have loaded, so it looks for them for a few seconds before giving up.
import { onMount } from 'solid-js'
import { useSearchParams } from '@solidjs/router'
import { squash } from '../../gallery'


export function useSummon(opts: { names: string[]; extra?: (name: string) => Record<string, string | undefined> | undefined }) {
  const [params, setParams] = useSearchParams<{ show?: string }>()
  onMount(() => {
    const asked = params.show
    if (!asked) return
    const name = opts.names.find(n => squash(n) === squash(asked))
    setParams({ show: undefined, ...(name ? opts.extra?.(name) : undefined) }, { replace: true })
    if (!name) return
    let tries = 0
    const find = () => {
      const els = [...document.querySelectorAll<HTMLElement>('[data-component]')].filter(el => el.dataset.component!.split(' ').includes(name))
      if (!els.length) { if (++tries < 50) setTimeout(find, 100); return }
      els[0].scrollIntoView({ block: 'center', behavior: 'smooth' })
      for (const el of els) {
        el.classList.remove('summoned')
        void el.offsetWidth
        el.classList.add('summoned')
        setTimeout(() => el.classList.remove('summoned'), 2600)
      }
    }
    find()
  })
}

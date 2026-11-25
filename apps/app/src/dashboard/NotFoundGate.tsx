// Used by the 404 page: an /app/* address the build didn't prerender (a record created in the browser, a new route)
// still opens the dashboard, which shows its own "not found" state if needed. Anything else gets a plain message.
import { Show } from 'solid-js'
import { ButtonLink, Empty } from '@base/ui'
import App from './App'

export default function NotFoundGate() {
  return (
    <Show when={location.pathname.startsWith('/app')} fallback={
      <div class="grid min-h-full place-items-center bg-card">
        <Empty text="There's no page at this address."><ButtonLink href="/app">Open the dashboard</ButtonLink></Empty>
      </div>}>
      <App />
    </Show>
  )
}

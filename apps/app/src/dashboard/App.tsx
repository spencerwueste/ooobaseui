// The dashboard SPA, mounted by src/pages/app/[...path].astro under /app.
import { lazy } from 'solid-js'
import { Route, Router } from '@solidjs/router'
import { Empty, buttonClass } from '@base/ui'
import { Shell } from './components/Shell'
import { Page } from './components/Page'

const Overview = lazy(() => import('./routes/Overview'))
const Requests = lazy(() => import('./routes/Requests'))
const RequestDetail = lazy(() => import('./routes/RequestDetail'))
const Reports = lazy(() => import('./routes/Reports'))
const Team = lazy(() => import('./routes/Team'))
const Settings = lazy(() => import('./routes/Settings'))

const NotFound = () => (
  <Page crumbs={[{ label: 'Not found' }]}>
    <Empty text="There's no page here."><a href="/app" class={buttonClass('outline')}>Back to overview</a></Empty>
  </Page>
)

export default function App() {
  return (
    <Router base="/app" root={Shell}>
      <Route path="/" component={Overview} />
      <Route path="/requests" component={Requests} />
      <Route path="/requests/:id" component={RequestDetail} />
      <Route path="/reports" component={Reports} />
      <Route path="/team" component={Team} />
      <Route path="/settings" component={Settings} />
      <Route path="*" component={NotFound} />
    </Router>
  )
}

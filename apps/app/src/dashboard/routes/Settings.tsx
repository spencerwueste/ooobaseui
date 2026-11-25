import { createSignal, Show } from 'solid-js'
import { Button, Input, Row, Section, Segmented, Switch } from '@base/ui'
import { Select } from '@base/ui/select'
import { SITE } from '@base/config'
import { Page } from '../components/Page'

/** A settings page in the kit's Row layout. Nothing is saved: the values live in this page until reload. */
export default function Settings() {
  const [name, setName] = createSignal(`${SITE.name} Demo`)
  const [zone, setZone] = createSignal('America/Los_Angeles')
  const [digest, setDigest] = createSignal(true)
  const [overdue, setOverdue] = createSignal(true)
  const [density, setDensity] = createSignal<'comfortable' | 'compact'>('comfortable')
  const [saved, setSaved] = createSignal(false)
  const save = () => { setSaved(true); setTimeout(() => setSaved(false), 2000) }
  return (
    <Page crumbs={[{ label: 'Settings' }]}
      actions={<><Show when={saved()}><span role="status" class="text-xs text-success">Saved</span></Show><Button variant="primary" onClick={save}>Save changes</Button></>}>
      <div class="mx-auto max-w-3xl">
        <Section title="Workspace">
          <Row label="Workspace name" hint="Shown in the sidebar and on emails.">
            <Input value={name()} onInput={e => setName(e.currentTarget.value)} />
          </Row>
          <Row label="Time zone" hint="Due dates and the daily digest use this zone.">
            <Select value={zone()} onChange={e => setZone(e.currentTarget.value)} aria-label="Time zone">
              <option value="America/Los_Angeles">Pacific (Los Angeles)</option>
              <option value="America/New_York">Eastern (New York)</option>
              <option value="Europe/London">London</option>
              <option value="Asia/Tokyo">Tokyo</option>
            </Select>
          </Row>
        </Section>
        <Section title="Notifications">
          <Row label="Daily digest" hint="One email each morning with what is due.">
            <Switch checked={digest()} onChange={setDigest} label={digest() ? 'On' : 'Off'} />
          </Row>
          <Row label="Overdue alerts" hint="Tell the owner when a request passes its due date.">
            <Switch checked={overdue()} onChange={setOverdue} label={overdue() ? 'On' : 'Off'} />
          </Row>
        </Section>
        <Section title="Appearance">
          <Row label="Table density">
            <Segmented label="Table density" value={density()} onChange={setDensity} options={[{ value: 'comfortable', label: 'Comfortable' }, { value: 'compact', label: 'Compact' }]} />
          </Row>
        </Section>
      </div>
    </Page>
  )
}

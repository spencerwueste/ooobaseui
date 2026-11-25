import { Blobatar } from '@blobatar/solid'
import { createGaze } from '@blobatar/solid/gaze'
import 'blobatar/motion.css'
import 'blobatar/gaze.css'
import { cx } from './cx'

/** A person's picture: a generated blobatar, so the same name is always the same creature. Decorative: write the
 *  name beside it. Client-only (it animates and follows the pointer). */
export function Avatar(props: { name: string; class?: string }) {
  const eyes = createGaze({ travel: 3, target: 'pointer' })
  return <Blobatar ref={eyes} name={props.name} animate="always" aria-hidden="true" class={cx('size-10 shrink-0', props.class)} />
}

import { splitProps, type JSX } from 'solid-js'
import { cx } from './cx'

export type ButtonVariant = 'primary' | 'outline' | 'ghost' | 'danger'
const VARIANT: Record<ButtonVariant, string> = {
  // Its colours come from the theme's button style (.btn-primary in packages/styles/themes.css).
  primary: 'btn-primary',
  outline: 'bg-card text-foreground border-input shadow-[0_1px_2px_rgb(0_0_0/0.05)] hover:bg-secondary',
  ghost: 'bg-transparent text-muted-foreground border-transparent hover:bg-accent hover:text-foreground',
  danger: 'bg-card text-destructive border-input hover:bg-subtle',
}
const SIZE = { sm: 'h-7 px-2.5 text-xs', md: 'h-8 px-3 text-[0.8125rem]', lg: 'h-11 px-5 text-[0.9375rem]' }

export const buttonClass = (variant: ButtonVariant = 'outline', size: keyof typeof SIZE = 'md', extra?: string) =>
  cx('btn inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border font-medium no-underline transition-colors disabled:opacity-45 disabled:pointer-events-none', SIZE[size], VARIANT[variant], extra)

export function Button(props: JSX.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: keyof typeof SIZE }) {
  const [l, rest] = splitProps(props, ['variant', 'size', 'class'])
  return <button type="button" {...rest} class={buttonClass(l.variant, l.size, l.class)} />
}

/** A link that looks like a button (use for navigation, so it stays a real <a>). */
export function ButtonLink(props: JSX.AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: ButtonVariant; size?: keyof typeof SIZE }) {
  const [l, rest] = splitProps(props, ['variant', 'size', 'class'])
  return <a {...rest} class={buttonClass(l.variant, l.size, l.class)} />
}

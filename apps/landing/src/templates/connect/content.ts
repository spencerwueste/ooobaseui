// Copy for the "Connect" landing template. Every word on the page comes from here, so a new product only edits this file.

export const brand = {
  name: 'base',
  product: 'connect',
}

export const nav = {
  links: [
    { label: 'Features', menu: true },
    { label: 'Learn', menu: true },
    { label: 'Explore' },
    { label: 'Company', menu: true },
    { label: 'Developers', menu: true },
    { label: 'Support' },
  ],
  cta: 'Get started',
}

export const hero = {
  before: 'The sign-in solution designed to',
  after: 'at scale',
  primary: 'Get started',
  secondary: 'Contact us',
}

export const demo = {
  heading: 'Deliver seamless sign-ins and approvals with the free Base Connect SDK',
}

/** Each line reads `before`, a rolling number, `after`. The number rolls from zeros up to `value` when it scrolls in. */
export const stats = [
  { before: '', prefix: '', value: '20', suffix: 'M', after: 'Base users', underline: false },
  { before: 'holding', prefix: '$', value: '14', suffix: 'B', after: 'in assets', underline: true },
]

export const features = {
  heading: ['Consumer-grade UX.', 'Enterprise-grade security.'],
  cards: [
    { title: 'Seamless experience', body: 'Instant login with Google or Apple and secure invisible accounts', art: 'login' },
    { title: 'No cost or fees', body: 'Base Connect is completely free to implement and use', art: 'free' },
    { title: 'Secure and scalable', body: 'Billions of actions secured by hardware enclaves and policy controls', art: 'secure' },
  ],
}

export const closer = {
  heading: 'Take a closer look',
  body: 'Get started or dive into the documentation to learn more.',
  primary: 'Get started',
  secondary: 'Read the docs',
}

/** Placeholder customers: swap in real logos (80×80) and names. */
export const customers = [
  { name: 'Lumen', hue: 255 }, { name: 'Orbitly', hue: 190 }, { name: 'Nimbus', hue: 20 }, { name: 'Fernway', hue: 140 },
  { name: 'Quillo', hue: 300 }, { name: 'Havenly', hue: 45 }, { name: 'Sable', hue: 225 }, { name: 'Tidal', hue: 175 },
  { name: 'Kitefly', hue: 340 }, { name: 'Mosaic', hue: 85 }, { name: 'Emberly', hue: 10 }, { name: 'Atlas', hue: 265 },
  { name: 'Northstar', hue: 205 }, { name: 'Pebble', hue: 30 }, { name: 'Ripple', hue: 160 }, { name: 'Vantage', hue: 280 },
]

export const faq = [
  {
    q: 'What is Base Connect?',
    a: ['Base Connect lets your users sign in with Google, Apple, or the Base extension and instantly receive a secure account your app can use. Users can sign in instantly with Google or Apple—no install required. If they already use the Base extension, they can connect with that too.', 'Learn more about Base Connect in our <a href="#">developer docs</a>.'],
  },
  {
    q: 'How much does Base Connect cost?',
    a: ['There’s no cost to use Base Connect. Base provides authentication, embedded accounts, and signing infrastructure at no charge to developers.'],
  },
  {
    q: 'How does Base Connect keep accounts secure?',
    a: ['Base Connect creates an account that only the user can authorize. Keys never pass through your app or backend and never appear in plaintext. Every action is authenticated by the user and checked against built-in protections like spending limits and app-level permissions.'],
  },
  {
    q: 'Which authentication methods does Base Connect support?',
    a: ['Social login: users sign in with Google or Apple and your app receives an account that’s ready to use immediately.', 'Extension login: users connect with the Base extension, and all approvals happen there.', 'Your app can support one or both depending on your needs.'],
  },
  {
    q: 'Do I need to handle keys myself?',
    a: ['No. Keys are never exposed to your app, your backend, or your infrastructure. Base Connect handles signing behind the scenes, and your app simply requests signatures through the SDK.'],
  },
  {
    q: 'What does integration look like for my app?',
    a: ['Register your app in the Base portal, verify your domain, install the SDK (React, Browser, or React Native), then trigger the Connect flow and start using the account it returns.'],
  },
]

export const finalCta = {
  heading: 'Start building now',
  body: 'Connect with 20M+ ready-to-go users',
  cta: 'Get started',
}

export const footer = {
  newsletter: { placeholder: 'Enter your email', body: 'Sign up for our newsletter and join the growing Base community.', cta: 'Sign up' },
  columns: [
    { title: 'Product', links: ['Download', 'Security', 'Support'] },
    { title: 'Resources', links: ['Explore', 'Learn', 'Blog', 'Docs'] },
    { title: 'Company', links: ['About', 'Careers', 'Press Kit'] },
    { title: 'Socials', links: ['X.com', 'LinkedIn', 'Instagram', 'YouTube'] },
  ],
  status: 'Operational',
  legal: ['Terms', 'Privacy', 'Cookie Preferences'],
}

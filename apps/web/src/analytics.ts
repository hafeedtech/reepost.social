// Audience measurement with Umami, added to the page by `vite.config.ts`. The
// tracker comes from a self-hosted instance (`TRACKER`) and sends what it
// measures back to it. It sets no cookie and writes nothing in the browser.
//
// It sends one page view, once the page has loaded: the site is a single
// page, and nothing in it changes the address.
//
// `data-domains` limits the measurement to the production site: elsewhere
// (`vite dev`, `vite preview`, the host's preview addresses) the script is
// still downloaded, but it sends nothing.

const TRACKER = 'https://umami-cloud-free.fly.dev/script.js'
const WEBSITE_ID = 'cc1107b0-394b-4202-a3e8-82572981588a'
const PRODUCTION_HOST = 'reepost.social'

// A tag for Vite to add to `index.html` (the shape its `transformIndexHtml`
// hook returns).
export type AnalyticsTag = {
  readonly tag: 'script'
  readonly attrs: Readonly<Record<string, string | boolean>>
  readonly injectTo: 'body'
}

// The tracker goes last in the body, after the app's own script: the browser
// runs deferred scripts in order, each one waiting for those before it, so
// the app never waits for the measurement server, which sleeps when nobody
// visits and takes a moment to wake up.
export const ANALYTICS_TAGS: ReadonlyArray<AnalyticsTag> = [
  {
    tag: 'script',
    attrs: {
      defer: true,
      src: TRACKER,
      'data-website-id': WEBSITE_ID,
      'data-domains': PRODUCTION_HOST,
    },
    injectTo: 'body',
  },
]

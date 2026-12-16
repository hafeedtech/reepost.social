import { assert, describe, test } from '@effect/vitest'

import { ANALYTICS_TAGS } from './analytics'

describe('the tracker tag', () => {
  const [tracker] = ANALYTICS_TAGS

  test('is the only tag, and comes after the app', () => {
    assert.strictEqual(ANALYTICS_TAGS.length, 1)
    assert.strictEqual(tracker?.injectTo, 'body')
  })

  test('is the self-hosted tracker, limited to the production site', () => {
    assert.deepStrictEqual(tracker?.attrs, {
      defer: true,
      src: 'https://umami-cloud-free.fly.dev/script.js',
      'data-website-id': 'cc1107b0-394b-4202-a3e8-82572981588a',
      'data-domains': 'reepost.social',
    })
  })
})

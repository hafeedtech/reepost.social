import { Effect, Layer } from 'effect'
import { KeyValueStore } from 'effect/persistence'
import { HtmlLocator, HtmlPlay } from 'effect/ui/html/testing'
import { Locator, TestHost } from 'effect/ui/testing'

import { assert, layer } from '@effect/vitest'

import { App } from './main'
import {
  LOCALE_STORAGE_KEY,
  MOTION_STORAGE_KEY,
  THEME_STORAGE_KEY,
  loadPreferences,
} from './preferences'

const button = (name: string) => HtmlLocator.role('button', { name })

const storePreferences = (locale: string, theme: string, motion: string) =>
  Effect.gen(function* () {
    const store = yield* KeyValueStore.KeyValueStore
    yield* store.set(LOCALE_STORAGE_KEY, locale)
    yield* store.set(THEME_STORAGE_KEY, theme)
    yield* store.set(MOTION_STORAGE_KEY, motion)
  })

// NOTE: what the entry module provides, with an in-memory store in place of
// localStorage. The root's props come from the saved preferences, as in the
// browser.
layer(KeyValueStore.layerMemory.pipe(Layer.provideMerge(TestHost.layer())), {
  buildPerTest: true,
})('App', it => {
  it.effect('mounts the home view in the saved language', () =>
    Effect.gen(function* () {
      yield* storePreferences('fr', 'dark', 'playing')
      const play = yield* HtmlPlay.make(App, loadPreferences)
      assert.strictEqual(play.root.head().title, 'reepost.social — bientôt')
      yield* play
        .expect(HtmlLocator.role('heading', { name: 'reepost.social' }))
        .toExist()
      yield* play
        .expect(
          HtmlLocator.role('progressbar', { name: 'Développement en cours' }),
        )
        .toExist()
      yield* play
        .expect(
          Locator.text('Propulsé par l’AT Protocol · ©\u00a0reepost.social'),
        )
        .toExist()
      yield* play.expect(button('FR')).toHaveAttribute('aria-pressed', 'true')
      yield* play.expect(button('Passer en mode clair')).toExist()
      yield* play.expect(button('Mettre en pause les animations')).toExist()
      yield* play
        .expect(HtmlLocator.role('main'))
        .toHaveAttribute('data-motion', 'playing')
    }),
  )

  it.effect('restores every saved choice, in English', () =>
    Effect.gen(function* () {
      yield* storePreferences('en', 'light', 'paused')
      const play = yield* HtmlPlay.make(App, loadPreferences)
      assert.strictEqual(play.root.head().title, 'reepost.social — coming soon')
      yield* play.expect(button('EN')).toHaveAttribute('aria-pressed', 'true')
      yield* play.expect(button('Switch to dark mode')).toExist()
      yield* play.expect(button('Play animations')).toExist()
      yield* play
        .expect(HtmlLocator.role('main'))
        .toHaveAttribute('data-motion', 'paused')
    }),
  )

  it.effect('saves a new choice and syncs the document', () =>
    Effect.gen(function* () {
      yield* storePreferences('fr', 'dark', 'playing')
      const store = yield* KeyValueStore.KeyValueStore
      const play = yield* HtmlPlay.make(App, loadPreferences)
      yield* play.click(button('Passer en mode clair'))
      yield* play.click(button('EN'))
      yield* play.expect(button('Switch to dark mode')).toExist()
      assert.strictEqual(play.root.head().title, 'reepost.social — coming soon')
      assert.strictEqual(yield* store.get(LOCALE_STORAGE_KEY), 'en')
      assert.strictEqual(yield* store.get(THEME_STORAGE_KEY), 'light')
      assert.strictEqual(yield* store.get(MOTION_STORAGE_KEY), 'playing')
      assert.strictEqual(document.documentElement.lang, 'en')
      assert.strictEqual(document.documentElement.dataset['theme'], 'light')
    }),
  )
})

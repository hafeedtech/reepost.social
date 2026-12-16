import { Effect } from 'effect'
import { Component } from 'effect/ui'
import { HtmlLocator, HtmlScene } from 'effect/ui/html/testing'

import { describe, it } from '@effect/vitest'

import { SavePreferences, SettleAnimations, SyncDocument } from './command'
import { App, AppMessage, type AppModel, Playback, Volume } from './main'
import { Locale, Motion, type Preferences, Theme } from './preferences'

const preferences: Preferences = {
  locale: Locale.Fr(),
  theme: Theme.Dark(),
  motion: Motion.Playing(),
}

const frenchDarkModel: AppModel = {
  volume: Volume.Calm(),
  locale: Locale.Fr(),
  theme: Theme.Dark(),
  playback: Playback.Running(),
}

const button = (name: string) => HtmlLocator.role('button', { name })

describe('view', () => {
  it.effect('renders the splash', () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(App, preferences)
      s.given(frenchDarkModel)
        .expect(HtmlLocator.role('heading', { name: 'reepost.social' }))
        .toExist()
        .expect(HtmlLocator.role('progressbar'))
        .toExist()
    }),
  )

  it.effect('clicking the megaphone presses it', () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(App, preferences)
      s.given(frenchDarkModel)
        .expect(button('Monter le son du mégaphone'))
        .toHaveAttribute('aria-pressed', 'false')
        .click(button('Monter le son du mégaphone'))
        .expect(button('Monter le son du mégaphone'))
        .toHaveAttribute('aria-pressed', 'true')
    }),
  )

  it.effect('choosing EN translates the page', () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(App, preferences)
      s.given(frenchDarkModel)
        .expect(button('FR'))
        .toHaveAttribute('aria-pressed', 'true')
        .click(button('EN'))
        .resolve(SavePreferences, Component.noop)
        .resolve(SyncDocument, undefined)
        .expect(button('EN'))
        .toHaveAttribute('aria-pressed', 'true')
        .expect(button('Turn up the megaphone'))
        .toExist()
        .expect(
          HtmlLocator.role('progressbar', { name: 'Development in progress' }),
        )
        .toExist()
    }),
  )

  it.effect('the footer links to the source code, in the chosen language', () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(App, preferences)
      s.given(frenchDarkModel)
        .expect(HtmlLocator.role('link', { name: 'Code source' }))
        .toHaveAttribute('href', 'https://github.com/hafeedtech/reepost.social')
        .click(button('EN'))
        .resolve(SavePreferences, Component.noop)
        .resolve(SyncDocument, undefined)
        .expect(HtmlLocator.role('link', { name: 'Source code' }))
        .toHaveAttribute('href', 'https://github.com/hafeedtech/reepost.social')
    }),
  )

  it.effect('the theme toggle offers the opposite mode', () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(App, preferences)
      s.given(frenchDarkModel)
        .click(button('Passer en mode clair'))
        .resolve(SavePreferences, Component.noop)
        .resolve(SyncDocument, undefined)
        .expect(button('Passer en mode sombre'))
        .toExist()
    }),
  )

  it.effect(
    'the pause button stops the animations and offers to resume them',
    () =>
      Effect.gen(function* () {
        const s = yield* HtmlScene.make(App, preferences)
        s.given(frenchDarkModel)
          .click(button('Mettre en pause les animations'))
          .resolve(SavePreferences, Component.noop)
          .expect(button('Reprendre les animations'))
          .toExist()
          .expect(HtmlLocator.role('main'))
          .toHaveAttribute('data-motion', 'settling')
          .resolve(SettleAnimations, AppMessage.CompletedSettleAnimations())
          .expect(HtmlLocator.role('main'))
          .toHaveAttribute('data-motion', 'paused')
      }),
  )
})

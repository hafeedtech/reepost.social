import { Effect } from 'effect'
import { Component } from 'effect/ui'
import { Story } from 'effect/ui/testing'

import { assert, describe, it } from '@effect/vitest'

import {
  ResumeAnimations,
  SavePreferences,
  SettleAnimations,
  SyncDocument,
} from './command'
import { App, AppMessage, type AppModel, Playback, Volume } from './main'
import { Locale, Motion, type Preferences, Theme } from './preferences'

const preferences: Preferences = {
  locale: Locale.Fr(),
  theme: Theme.Dark(),
  motion: Motion.Playing(),
}

const calmModel: AppModel = {
  volume: Volume.Calm(),
  locale: Locale.Fr(),
  theme: Theme.Dark(),
  playback: Playback.Running(),
}

describe('update', () => {
  it.effect('ClickedMegaphone turns the volume up', () =>
    Effect.gen(function* () {
      const s = yield* Story.make(App, preferences)
      s.given(calmModel).send(AppMessage.ClickedMegaphone()).expectNone()
      assert.strictEqual(s.model.volume._tag, 'Loud')
    }),
  )

  it.effect('ClickedMegaphone twice turns it back down', () =>
    Effect.gen(function* () {
      const s = yield* Story.make(App, preferences)
      s.given(calmModel)
        .send(AppMessage.ClickedMegaphone())
        .send(AppMessage.ClickedMegaphone())
      assert.strictEqual(s.model.volume._tag, 'Calm')
    }),
  )

  it.effect(
    'SelectedLocale switches the language, saves it and syncs the page',
    () =>
      Effect.gen(function* () {
        const s = yield* Story.make(App, preferences)
        s.given(calmModel).send(
          AppMessage.SelectedLocale({ locale: Locale.En() }),
        )
        assert.strictEqual(s.model.locale._tag, 'En')
        s.expectExact(SavePreferences, SyncDocument)
          .resolve(SavePreferences, Component.noop)
          .resolve(SyncDocument, undefined)
          .expectNone()
      }),
  )

  it.effect('ClickedThemeToggle flips between dark and light', () =>
    Effect.gen(function* () {
      const s = yield* Story.make(App, preferences)
      s.given(calmModel).send(AppMessage.ClickedThemeToggle())
      assert.strictEqual(s.model.theme._tag, 'Light')
      s.expectExact(SavePreferences, SyncDocument)
        .resolve(SavePreferences, Component.noop)
        .resolve(SyncDocument, undefined)
        .send(AppMessage.ClickedThemeToggle())
      assert.strictEqual(s.model.theme._tag, 'Dark')
      s.resolve(SavePreferences, Component.noop).resolve(
        SyncDocument,
        undefined,
      )
    }),
  )

  it.effect('pausing lets the animations settle, then stops them', () =>
    Effect.gen(function* () {
      const s = yield* Story.make(App, preferences)
      s.given(calmModel).send(AppMessage.ClickedMotionToggle())
      assert.strictEqual(s.model.playback._tag, 'Settling')
      s.expectExact(SavePreferences, SettleAnimations)
        .resolve(SavePreferences, Component.noop)
        .resolve(SettleAnimations, AppMessage.CompletedSettleAnimations())
      assert.strictEqual(s.model.playback._tag, 'Stopped')
      s.send(AppMessage.ClickedMotionToggle())
      assert.strictEqual(s.model.playback._tag, 'Running')
      s.expectExact(SavePreferences, ResumeAnimations)
        .resolve(SavePreferences, Component.noop)
        .resolve(ResumeAnimations, undefined)
    }),
  )

  it.effect('resuming while settling keeps the animations running', () =>
    Effect.gen(function* () {
      const s = yield* Story.make(App, preferences)
      s.given({ ...calmModel, playback: Playback.Settling() }).send(
        AppMessage.ClickedMotionToggle(),
      )
      assert.strictEqual(s.model.playback._tag, 'Running')
      s.resolve(SavePreferences, Component.noop)
        .resolve(ResumeAnimations, undefined)
        .send(AppMessage.CompletedSettleAnimations())
      assert.strictEqual(s.model.playback._tag, 'Running')
      s.expectExact(ResumeAnimations).resolve(ResumeAnimations, undefined)
    }),
  )
})

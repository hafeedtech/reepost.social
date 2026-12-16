import { Schema } from 'effect'
import { Command, Component, Head, UiSchema } from 'effect/ui'
import { Html } from 'effect/ui/html'

import {
  ResumeAnimations,
  SavePreferences,
  SettleAnimations,
  Splash,
  SyncDocument,
} from './command'
import { type Translation, translate } from './i18n'
import { logo } from './logo'
import { AppMessage } from './message'
import {
  Locale,
  Motion,
  Preferences,
  Theme,
  localeCode,
  motionCode,
  themeCode,
} from './preferences'

export { AppMessage } from './message'

// MODEL

export const Volume = UiSchema.TaggedEnum({
  Calm: {},
  Loud: {},
})
export type Volume = typeof Volume.Type

// NOTE: Settling means a pause was asked for and the animations are running
// to their rest pose before stopping.
export const Playback = UiSchema.TaggedEnum({
  Running: {},
  Settling: {},
  Stopped: {},
})
export type Playback = typeof Playback.Type

export const AppModel = Schema.Struct({
  volume: Volume,
  locale: Locale,
  theme: Theme,
  playback: Playback,
})
export type AppModel = typeof AppModel.Type

// UPDATE

const toggledVolume = (volume: Volume): Volume =>
  Volume.match(volume, {
    Calm: () => Volume.Loud(),
    Loud: () => Volume.Calm(),
  })

const toggledTheme = (theme: Theme): Theme =>
  Theme.match(theme, {
    Light: () => Theme.Dark(),
    Dark: () => Theme.Light(),
  })

const playbackMotion = (playback: Playback): Motion =>
  Playback.match(playback, {
    Running: () => Motion.Playing(),
    Settling: () => Motion.Paused(),
    Stopped: () => Motion.Paused(),
  })

const syncDocument = (model: AppModel) =>
  SyncDocument.make({
    locale: localeCode(model.locale),
    theme: themeCode(model.theme),
    description: translate(model.locale).description,
  }).pipe(Command.asNoop)

const savePreferences = (model: AppModel) =>
  SavePreferences.make({
    locale: localeCode(model.locale),
    theme: themeCode(model.theme),
    motion: motionCode(playbackMotion(model.playback)),
  })

const resumeAnimations = () => ResumeAnimations.make().pipe(Command.asNoop)

// INIT

const initialModel = (preferences: Preferences): AppModel => ({
  volume: Volume.Calm(),
  locale: preferences.locale,
  theme: preferences.theme,
  playback: Motion.match(preferences.motion, {
    Playing: () => Playback.Running(),
    Paused: () => Playback.Stopped(),
  }),
})

// VIEW

const LOCALES: ReadonlyArray<Readonly<{ locale: Locale; label: string }>> = [
  { locale: Locale.Fr(), label: 'FR' },
  { locale: Locale.En(), label: 'EN' },
]

const localeSwitch = (h: Html.H<AppMessage>, current: Locale, t: Translation) =>
  h.div
    .class('segmented')
    .attr('role', 'group')
    .attr('aria-label', t.languageLabel)
    .children(
      LOCALES.map(({ locale, label }) =>
        h.button
          .attr('type', 'button')
          .class('segmented__option')
          .attr('lang', localeCode(locale))
          .attr('aria-pressed', current._tag === locale._tag ? 'true' : 'false')
          .on('click', AppMessage.SelectedLocale({ locale }))
          .children(label),
      ),
    )

const SUN_PATH =
  'M12 3v1.5M12 19.5V21M4.6 4.6l1.1 1.1M18.3 18.3l1.1 1.1M3 12h1.5M19.5 12H21M4.6 19.4l1.1-1.1M18.3 5.7l1.1-1.1M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z'
const MOON_PATH = 'M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z'

const icon = <M>(h: Html.H<M>, d: string) =>
  h.svg
    .class('icon')
    .attrs({
      xmlns: 'http://www.w3.org/2000/svg',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '1.8',
      'aria-hidden': 'true',
    })
    .children(
      h.path.attrs({
        d,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      }),
    )

const themeToggle = (h: Html.H<AppMessage>, theme: Theme, t: Translation) =>
  h.button
    .attr('type', 'button')
    .class('icon-button')
    .attr(
      'aria-label',
      Theme.match(theme, {
        Light: () => t.switchToDark,
        Dark: () => t.switchToLight,
      }),
    )
    .on('click', AppMessage.ClickedThemeToggle())
    .children(
      Theme.match(theme, {
        Light: () => icon(h, MOON_PATH),
        Dark: () => icon(h, SUN_PATH),
      }),
    )

const PAUSE_PATH = 'M9 6v12M15 6v12'
const PLAY_PATH = 'M8 5.5v13l10.5-6.5L8 5.5Z'

const motionToggle = (
  h: Html.H<AppMessage>,
  playback: Playback,
  t: Translation,
) => {
  const isRunning = Playback.match(playback, {
    Running: () => true,
    Settling: () => false,
    Stopped: () => false,
  })
  return h.button
    .attr('type', 'button')
    .class('motion-toggle')
    .attr('aria-label', isRunning ? t.pauseAnimations : t.playAnimations)
    .on('click', AppMessage.ClickedMotionToggle())
    .children(
      icon(h, isRunning ? PAUSE_PATH : PLAY_PATH),
      h.span
        .class('motion-toggle__label')
        .attr('aria-hidden', 'true')
        .children(isRunning ? t.pauseShort : t.playShort),
    )
}

const toolbar = (h: Html.H<AppMessage>, model: AppModel, t: Translation) =>
  h.div
    .class('toolbar')
    .children(localeSwitch(h, model.locale, t), themeToggle(h, model.theme, t))

const megaphoneButton = (
  h: Html.H<AppMessage>,
  volume: Volume,
  t: Translation,
) =>
  h.button
    .attr('type', 'button')
    .class('megaphone')
    .attr(
      'data-volume',
      Volume.match(volume, { Calm: () => 'calm', Loud: () => 'loud' }),
    )
    .attr(
      'aria-pressed',
      `${Volume.match(volume, { Calm: () => false, Loud: () => true })}`,
    )
    .attr('aria-label', t.megaphoneLabel)
    .on('click', AppMessage.ClickedMegaphone())
    .children(logo(h))

const lockup = (h: Html.H<AppMessage>, volume: Volume, t: Translation) =>
  h.div
    .class('lockup')
    .children(
      h.h1
        .class('wordmark reveal reveal--1')
        .children(
          h.span.class('wordmark__base').children('reepost'),
          h.span.class('wordmark__accent').children('.social'),
        ),
      megaphoneButton(h, volume, t),
    )

const pitch = <M>(h: Html.H<M>, t: Translation) =>
  h.p
    .class('pitch reveal reveal--3')
    .children(
      t.pitchBeforeBluesky,
      h.strong.class('pitch__highlight').children('Bluesky'),
      t.pitchAfterBluesky,
    )

const progress = <M>(h: Html.H<M>, t: Translation) =>
  h.div
    .class('progress reveal reveal--4')
    .attr('role', 'progressbar')
    .attr('aria-label', t.progressLabel)
    .attr('aria-valuetext', t.progressValue)
    .children(h.div.class('progress__bar'))

// The public repository of the site. Its code is under the AGPL, which wants
// whoever uses the site to be offered its source: hence a link on the page.
const SOURCE_CODE_URL = 'https://github.com/hafeedtech/reepost.social'

const footer = <M>(h: Html.H<M>, t: Translation) =>
  h.footer
    .class('footer reveal reveal--5')
    .children(
      `${t.footer} · `,
      h.a
        .class('footer__link')
        .attr('href', SOURCE_CODE_URL)
        .children(t.sourceCode),
    )

// APP

export const App = Html.component({
  name: 'App',
  props: Preferences,
  model: AppModel,
  message: AppMessage,
})
  .make({
    init: $ => {
      const model = initialModel($.props)
      return $.set(model).run(syncDocument(model))
    },
    update: {
      ClickedMegaphone: $ => $.evolve({ volume: toggledVolume }),
      SelectedLocale: ($, { locale }) => {
        const selected = $.evolve({ locale })
        return selected.run(
          savePreferences(selected.model),
          syncDocument(selected.model),
        )
      },
      ClickedThemeToggle: $ => {
        const toggled = $.evolve({ theme: toggledTheme })
        return toggled.run(
          savePreferences(toggled.model),
          syncDocument(toggled.model),
        )
      },
      ClickedMotionToggle: $ =>
        Playback.match($.model.playback, {
          Running: () => {
            const settling = $.evolve({ playback: Playback.Settling() })
            return settling.run(
              savePreferences(settling.model),
              SettleAnimations.make(),
            )
          },
          Settling: () => {
            const running = $.evolve({ playback: Playback.Running() })
            return running.run(
              savePreferences(running.model),
              resumeAnimations(),
            )
          },
          Stopped: () => {
            const running = $.evolve({ playback: Playback.Running() })
            return running.run(
              savePreferences(running.model),
              resumeAnimations(),
            )
          },
        }),
      CompletedSettleAnimations: $ =>
        Playback.match($.model.playback, {
          Running: () => $.run(resumeAnimations()),
          Settling: () => $.evolve({ playback: Playback.Stopped() }),
          Stopped: () => $.model,
        }),
    },
    head: ({ model }) => [Head.title(translate(model.locale).documentTitle)],
    view: (h, model) => {
      const t = translate(model.locale)
      return h.main
        .ref(Splash)
        .class('splash')
        .attr(
          'data-motion',
          Playback.match(model.playback, {
            Running: () => 'playing',
            Settling: () => 'settling',
            Stopped: () => 'paused',
          }),
        )
        .children(
          h.div.class('splash__aurora').attr('aria-hidden', 'true'),
          toolbar(h, model, t),
          motionToggle(h, model.playback, t),
          h.div
            .class(
              'relative z-10 flex flex-col items-center gap-6 px-4 text-center',
            )
            .children(lockup(h, model.volume, t), pitch(h, t), progress(h, t)),
          h.div.class('footer-bar').children(footer(h, t)),
        )
    },
  })
  .pipe(Component.provide(SavePreferences.layer))

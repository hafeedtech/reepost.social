import { Effect, Option, Schema } from 'effect'
import { KeyValueStore } from 'effect/persistence'
import { UiSchema } from 'effect/ui'

// NOTE: index.html reads the same keys and codes before the app boots, so the
// page never flashes the wrong theme or language. Keep both in sync.
export const LOCALE_STORAGE_KEY = 'reepost.locale'
export const THEME_STORAGE_KEY = 'reepost.theme'
export const MOTION_STORAGE_KEY = 'reepost.motion'

// LOCALE

export const Locale = UiSchema.TaggedEnum({
  En: {},
  Fr: {},
})
export type Locale = typeof Locale.Type

export const localeCode = (locale: Locale): string =>
  Locale.match(locale, { En: () => 'en', Fr: () => 'fr' })

const localeFromCode = (code: string): Option.Option<Locale> => {
  const language = code.trim().toLowerCase().slice(0, 2)
  if (language === 'fr') {
    return Option.some(Locale.Fr())
  }
  if (language === 'en') {
    return Option.some(Locale.En())
  }
  return Option.none()
}

// THEME

export const Theme = UiSchema.TaggedEnum({
  Light: {},
  Dark: {},
})
export type Theme = typeof Theme.Type

export const themeCode = (theme: Theme): string =>
  Theme.match(theme, { Light: () => 'light', Dark: () => 'dark' })

const themeFromCode = (code: string): Option.Option<Theme> => {
  if (code === 'light') {
    return Option.some(Theme.Light())
  }
  if (code === 'dark') {
    return Option.some(Theme.Dark())
  }
  return Option.none()
}

// MOTION

export const Motion = UiSchema.TaggedEnum({
  Playing: {},
  Paused: {},
})
export type Motion = typeof Motion.Type

export const motionCode = (motion: Motion): string =>
  Motion.match(motion, { Playing: () => 'playing', Paused: () => 'paused' })

const motionFromCode = (code: string): Option.Option<Motion> => {
  if (code === 'playing') {
    return Option.some(Motion.Playing())
  }
  if (code === 'paused') {
    return Option.some(Motion.Paused())
  }
  return Option.none()
}

// PREFERENCES

export const Preferences = Schema.Struct({
  locale: Locale,
  theme: Theme,
  motion: Motion,
})
export type Preferences = typeof Preferences.Type

const storedValue = (key: string) =>
  Effect.gen(function* () {
    const store = yield* KeyValueStore.KeyValueStore
    return Option.fromNullishOr(yield* store.get(key))
  }).pipe(Effect.catch(() => Effect.succeed(Option.none<string>())))

const browserLocale = Effect.sync(() =>
  Option.getOrElse(
    Option.firstSomeOf(
      [...navigator.languages, navigator.language].map(localeFromCode),
    ),
    () => Locale.En(),
  ),
)

const systemTheme = Effect.sync(() =>
  window.matchMedia('(prefers-color-scheme: light)').matches
    ? Theme.Light()
    : Theme.Dark(),
)

const systemMotion = Effect.sync(() =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? Motion.Paused()
    : Motion.Playing(),
)

// NOTE: a choice the visitor made wins; otherwise follow the browser language
// and the system color scheme and reduced motion settings. The entry module
// provides the KeyValueStore (the browser's localStorage).
export const loadPreferences: Effect.Effect<
  Preferences,
  never,
  KeyValueStore.KeyValueStore
> = Effect.gen(function* () {
  const maybeStoredLocale = Option.flatMap(
    yield* storedValue(LOCALE_STORAGE_KEY),
    localeFromCode,
  )
  const maybeStoredTheme = Option.flatMap(
    yield* storedValue(THEME_STORAGE_KEY),
    themeFromCode,
  )
  const locale = yield* Option.match(maybeStoredLocale, {
    onNone: () => browserLocale,
    onSome: Effect.succeed,
  })
  const theme = yield* Option.match(maybeStoredTheme, {
    onNone: () => systemTheme,
    onSome: Effect.succeed,
  })
  const maybeStoredMotion = Option.flatMap(
    yield* storedValue(MOTION_STORAGE_KEY),
    motionFromCode,
  )
  const motion = yield* Option.match(maybeStoredMotion, {
    onNone: () => systemMotion,
    onSome: Effect.succeed,
  })
  return { locale, theme, motion }
})

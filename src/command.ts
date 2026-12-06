import { Duration, Effect, Option, Schema } from 'effect'
import { KeyValueStore } from 'effect/persistence'
import { Command, Renderer } from 'effect/ui'
import { Html } from 'effect/ui/html'

import { AppMessage } from './message'
import {
  LOCALE_STORAGE_KEY,
  MOTION_STORAGE_KEY,
  THEME_STORAGE_KEY,
} from './preferences'

// NOTE: the page's <main>, whose animations SettleAnimations and
// ResumeAnimations drive.
export const Splash = Html.ref('Splash', 'main')

// NOTE: nothing to report: a failed write leaves the visitor's choice in the
// Model for this visit, and the next visit falls back to the browser settings.
export class SavePreferences extends Command.Service<SavePreferences>()(
  'preferences/SavePreferences',
  {
    args: {
      locale: Schema.String,
      theme: Schema.String,
      motion: Schema.String,
    },
  },
) {
  static readonly layer = this.toLayer(
    Effect.gen(function* () {
      const store = yield* KeyValueStore.KeyValueStore
      return ({ locale, theme, motion }) =>
        Effect.gen(function* () {
          yield* store.set(LOCALE_STORAGE_KEY, locale)
          yield* store.set(THEME_STORAGE_KEY, theme)
          yield* store.set(MOTION_STORAGE_KEY, motion)
        }).pipe(Effect.ignore)
    }),
  )
}

const THEME_COLORS: Readonly<Record<string, string>> = {
  light: '#f4f7ff',
  dark: '#050817',
}

// NOTE: the document element lives outside the view, so its language, theme
// and metadata are kept in sync here. The shell (index.html) owns these
// attributes and meta tags, which HtmlHead entries could not express (the
// theme-color tags carry a media query), so this writes them in place.
export const SyncDocument = Command.make(
  'SyncDocument',
  {
    args: {
      locale: Schema.String,
      theme: Schema.String,
      description: Schema.String,
    },
  },
  ({ locale, theme, description }) =>
    Effect.try(() => {
      const root = document.documentElement
      root.lang = locale
      root.dataset['theme'] = theme
      document
        .querySelectorAll('meta[name="theme-color"]')
        .forEach(meta =>
          meta.setAttribute('content', THEME_COLORS[theme] ?? '#050817'),
        )
      document
        .querySelector('meta[name="description"]')
        ?.setAttribute('content', description)
    }).pipe(Effect.ignore),
)

// SETTLE / RESUME

type RestRange = readonly [number, number]

// NOTE: where each looping animation looks at rest, as fractions of one
// iteration. The coil cycle and its shine share timing and rest ranges so they
// always stop on the same frame: right after the coil is fully drawn, or while
// it is held whole once the shine is gone. Animations not listed (the slow
// background halo) just stop where they are.
const REST_RANGES: Readonly<Record<string, ReadonlyArray<RestRange>>> = {
  'coil-cycle': [
    [0.2857, 0.295],
    [0.52, 0.8286],
  ],
  shine: [
    [0.2857, 0.295],
    [0.52, 0.8286],
  ],
  glow: [
    [0, 0],
    [1, 1],
  ],
  float: [
    [0, 0],
    [1, 1],
  ],
  indeterminate: [[1, 1]],
  shout: [
    [0, 0],
    [1, 1],
  ],
}

// NOTE: going back is only worth it when clearly shorter, e.g. un-erasing a coil
// that just started to erase rather than waiting for a full redraw.
const BACKWARD_COST = 2
const EDGE = 0.002

type Plan = Readonly<{
  animation: CSSAnimation
  targetTime: number
  rate: number
}>

const splashAnimations = Effect.map(
  Renderer.Refs.use(refs => refs.lookup(Splash)),
  Option.match({
    onNone: (): ReadonlyArray<CSSAnimation> => [],
    onSome: main =>
      main
        .getAnimations({ subtree: true })
        .filter(
          (animation): animation is CSSAnimation =>
            animation instanceof CSSAnimation,
        ),
  }),
)

const isLooping = (animation: CSSAnimation): boolean =>
  animation.effect?.getTiming().iterations === Infinity

const isRunningOneShot = (animation: CSSAnimation): boolean =>
  !isLooping(animation) && animation.playState === 'running'

const finish = (animation: CSSAnimation) =>
  Effect.tryPromise(() => animation.finished).pipe(Effect.ignore)

const planRest = (animation: CSSAnimation): Plan => {
  const timing = animation.effect?.getTiming()
  const duration = Number(timing?.duration ?? 0)
  const delay = timing?.delay ?? 0
  const currentTime = Number(animation.currentTime ?? 0)
  const ranges = REST_RANGES[animation.animationName]
  if (ranges === undefined || duration <= 0) {
    return { animation, targetTime: currentTime, rate: 0 }
  }
  const local = Math.max(0, currentTime - delay)
  const iteration = Math.floor(local / duration)
  const progress = local / duration - iteration
  const isAtRest = ranges.some(
    ([start, end]) => progress >= start && progress <= end,
  )
  if (isAtRest) {
    return { animation, targetTime: currentTime, rate: 0 }
  }
  const forward = ranges
    .map(([start, end]) =>
      start > progress
        ? Math.min(start + EDGE, end)
        : 1 + Math.min(start + EDGE, end),
    )
    .reduce((nearest, candidate) => Math.min(nearest, candidate), Infinity)
  const backward = ranges
    .filter(([, end]) => end < progress)
    .map(([start, end]) => Math.max(end - EDGE, start))
    .reduce((nearest, candidate) => Math.max(nearest, candidate), -Infinity)
  const goBackward = (progress - backward) * BACKWARD_COST < forward - progress
  const target = goBackward ? backward : forward
  return {
    animation,
    targetTime: delay + (iteration + target) * duration,
    rate: goBackward ? -1 : 1,
  }
}

const settle = ({ animation, targetTime, rate }: Plan) =>
  Effect.gen(function* () {
    if (rate !== 0) {
      animation.updatePlaybackRate(rate)
      animation.play()
      const waitMs = Math.abs(targetTime - Number(animation.currentTime ?? 0))
      yield* Effect.sleep(Duration.millis(waitMs))
    }
    animation.pause()
    animation.playbackRate = 1
    animation.currentTime = targetTime
  })

// NOTE: each looping animation runs on (or back, when much closer) to its
// nearest rest pose, then stops there, so pausing never freezes mid-motion.
export const SettleAnimations = Command.make('SettleAnimations', {}, () =>
  Effect.flatMap(splashAnimations, animations =>
    Effect.all(
      [
        Effect.forEach(animations.filter(isLooping).map(planRest), settle, {
          concurrency: 'unbounded',
          discard: true,
        }),
        Effect.forEach(animations.filter(isRunningOneShot), finish, {
          concurrency: 'unbounded',
          discard: true,
        }),
      ],
      { concurrency: 'unbounded', discard: true },
    ),
  ).pipe(Effect.as(AppMessage.CompletedSettleAnimations())),
)

export const ResumeAnimations = Command.make('ResumeAnimations', {}, () =>
  Effect.flatMap(splashAnimations, animations =>
    Effect.try(() => {
      animations.filter(isLooping).forEach(animation => {
        animation.playbackRate = 1
        animation.play()
      })
    }).pipe(Effect.ignore),
  ),
)

import { UiSchema } from 'effect/ui'

import { Locale } from './preferences'

export const AppMessage = UiSchema.TaggedEnum({
  ClickedMegaphone: {},
  SelectedLocale: { locale: Locale },
  ClickedThemeToggle: {},
  ClickedMotionToggle: {},
  CompletedSettleAnimations: {},
})
export type AppMessage = typeof AppMessage.Type

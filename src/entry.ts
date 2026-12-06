import { Effect, Layer } from 'effect'
import { BrowserHost } from 'effect/ui/html'

import { BrowserKeyValueStore } from '@effect/platform-browser'

import { App } from './main'
import { loadPreferences } from './preferences'

// NOTE: the entry provides platform Layers only. The visitor's saved
// preferences, read from localStorage, become the root's props before init.
const Main = Layer.unwrap(
  Effect.map(Effect.fromNullishOr(document.getElementById('root')), root =>
    BrowserHost.mount(App, loadPreferences, root),
  ),
).pipe(Layer.provide(BrowserKeyValueStore.layerLocalStorage))

Layer.launch(Main).pipe(Effect.runFork)

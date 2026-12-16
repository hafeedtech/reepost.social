# Agent Development Notes

This repository is a [moon](https://moonrepo.dev) monorepo (see [Monorepo](#monorepo)). Its one project, `web` (`apps/web`), is an Effect UI app (`effect/ui`, shipped inside the `effect` package). Read the guides in [`apps/web/node_modules/effect/ai-docs/src/90_ui/`](./apps/web/node_modules/effect/ai-docs/src/90_ui/) before writing any code in this project: start with `index.md` and `01_basics/`, then the guide for the feature at hand (`07_browser` for SVG and DOM work, `10_testing` for Story, Scene and Play). They cover the architecture, the APIs and the conventions the project is built on.

The source with JSDoc in [`apps/web/node_modules/effect/src/ui/`](./apps/web/node_modules/effect/src/ui/) is the ground truth for every signature: when a guide and an assumption disagree, read the source. Every `effect/ui` module is experimental and may break in a patch release, so `effect`, `@effect/platform-browser`, `@effect/ui-devtools`, `@effect/platform-node` and `@effect/vitest` are pinned to exact versions. Upgrade them together.

`pnpm dev` runs the `@effect/ui-devtools` Vite plugin: an inspector overlay in the page, hot redraws that keep the Model, and an MCP server on `http://127.0.0.1:4774/mcp` (wired in `.mcp.json` as `effect-ui`).

## Monorepo

- A moon workspace (`.moon/workspace.yml`; `@moonrepo/cli`, pinned in the root `package.json`) on top of a pnpm workspace (`pnpm-workspace.yaml`). A project is a folder of `apps/` or `packages/` that has a `package.json` and a `moon.yml`; its id is the name of the folder. Today there is one, `web` (`apps/web`): the site.
- The root keeps what belongs to the whole repository: the moon and pnpm workspaces, the git hooks (`lefthook.yml`, `.lefthook/`, `committed.toml`), the formatter (`.oxfmtrc.json`), the dev container, and `wrangler.jsonc` (see Deployment below: Cloudflare builds and deploys from the root).
- Tasks are written in the `moon.yml` of their project, not as `package.json` scripts. The root scripts are shortcuts: `pnpm dev`, `pnpm build`, `pnpm preview`, `pnpm typecheck`, `pnpm test` and `pnpm lint` run `moon run web:<task>`. `pnpm format` runs oxfmt on the whole repository.
- moon does not rerun a task whose inputs have not changed (cache in `.moon/cache`, not committed); `moon run web:build --force` reruns it. A task that reads a new file needs that file in its `inputs`, or a change to it will not rerun the task.
- No moon toolchain is configured (no `.moon/toolchains.yml`), on purpose: moon downloads each toolchain plugin from GitHub when it starts, and the Cloudflare build must not depend on that. Without any, the build makes no request of its own. What follows from it:
  - a task calls its binaries by path (`node_modules/.bin/vite`), since nothing puts them on the `PATH`. Not through `pnpm exec`: on a machine with proto, moon puts proto's shims first on the `PATH`, and its pnpm shim refuses to run until proto has installed the version of `packageManager` itself;
  - moon does not install the dependencies: run `pnpm install` yourself after a pull;
  - moon does not read the `package.json` files: a project that uses another one declares it twice, as a `workspace:*` dependency and in `dependsOn` (`moon.yml`).
- To add a project: its folder under `apps/` or `packages/`, a `package.json` (with the `license` field of the others), a `moon.yml`, then `pnpm install`. In the dev container, a project also needs its own `node_modules` volume (`.devcontainer/devcontainer.json`).
- License: the code is under `AGPL-3.0-only` (`LICENSE`). The name reepost.social and its logo are not licensed as a brand (see the README). Do not add code whose license the AGPL does not accept.

## Commits

- Messages follow Conventional Commits, checked by [committed](https://github.com/crate-ci/committed) (`committed.toml`) from the lefthook `commit-msg` hook (`lefthook.yml`).
- A commit is the work of the person who makes it. If you are an LLM or an AI coding tool, never name yourself, your model or your vendor: not as author, committer or co-author, not in a trailer (`Co-authored-by`, `Signed-off-by`, `Assisted-by`…), not in a "Generated with…" line, a link or an emoji, and not in a branch name, a tag, a pull request title or description, a code comment or a changelog either. Naming a model as the subject of a change is fine (`docs: compare Claude and GPT pricing`).
- The hooks reject such commits (`.lefthook/commit-msg/no-signature.sh`, `no-llm.sh`) and check again everything about to be pushed (`.lefthook/pre-push/check-commits.sh`). Never bypass them: no `--no-verify`, no `LEFTHOOK=0`.
- The author and committer email is always the GitHub noreply address (`13577940+hafeedtech@users.noreply.github.com`, set in the repository's git config), never a personal or work address: `.lefthook/commit-msg/private-email.sh` rejects any other, and the `pre-push` check runs it again on every commit and tag.

## Project Notes

Domain vocabulary, deployment steps, local conventions that differ from Effect UI's defaults: write them here.

- Unless said otherwise, the paths of these notes start at `apps/web/` (the moon project `web`): `src/main.ts` is `apps/web/src/main.ts`. At the root of the repository: `wrangler.jsonc`, `.oxfmtrc.json`, `pnpm-workspace.yaml`, `.moon/` and the hooks.
- The whole page is one root component, `App` in `src/main.ts` (Model, update, view, head). `src/entry.ts` mounts it into `#root` with `BrowserHost.mount` and provides the platform Layers only (`BrowserKeyValueStore.layerLocalStorage`).
- The root's props are the visitor's `Preferences` (`src/preferences.ts`), read by `loadPreferences` from localStorage before `init`. The storage keys (`reepost.locale`, `reepost.theme`, `reepost.motion`) and codes are shared with the inline script in `index.html`, which applies them before first paint: keep both in sync.
- Commands live in `src/command.ts`: `SavePreferences` (a `Command.Service` over `KeyValueStore`, provided by `App`), `SyncDocument` (writes `lang`, `data-theme` and the meta tags the shell owns), `SettleAnimations` and `ResumeAnimations` (drive the CSS animations under the `Splash` ref on `<main>`). Messages are in `src/message.ts` so Commands can build them.
- `src/coilTrace.ts` is generated geometry (pure data); `src/logo.ts` turns it into the SVG logo.
- Tests sit beside the code they drive: `story.test.ts` (update), `scene.test.ts` (view) and `play.test.ts` (the mounted app on `TestHost`).
- The footer links to the public repository (`SOURCE_CODE_URL` in `src/main.ts`, label in `src/i18n.ts`): the AGPL wants the visitors of the site to be offered its source. Do not remove it (a deployed fork points it at its own repository).
- Audience measurement: the Umami tracker of a self-hosted instance, with no cookie and nothing written in the browser (`ANALYTICS_TAGS` in `src/analytics.ts`, tests in `src/analytics.test.ts`). `vite.config.ts` adds its tag to `index.html`: it is not in the file itself.
  - `data-domains` limits the measurement to `reepost.social`. Anywhere else (`pnpm dev`, `pnpm preview`, the `workers.dev` address, another domain name) the script is still downloaded, but it sends nothing.
  - It sends one page view, once the page has loaded: a visitor gone before that is not counted.
  - The tag stays last in the body, after the app's script. Deferred scripts run in order, each waiting for those before it, and the instance sleeps when nobody visits: placed first, it would hold the app back while the instance wakes up.
  - The tracker sends to the instance that serves it: changing instance means changing `TRACKER` and `WEBSITE_ID` together.
  - The site says nothing yet to its visitors about this measurement: it needs a privacy notice, with a way to refuse it (the tracker sends nothing while the browser's storage holds a value under `umami.disabled`).
- Deployment: Cloudflare (free plan), as a Worker with no server code that serves the static files of `apps/web/dist/` (`wrangler.jsonc`, at the root of the repository).
  - The GitHub repository is connected to the Worker (Workers Builds): every push to `main` runs `pnpm build` then `npx wrangler deploy`. No Cloudflare secret lives in the repository or on the machine.
  - Preview builds are off (the « Enable Preview Builds » box is unchecked, in Settings > Build > Branch control of the Worker): a push to another branch builds nothing, and a pull request gets no preview URL. A build runs the code of its branch, and this repository is meant to be public: nothing should be built before it has been reviewed. To try a branch before merging it: `pnpm build && pnpm preview` locally, or check the box for the time of one push to that branch, then uncheck it.
  - Cloudflare runs both commands at the root of the repository (its « Root directory » setting is `/`). That is why the root `package.json` keeps a `build` script (`moon run web:build`) and wrangler in its dev dependencies, and why `wrangler.jsonc` stays next to it, with `assets.directory` pointing into `apps/web`. Moving one of the three means changing that setting in the dashboard, and the Worker's `name` must stay the one of the dashboard.
  - The domain is a Custom Domain of the Worker (`routes`): Cloudflare manages its DNS record and certificate. `www` redirects to the apex through a dashboard redirect rule. There is a single page, so any other URL gets a plain 404.
  - Versions are pinned so the Cloudflare build matches the local one: pnpm through `packageManager` (root `package.json`; without it Cloudflare uses pnpm 9), moon and wrangler as dev dependencies of the root (`npx` picks the one in `node_modules`). Node is not pinned: Cloudflare uses its default version (24 today). The install scripts of `esbuild` and `workerd` (wrangler's dependencies) are allowed in `allowBuilds` (`pnpm-workspace.yaml`): an unlisted script makes `pnpm install` fail.
  - Check the configuration without publishing, at the root: `pnpm build && pnpm wrangler deploy --dry-run`. Do not add a `deploy` script: `pnpm deploy` is a pnpm command and would not run it.

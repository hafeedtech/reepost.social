# Agent Development Notes

This is an Effect UI app (`effect/ui`, shipped inside the `effect` package). Read the guides in [`node_modules/effect/ai-docs/src/90_ui/`](./node_modules/effect/ai-docs/src/90_ui/) before writing any code in this project: start with `index.md` and `01_basics/`, then the guide for the feature at hand (`07_browser` for SVG and DOM work, `10_testing` for Story, Scene and Play). They cover the architecture, the APIs and the conventions the project is built on.

The source with JSDoc in [`node_modules/effect/src/ui/`](./node_modules/effect/src/ui/) is the ground truth for every signature: when a guide and an assumption disagree, read the source. Every `effect/ui` module is experimental and may break in a patch release, so `effect`, `@effect/platform-browser`, `@effect/ui-devtools`, `@effect/platform-node` and `@effect/vitest` are pinned to exact versions. Upgrade them together.

`pnpm dev` runs the `@effect/ui-devtools` Vite plugin: an inspector overlay in the page, hot redraws that keep the Model, and an MCP server on `http://127.0.0.1:4774/mcp` (wired in `.mcp.json` as `effect-ui`).

## Commits

- Messages follow Conventional Commits, checked by [committed](https://github.com/crate-ci/committed) (`committed.toml`) from the lefthook `commit-msg` hook (`lefthook.yml`).
- A commit is the work of the person who makes it. If you are an LLM or an AI coding tool, never name yourself, your model or your vendor: not as author, committer or co-author, not in a trailer (`Co-authored-by`, `Signed-off-by`, `Assisted-by`…), not in a "Generated with…" line, a link or an emoji, and not in a branch name, a tag, a pull request title or description, a code comment or a changelog either. Naming a model as the subject of a change is fine (`docs: compare Claude and GPT pricing`).
- The hooks reject such commits (`.lefthook/commit-msg/no-signature.sh`, `no-llm.sh`) and check again everything about to be pushed (`.lefthook/pre-push/check-commits.sh`). Never bypass them: no `--no-verify`, no `LEFTHOOK=0`.
- The author and committer email is always the GitHub noreply address (`13577940+hafeedtech@users.noreply.github.com`, set in the repository's git config), never a personal or work address: `.lefthook/commit-msg/private-email.sh` rejects any other, and the `pre-push` check runs it again on every commit and tag.

## Project Notes

Domain vocabulary, deployment steps, local conventions that differ from Effect UI's defaults: write them here.

- The whole page is one root component, `App` in `src/main.ts` (Model, update, view, head). `src/entry.ts` mounts it into `#root` with `BrowserHost.mount` and provides the platform Layers only (`BrowserKeyValueStore.layerLocalStorage`).
- The root's props are the visitor's `Preferences` (`src/preferences.ts`), read by `loadPreferences` from localStorage before `init`. The storage keys (`reepost.locale`, `reepost.theme`, `reepost.motion`) and codes are shared with the inline script in `index.html`, which applies them before first paint: keep both in sync.
- Commands live in `src/command.ts`: `SavePreferences` (a `Command.Service` over `KeyValueStore`, provided by `App`), `SyncDocument` (writes `lang`, `data-theme` and the meta tags the shell owns), `SettleAnimations` and `ResumeAnimations` (drive the CSS animations under the `Splash` ref on `<main>`). Messages are in `src/message.ts` so Commands can build them.
- `src/coilTrace.ts` is generated geometry (pure data); `src/logo.ts` turns it into the SVG logo.
- Tests sit beside the code they drive: `story.test.ts` (update), `scene.test.ts` (view) and `play.test.ts` (the mounted app on `TestHost`).
- Deployment: Cloudflare (free plan), as a Worker with no server code that serves the static files of `dist/` (`wrangler.jsonc`).
  - The GitHub repository is connected to the Worker (Workers Builds): every push to `main` runs `pnpm build` then `npx wrangler deploy`, and every other branch gets a preview URL. No Cloudflare secret lives in the repository or on the machine.
  - The domain is a Custom Domain of the Worker (`routes`): Cloudflare manages its DNS record and certificate. `www` redirects to the apex through a dashboard redirect rule. There is a single page, so any other URL gets a plain 404.
  - Versions are pinned so the Cloudflare build matches the local one: pnpm through `packageManager` (`package.json`; without it Cloudflare uses pnpm 9, which rejects a `pnpm-workspace.yaml` that has no `packages` list), wrangler as a dev dependency (`npx` picks the one in `node_modules`). The install scripts of `esbuild` and `workerd` (wrangler's dependencies) are allowed in `allowBuilds` (`pnpm-workspace.yaml`): an unlisted script makes `pnpm install` fail.
  - Check the configuration without publishing: `pnpm build && pnpm wrangler deploy --dry-run`. Do not add a `deploy` script: `pnpm deploy` is a pnpm command and would not run it.

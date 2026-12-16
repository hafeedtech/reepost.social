# reepost.social

The reepost.social splash page, an [Effect UI](https://effect.website) application (`effect/ui`) built with Effect, in a [moon](https://moonrepo.dev) monorepo.

```text
apps/web/        the site (moon project `web`)
packages/        shared packages, when there are some
.moon/           moon workspace
wrangler.jsonc   Cloudflare Worker serving apps/web/dist
```

Tasks live in each project's `moon.yml`. The scripts of the root
`package.json` are shortcuts: `pnpm build` runs `moon run web:build`. moon
skips a task whose inputs have not changed.

## Getting Started

```bash
pnpm install
pnpm dev
```

## Learn More

- Effect UI guides: `apps/web/node_modules/effect/ai-docs/src/90_ui/`
- [moon documentation](https://moonrepo.dev/docs)
- [Effect Documentation](https://effect.website)

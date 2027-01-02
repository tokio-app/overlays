# AGENTS.md

## Project

The overlays for Tokio, one folder each, and the tooling that builds, checks and releases them. Tokio (`tokio-app/tokio`, locally `../tokio`) is an Electron app that connects to a TikTok, Twitch, YouTube or Kick LIVE and serves overlays to streaming apps over a local HTTP/WebSocket server. The website is `tokio-app/website`, locally `../tokio-web`. Both have their own `AGENTS.md`.

Stack: Yarn 1 workspaces, Node >= 24, Vite 8 and TypeScript 7 for the template, plain Node scripts (JS with JSDoc, type-checked) for the tooling.

## Commands

```sh
yarn new <id> ["Name"]  # copy overlays/_template to overlays/<id>
yarn delete <id>        # delete overlays/<id> and update yarn.lock (--force for uncommitted changes)
yarn dev <id>           # the overlay's dev server
yarn build [id...]      # build overlays into dist/ and check them like Tokio's import
yarn typecheck          # tsc for scripts/, packages/shared and every overlay with a typecheck script
yarn lint               # oxlint --type-aware
yarn format             # prettier --write .
yarn release:build      # build everything and prepare release/ (see Releases)
yarn release:notes      # print the next release's notes
```

Verify changes with `yarn format:check`, `yarn lint`, `yarn typecheck` and `yarn release:build`. To test an overlay in Tokio, import its `dist/` with **Overlays → Import overlay**, or connect `yarn dev` with a test ID from **Tools → Test Overlays** (`?id=<test ID>`).

## Agent models

- **Planning:** Opus 5.6 at high effort. Be 90–95% confident in the plan before implementing or handing off; otherwise keep reading code or ask the user.
- **Implementation subagents:** Sonnet 5.6 at high effort for well-scoped changes that follow existing patterns, such as a new overlay. Otherwise Opus 5.6: medium effort for moderate tasks, high for complex or cross-cutting ones (the release script, the catalog format, the workflows).

## Layout

- `overlays/<id>/`: one overlay, a workspace named `@tokio-overlays/<id>`
- `overlays/_template/`: what `yarn new` copies. Built and checked like an overlay, never released
- `packages/shared/`: `@tokio-overlays/shared`, the code two or more overlays use
- `scripts/`: the commands. `lib/` has the build, its checks and the copy of Tokio's schemas; `release.js` prepares a release in `release/`; `release-notes/` is adapted from Tokio's
- `.github/workflows/`: `ci.yml` checks PRs and `main`, `release.yml` publishes a release from a `v<version>` tag

Generated, don't edit: `overlays/*/dist/`, `release/`.

## Topic rules

Notes for one area live in `.claude/rules/`. Claude Code loads each one when it reads or edits a file its `paths` match.

**Other agents:** these rules don't load on their own. Before you read or edit files a rule's `paths` match, read that rule.

- `shared.md`: `packages/shared`, what it holds and what overlays using it must keep in step, the Christmas theme included
- `picture-jars.md`: glow-jar's and cat-jar's picture jars, and how to add one
- `releases.md`: the release script, the workflow and the catalog

## Overlays

- An overlay is `overlays/<id>/`. `<id>` is kebab-case, names the zip and the catalog entry, and never changes once released: Tokio installs the overlay under it, so it's also the overlay's URL (`http://tokio-app.local:37891/<id>/`). `alerts`, `timer`, `polls`, `games`, `studio`, `remote` and `mcp` are taken: Tokio serves its own pages there. Folders starting with `_` are never released.
- `preview.png` is optional. Tokio's **Official Overlays** and the website's Overlays page show it at 16:9, so make it 1280×720.
- Delete an overlay with `yarn delete <id>`, not by hand: it refuses to drop uncommitted changes and updates `yarn.lock`. The next release drops it from the catalog.
- The contract is small: `package.json` with a `build` script that writes a static site to `dist/`, plus `info.yaml`, `config.yaml` (when `config: true`) and `index.html` with the setup block. `dev` and `typecheck` scripts are optional.
- Any framework works. Keep Vite's `base: "./"` (Tokio serves the overlay under `/<id>/`) and `build.license` (it writes `THIRD_PARTY_LICENSES.md` into the build). Keep the setup block in the HTML template.
- The setup block opens with exactly `<script id="tokio-setup">`, with no other attributes: Tokio finds it with a regex. Its `__OVERLAY_CONFIG__` defaults must match `config.yaml`.
- `info.yaml` and `config.yaml` stay at the overlay's root, not in `public/`; the build copies them into `dist/`. Don't set `external` in `info.yaml`, Tokio sets it.
- Every section, field and column name, option label and placeholder in `config.yaml` gets its Spanish and Brazilian Portuguese next to it (`translations: { es: …, pt: … }`), in Tokio's own (its `.claude/rules/i18n.md`, `es-419.json` and `pt-BR.json`), with a text shared by several overlays translated the same in each. A setting that does nothing for some values of another gets a `when`, checked against the code.
- `package.json` needs a `description` (shown in the catalog) and its `translations` in Tokio's other languages, as Official overlays and the website show it in theirs. They aren't in the zip, so changing them needs no bump. Its `version` must equal `info.yaml`'s; Yarn 1 ignores workspaces without one.
- `info.yaml` needs `platforms`, the platforms the overlay works on: a list of `tiktok`, `twitch`, `youtube` and `kick`, or `any`. Tokio's Official overlays filters by it, and the catalog leaves it out for `any`, which Tokio and the website read as every platform. Check them against what each platform sends: only TikTok sends likes and `tokio:fans`, Twitch and Kick send no gifts (Bits and Kicks are their own events), and YouTube's Gifts come with a picture and a name but 0 coins, so an overlay that sizes or ranks gifts by coins is TikTok's. `yarn new` empties it so it's picked on purpose. It ships in the zip, so changing it needs a version bump.
- Connect with `window.__OVERLAY_ID__ || new URLSearchParams(location.search).get("id")`, as the template does, so dev and imported builds work without edits.
- Overlays use `@tokioapp/overlay` (`../tokio-event-loader`, MIT) from npm, bundled into the build. Don't load it from a CDN, so overlays work offline and pin the version they were tested with.
- Read config values defensively (`typeof config.title === "string"`): `ConfigData` values can be strings, numbers, booleans, gifts or a table's rows (objects of cells keyed by column id).

## Releases

- **To ship a change to an overlay, bump its version** in `info.yaml` and `package.json`. `yarn release:build` warns when an overlay's build or `preview.png` changed since its release without a bump, including through `packages/shared` or a dependency; the change won't ship.
- **Bump the first number only for a breaking change**, one the PR template's box describes (streamers have to set the overlay up again). Tokio installs every other new version in the background and asks the streamer before this one. Feat bumps the minor, fix the patch.
- **Never delete or replace old releases or their assets.** The catalog links to them.
- The release steps and the catalog's fields are in `README.md`, the rest in `.claude/rules/releases.md`.

## Keeping in sync with Tokio

- `scripts/lib/schema.js` mirrors `OverlayMetaSchema` (`tokio/src/common/schemas/store.ts`), `OverlayConfigSchema` (`tokio/src/common/schemas/overlay.ts`) and `SCRIPT_REGEX` (`tokio/src/main/services/overlay/common/index.ts`). Update it when those change.
- `validate.js` mirrors `processOverlay` and `hasSetupBlock` (same file as `SCRIPT_REGEX`). If Tokio's import accepts or rejects something new, follow it.
- An update keeps the settings whose field id and type are unchanged, and a table's cells by column id and type. Keep field and column ids stable across versions.
- A version that needs a newer Tokio, such as one with a setting type older builds refuse in `config.yaml`, sets `tokio` in `info.yaml` to the first Tokio release that ships what it needs, prerelease tag included (Tokio versions look like `0.2.0-beta.2`), and keeps it in later versions. `release.js` puts it in the entry's `versions` and leaves the top level, which released Tokio builds read alone, at the last version without `tokio`. A version without it replaces `versions` (with a warning). A new overlay's first version can't set it.
- `when` and `translations` don't wait for a release: older Tokio versions ignore them, showing every field in English, and a save there writes `config.yaml` without them until the next update. The website's `building-an-overlay` docs describe both.
- An overlay that answers a chat command tells Tokio, so Tokio's chat translation leaves the messages that start with it as typed. A command the streamer sets gets `command: true` in its `input` field's `attributes` (`social-links`' `!socials`). A fixed one goes in `info.yaml`'s `commands` list. Older Tokio versions ignore both, like `when`.
- `info.yaml`'s `size` is the room an overlay needs with its default settings and a long name in it, in px, or `fill` for one that adapts to any box (the jars, Like Fountain). Overlay Studio starts it in that box, and never gives its page less when the box is resized. `yarn new` empties it so it's picked on purpose. Older Tokio versions ignore it.
  - Tokio keeps the sizes of ten overlays for their versions from before `size` (`OFFICIAL_SIZES`, `tokio/src/common/util/studio.ts`), which `info.yaml` wins over. Never add a new overlay there.
- The LIVE events in `.github/ISSUE_TEMPLATE/overlay_request.yml` mirror `TOKIO_EVENTS` (the `tokio:event:*` ones). Keep the server port (`37891`) and event names as Tokio has them.

## Licensing

- The repo's own code is MIT. `scripts/lib/schema.js` and `scripts/release-notes/` are copied from Tokio, whose source is MIT too.
- Check the license of every dependency you add or upgrade, in overlays too: it ships inside the zips. Ask before adding anything copyleft (GPL, AGPL, LGPL, MPL, CC BY-SA), including fonts, images and sounds.
- Assets you add (images, fonts, sounds) must be ours or under a license that allows redistribution; note third-party ones in the overlay's folder.
- Don't use TikTok's logo or branding in overlays or previews. Tokio is not affiliated with TikTok or ByteDance. The one exception, which the user approved, is TikTok in Social Links' list of platforms, so a streamer can list a TikTok account there. Its preview still shows no TikTok.

## Conventions

- Prettier (2 spaces, double quotes, semicolons, trailing commas) and oxlint `--type-aware`, run by lint-staged at commit. Fix lint warnings in code you touch; use type guards instead of casts on `unknown`.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/), scoped to the overlay they change (`feat(gift-goal): ...`) or `shared` for `packages/shared`, enforced by a husky hook. Don't bypass hooks.
- Scripts are JS with JSDoc so they run without a build step; `yarn typecheck` checks them with `tsc` (`checkJs`). Spawn yarn through `yarn()` in `scripts/lib/overlays.js` so it works on Windows.

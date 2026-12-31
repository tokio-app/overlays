---
paths:
  - "packages/shared/**"
  - "overlays/*/src/**"
  - "overlays/*/index.html"
  - "overlays/*/config.yaml"
  - "overlays/*/package.json"
---

# Shared code

Code two or more overlays use lives in `packages/shared`, the workspace `@tokio-overlays/shared`. Code only one overlay uses stays in its folder.

- An overlay lists `"@tokio-overlays/shared": "*"` first in its `dependencies` and imports files by path: `@tokio-overlays/shared/streaks`, `@tokio-overlays/shared/card/style.css`. Inside the package, files import each other relatively.
- It has no build of its own: each overlay's build bundles what it imports. Vite leaves it out of `THIRD_PARTY_LICENSES.md`, which lists only `node_modules`.
- Its `package.json` says only its CSS has side effects, so a build drops the modules it doesn't use. A module's top level only declares things: work a value out in the function that uses it, as `medal()` does its rosette, or every overlay importing the module bundles the work.
- It gets what differs between overlays as arguments: a rule, a radius, the jars, the colors. Saved state stays under each overlay's own key (`<overlay id>:<overlayId>`).
- A change to it changes every overlay that bundles it. Check each one, and bump the ones `yarn release:build` warns about.

No overlay follows the computer's setting for less motion (`prefers-reduced-motion`): a browser source reports the streamer's, and with Windows' **Animation effects** off the viewers got still overlays.

## What moves without end

Each frame an overlay draws costs the computer the game runs on, for as long as it's open: at 120 frames a second the Christmas theme took one and a half processor cores with nothing happening. So the snow, the lights, the sparkles and the card's light all move 30 times a second, in the same frames, through `decorations.ts`:

- A new endless loop goes through `decorate`, not `requestAnimationFrame`.
- A new endless CSS animation adds its name to its page's `decorateWith` (`ENDLESS` in `card/app.ts`). It takes the animation over, so `animation-play-state` stops working on it. One that CSS pauses, like now-playing's record, steps in CSS instead (`steps(240)` over 8 seconds).
- What answers an event and ends (entrances, sparks, a jar's falling gifts) keeps every frame.

## Entrances

`entrances.ts` is how fan-level's banner and now-playing's card come in and leave. `ENTRANCES` must match the entrance options in both `config.yaml` files.

## The card

`card/` is what last-gift and biggest-gift run (`startCard({ id, title, rule })`). Its markup stays in each overlay's `index.html`, the same in both, and its defaults (`card/config.ts`) must match both `config.yaml` files.

## The jars

`jar/` holds the jars' physics and the app gift-jar and magic-jar run (`startJarApp`). glow-jar and cat-jar, whose jars are pictures, run `startPictureJar` in `jar/pictures/` instead (`.claude/rules/picture-jars.md`). gift-jar and magic-jar keep their jar designs in their `src/jars/`.

- `Jar` bends the gifts behind the glass only for a design with `lenses`.
- Gifts that leave the jar fall to the stage's bottom, under the gifter pill and the total. With both turned off in the settings (not while the total is 0), the jar stands on the stage's bottom instead. `setDesign` then pours the gifts in again, as moving the jar would push the ones on the floor into it.
- Gifts and gifters worth 0 coins (YouTube's) show no coins and get no medal or crown.

## The Christmas theme

`christmas/` is the look every overlay but cat-jar offers through the same `theme` dropdown, first in its look section: Standard, the default, or Christmas (off by default is the user's call).

- Call `applyTheme` on load and on each config.
- `style.css` hides the snow caps, lights, Santa hats and holly unless the page is Christmas, so an overlay adds them once.
- Caps and lights draw outside their element, so it and its ancestors must not clip.
- The hat goes on a photo's container, since `setPicture` empties the photo.

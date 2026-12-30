---
paths:
  - "packages/shared/jar/pictures/**"
  - "overlays/glow-jar/**"
  - "overlays/cat-jar/**"
---

# The picture jars: glow-jar and cat-jar

Their jars are pictures, so each frame works out only the gifts. Both run `startPictureJar` (`packages/shared/jar/pictures/app.ts`), whose `style.css` has where the bubbles, the tag and the total go. An overlay adds its jars, its look and what only it has through the app's hooks: a change to the app changes both, so check both.

- **A new jar** is a folder (`src/jars/<id>/` in glow-jar, `src/cats/<id>/` in cat-jar), an entry in its index and an option of the `jar` setting in `config.yaml`. While developing, `?jar=<id>` picks one and `?edges` draws its traced edges over the pictures.
- **Its pictures**, all the same size, at twice the stage's scale:
  - `back` and `front`: behind and over the gifts' canvas. The front of the mouth's rim is in `front` and its back in `back`, so the gifts go in behind the rim.
  - `walls.png`: the glass painted solid, open across the mouth. `trace.ts` reads it once at load into the edges the gifts collide with. Each row may cross the glass only once on each side, both sides of the mouth start on the same row, and every row under the floor is solid across, between a cat's paws too.
- Tokio's previews load from `local-resource:`, where a page can't read a picture's pixels by default. So `walls.png` is imported `?inline`, and the layers load with CORS, which the previews allow.
- Its `index.ts` holds its size, where the tag and bubbles attach, and `bodyTop`, where it counts as full.
- The gifts drop through the narrowest opening above `bodyTop`, so a flared rim like the crystal bowl's sizes them by its neck. Wider ones land beside the jar: over about 920 coins for the porcelain cat, 8,200 for the mason jar.

## glow-jar

- `back-tint.png` and `front-tint.png` say how much of each pixel the jar's own `color` made. `tint.ts` repaints the layers in the main color with them.
- A jar has sparkles (drawn in code, behind the gifts) and the tag's cord (a ribbon or a rope). The sparkles are all it costs at rest.

## cat-jar

- **The user's calls:** no Christmas theme, at most two bubbles (one on each side), the bubbles, the name card and the total made like the cat, so there are no color settings, and a name card attached to its neck, clear of the chest and turned the way the cat looks. Flat on the chest it looked like a sticker, and beside the cat too far away.
- A cat's look is its folder's `look.css`, under `[data-cat="<id>"]`: its font, its colors, its pose and four drawings.
  - `panel.svg` (the bubbles and the total) and `plate.svg` (the name) are a panel 120 by 46, stretched between ends 28 wide (`border-image`), with room round it for its shadow: 10 on `panel.svg`, 28 on `plate.svg`. An end's point is the bubble's tail.
  - `card.svg` goes behind the top gifter's photo, which sits in its middle.
  - The shadows are in the drawings, without a filter: soft edges are a few see-through outlines or a gradient.
- The name card hangs from a chain round the neck: `chain.svg`, as big as the cat's pictures, dips to the `tag` point in its `index.ts`, where the card's ring is.
- `--pose` turns the name card the way the cat looks. Its thickness is in its drawings, on the side that turn shows, so a cat that looks the other way needs it on the other side.
- `bodyTop` is at the collar, so the face stays clear but for a few seconds in a burst.
- Nothing moves at rest, so it costs nothing then. Keep it so.
- Its cats are pictures the user generates, one empty cat each on a plain background. The script that cuts them into layers isn't in the repo.

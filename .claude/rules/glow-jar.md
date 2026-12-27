---
paths:
  - "overlays/glow-jar/**"
---

# glow-jar's jars

The jars are pictures, so each frame works out only the gifts. `JARS` (`src/jars/index.ts`) lists them.

- **A new jar** is a folder `src/jars/<id>/`, an entry in `JARS` and an option of the `jar` setting in `config.yaml`. While developing, `?jar=<id>` picks one and `?edges` draws its traced edges over the pictures.
- **Its pictures**, all the same size, at twice the stage's scale:
  - `back.png` and `front.png`: behind and over the gifts' canvas.
  - `walls.png`: the glass painted solid, open across the mouth. `trace.ts` reads it once at load into the edges the gifts collide with. Each row may cross the glass only once on each side.
  - `back-tint.png` and `front-tint.png`: how much of each pixel the jar's own `color` made. `tint.ts` repaints the layers in the main color with them.
- Tokio's previews load from `local-resource:`, where a page can't read a picture's pixels by default. So `walls.png` is imported `?inline`, and the layers load with CORS, which the previews allow.
- Its `index.ts` holds its size, color, sparkles (drawn in code, behind the gifts), where the tag and bubbles attach, and the tag's cord (a ribbon or a rope).
- The gifts drop through the narrowest opening above `bodyTop`, so a flared rim like the crystal bowl's sizes them by its neck.

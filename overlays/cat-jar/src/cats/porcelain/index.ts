// Chinese blue and white: clear glass painted with peonies and vines in cobalt, a double line for a
// collar.
import type { JarPictures } from "@tokio-overlays/shared/jar/pictures/types";
import back from "./back.webp";
import front from "./front.webp";
import "./look.css";
import walls from "./walls.png?inline";

export const porcelain: JarPictures = {
  width: 361,
  height: 552,
  back,
  front,
  walls,
  // The collar, so the gifts stop short of the face.
  bodyTop: 276,
  // On the chain round its neck, at the front of the chest.
  tag: { x: 274, y: 283 },
  // One on each side: at its back, and at its cheek, over the name card.
  bubbles: { left: [{ x: 36, y: 309 }], right: [{ x: 344, y: 171 }] },
};

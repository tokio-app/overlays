// The lucky cat: clear glass with calico patches, a red collar with a bell, a paw raised to beckon and
// a koban, a gold coin worth ten million ryo by its writing, in the other.
import type { JarPictures } from "@tokio-overlays/shared/jar/pictures/types";
import back from "./back.webp";
import front from "./front.webp";
import "./look.css";
import walls from "./walls.png?inline";

export const maneki: JarPictures = {
  // Wider than the cat by the raised paw, on both sides, so its body is in the middle.
  width: 478,
  height: 552,
  back,
  front,
  walls,
  // The collar, so the gifts stop short of the face.
  bodyTop: 276,
  // The middle of the top of the box its koban is in.
  tag: { x: 293.8, y: 336.7 },
  // At its back, and at the paw that beckons.
  bubbles: { left: [{ x: 95, y: 309 }], right: [{ x: 460, y: 109 }] },
};

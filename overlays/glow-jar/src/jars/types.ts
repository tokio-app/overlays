import type { JarPictures } from "@tokio-overlays/shared/jar/pictures/types";

/** A picture jar with what Glow Jar dresses it in. */
export interface GlowJar extends JarPictures {
  /** Sparkles in the empty jar, behind the gifts: stars, and dots under 3 units across. */
  sparkles: { x: number; y: number; r: number }[];
  /** What the tag's cord is, to match what the jar is tied with. */
  cord: "ribbon" | "rope";
}

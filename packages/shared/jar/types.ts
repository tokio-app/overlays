/** A point in a jar's own units: x from the left of the jar's box, y from its top. */
export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** An ellipse seen from a little above, as a rim's or lid's top: its center, half-widths and opening. */
export interface Rim {
  cx: number;
  y: number;
  rx: number;
  ry: number;
  /** The opening's half-width, for a rim. A lid has none. */
  inner?: number;
}

/** A thin static rectangle the gifts rest against, in the jar's units. */
export interface Wall {
  x: number;
  y: number;
  length: number;
  thickness: number;
  angle: number;
}

/**
 * A piece of the gifts' canvas that the glass bends: the gifts in `from` are drawn into `to`,
 * squeezed or mirrored, then darkened by `shade` (0 to 1). In the jar's units.
 */
export interface Strip {
  from: Rect;
  to: Rect;
  flipX?: boolean;
  flipY?: boolean;
  shade: number;
}

/** Strips drawn inside one outline (an SVG path in the jar's units), so their edges follow it. */
export interface Lens {
  clip: string;
  strips: Strip[];
}

/** What the jar's engine reads of a jar, in the jar's own units. */
export interface JarShape {
  /** The jar's box. Every jar stands on the same line, centered on the same x. */
  width: number;
  height: number;
  /** The inner wall, from the opening's left edge around the floor to its right edge. */
  outline: Point[];
  /** The jar's silhouette, from the rim's top on the left around and back up. Closed across it. */
  outside: Point[];
  /** The gifts drop in between `left` and `right`, above `y`. */
  mouth: { left: number; right: number; y: number };
  /** The body's top: once gifts rest above it, the jar is full. */
  bodyTop: number;
  /** The area inside the body below its top, in px², for how many gifts a reload pours. */
  bodyArea: number;
  /**
   * The row the Christmas garland hangs from, where the art covers the bottom of the neck
   * (dressJar's pick).
   */
  garlandY?: number;
  /**
   * The top of the rim or lid the Christmas snow lies on: an ellipse, and the opening's
   * half-width inside it for a rim. Without it (or `lip`), no snow on top.
   */
  rim?: Rim;
  /** A wavy rim's top edge instead, its back and its front lip, each from left to right. */
  lip?: { back: Point[]; front: Point[] };
  /** How the glass bends the gifts behind it. None bends nothing. */
  lenses?: Lens[];
}

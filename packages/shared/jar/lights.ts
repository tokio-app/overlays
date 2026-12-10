// The Christmas theme's string of lights, draped round a jar's neck: across the front from one
// side of its silhouette to the other, sagging as a string round a round jar would. Only drawn:
// the gifts never touch it.
import type { JarShape, Point } from "./types";

// The kit's bulb colors (christmas/lights.ts), so the jars' lights match the other overlays'.
const COLORS = ["#f43f5e", "#ffc93c", "#4ade80", "#7dd3fc"];
// The bulbs' size and spacing, in the jar's units (about stage px).
const SCALE = 1.4;
const GAP = 34;

/**
 * SVG markup over the jar, its viewBox the jar's box: the lights at the bottom of the neck, the
 * lowest row between the mouth and the body's top that's about as narrow as the narrowest, or at
 * the jar's `lightsY`.
 */
export function jarLights(shape: JarShape): string {
  // Bottom to top, so the first row as narrow as the narrowest is the lowest.
  const rows: { y: number; left: number; right: number }[] = [];
  const from = shape.lightsY ?? shape.bodyTop;
  const to = shape.lightsY ?? shape.mouth.y + 4;
  for (let y = from; y >= to; y -= 2) {
    const row = across(shape.outside, y);
    if (row) rows.push({ y, ...row });
  }
  const narrowest = Math.min(...rows.map((row) => row.right - row.left));
  const picked = rows.find((row) => row.right - row.left <= narrowest + 4);
  if (!picked) return "";
  const { y, left, right } = picked;

  const x0 = left + 1;
  const x2 = right - 1;
  const width = x2 - x0;
  const cx = (x0 + x2) / 2;
  // The control point's depth: the string sags by half of it.
  const cy = y + Math.min(52, width * 0.2);
  const count = Math.max(3, Math.round(width / GAP));
  let bulbs = "";
  for (let j = 1; j <= count; j++) {
    const t = j / (count + 1);
    const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t ** 2 * x2;
    const by = (1 - t) ** 2 * y + 2 * (1 - t) * t * cy + t ** 2 * y;
    // The wire's slope there. The bulb hangs partway between straight down and square to it.
    const slope =
      (Math.atan2(2 * (1 - t) * (cy - y) + 2 * t * (y - cy), x2 - x0) * 180) /
      Math.PI;
    const color = COLORS[(j - 1) % COLORS.length];
    const twinkle = `--glow:${color};--delay:${(-Math.random() * 4).toFixed(2)}s;--twinkle:${(2.4 + Math.random() * 1.8).toFixed(2)}s`;
    bulbs += `<g transform="translate(${x.toFixed(1)} ${by.toFixed(1)}) rotate(${(slope * 0.6).toFixed(1)}) scale(${SCALE})">
      <g class="bulb" style="${twinkle}">
        <rect x="-1.9" y="-0.6" width="3.8" height="3.6" rx="0.8" fill="#3f3f46"/>
        <ellipse cx="0" cy="7.4" rx="3.3" ry="4.6" fill="${color}"/>
        <ellipse cx="-1.1" cy="6" rx="0.9" ry="1.7" fill="#fff" opacity=".6"/>
      </g>
    </g>`;
  }
  return `<svg viewBox="0 0 ${shape.width} ${shape.height}" aria-hidden="true">
    <path d="M${x0.toFixed(1)},${y}Q${cx.toFixed(1)},${cy.toFixed(1)} ${x2.toFixed(1)},${y}" fill="none" stroke="#2f3d34" stroke-width="2" stroke-linecap="round"/>${bulbs}
  </svg>`;
}

// Where a row crosses the silhouette, its leftmost and rightmost points.
function across(outline: Point[], y: number) {
  let left = Infinity;
  let right = -Infinity;
  for (let i = 0; i < outline.length; i++) {
    const p = outline[i];
    const q = outline[(i + 1) % outline.length];
    if (p.y <= y === q.y <= y) continue;
    const x = p.x + ((y - p.y) / (q.y - p.y)) * (q.x - p.x);
    left = Math.min(left, x);
    right = Math.max(right, x);
  }
  return left < right ? { left, right } : undefined;
}

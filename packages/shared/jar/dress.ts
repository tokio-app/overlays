// The Christmas theme's dressing for a jar: a pine garland swagged round its neck with lights
// woven in, a few baubles and a red bow, snow on its rim or lid and a snowbank it stands in.
// Worked out from the jar's silhouette, so it fits every design. Only drawn: the gifts never
// touch it.
import { closedCurve, seeded } from "../christmas/cap";
import type { JarShape, Point } from "./types";

// The kit's bulb colors (christmas/lights.ts), so the jars' lights match the other overlays'.
const BULBS = ["#f43f5e", "#ffc93c", "#4ade80", "#7dd3fc"];
const PINE = ["#14532d", "#1f7a4a", "#2f9e63"];
const SNOW_SHADOW = "filter:drop-shadow(0 2px 2px rgb(15 23 42 / 0.35))";

type XY = [number, number];

/**
 * SVG markup over the jar, its viewBox the jar's box. The garland hangs at the bottom of the
 * neck, the lowest row between the mouth and the body's top that's about as narrow as the
 * narrowest, or at the jar's `garlandY`. `bow: false` leaves the bow off, for a jar that has one.
 */
export function dressJar(shape: JarShape, { bow = true } = {}): string {
  // Seeded by the jar, so a jar looks the same each time it's dressed.
  const random = seeded(Math.round(shape.width * 31 + shape.height));
  const parts = [
    snowbank(shape, random),
    garland(shape, random, bow),
    shape.snowTop === false ? "" : snowTop(shape, random),
  ];
  const glows = BULBS.map(
    (color, i) =>
      `<radialGradient id="xmas-glow-${i}"><stop offset="0" stop-color="${color}" stop-opacity=".7"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`,
  ).join("");
  return `<svg viewBox="0 0 ${shape.width} ${shape.height}" aria-hidden="true">
    <defs>${glows}
      <linearGradient id="xmas-snow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d5e0ea"/>
      </linearGradient>
      <linearGradient id="xmas-bank" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#e3ebf3"/><stop offset="1" stop-color="#a9bdd2"/>
      </linearGradient>
    </defs>
    ${parts.join("")}
  </svg>`;
}

function garland(shape: JarShape, random: () => number, withBow: boolean) {
  const row = garlandRow(shape);
  if (!row) return "";
  const p0: XY = [row.left + 1, row.y];
  const p2: XY = [row.right - 1, row.y];
  const width = p2[0] - p0[0];
  const c: XY = [(p0[0] + p2[0]) / 2, row.y + Math.min(52, width * 0.2)];
  const at = (t: number): XY => [
    (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t ** 2 * p2[0],
    (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t ** 2 * p2[1],
  ];
  // The unit normal at t, pointing down the jar.
  const normal = (t: number): XY => {
    const dx = 2 * (1 - t) * (c[0] - p0[0]) + 2 * t * (p2[0] - c[0]);
    const dy = 2 * (1 - t) * (c[1] - p0[1]) + 2 * t * (p2[1] - c[1]);
    const length = Math.hypot(dx, dy);
    return [-dy / length, dx / length];
  };
  const offset = (t: number, by: number): XY => {
    const [x, y] = at(t);
    const [nx, ny] = normal(t);
    return [x + nx * by, y + ny * by];
  };
  // About a tenth of the jar's width, less round a narrow neck.
  const thick = Math.min(shape.width * 0.105, width * 0.17);
  // Thinner at its ends, where it wraps round behind the jar.
  const girth = (t: number) => thick * (0.6 + 0.4 * Math.sin(Math.PI * t));
  const length = width * 1.08;

  // Needles in three greens, darkest first, each sprouting from near the core.
  const needles = PINE.map((color, layer) => {
    let d = "";
    for (let s = 0; s <= length; s += 2.2 + layer) {
      const t = s / length;
      const g = girth(t);
      for (let k = 0; k < 3 - layer * 0.5; k++) {
        // The lightest needles sit higher, where the light falls.
        const lift = layer === 2 ? -g * 0.12 : 0;
        const [sx, sy] = offset(t, (random() - 0.5) * g * 0.45 + lift);
        const angle = random() * Math.PI * 2;
        const reach = g * (0.28 + random() * 0.24) * (1 - layer * 0.15);
        d += `M${f(sx)},${f(sy)}l${f(Math.cos(angle) * reach)},${f(Math.sin(angle) * reach)}`;
      }
    }
    return `<path d="${d}" stroke="${color}" stroke-width="${f(2.6 - layer * 0.45)}" stroke-linecap="round"/>`;
  }).join("");
  const core = `<path d="M${p0.join(",")}Q${c.join(",")} ${p2.join(",")}" fill="none" stroke="#0f3d22" stroke-width="${f(thick * 0.5)}" stroke-linecap="round"/>`;

  // The lights, woven in: on the lower edge hanging down, on the upper edge standing up.
  const count = Math.max(5, Math.round(length / 26));
  let lights = "";
  for (let j = 0; j < count; j++) {
    const t = (j + 0.5) / count;
    const down = j % 2 === 0;
    const [x, y] = offset(t, girth(t) * (down ? 0.22 : -0.26));
    const tilt = (random() - 0.5) * 50 + (down ? 0 : 180);
    const i = j % BULBS.length;
    const twinkle = `--glow:${BULBS[i]};--delay:${f(-random() * 4)}s;--twinkle:${f(2.4 + random() * 1.8)}s`;
    lights += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(tilt)}) scale(2.3)">
      <g class="bulb" style="${twinkle}">
        <circle cx="0" cy="7.4" r="9" fill="url(#xmas-glow-${i})"/>
        <rect x="-1.9" y="-0.6" width="3.8" height="3.6" rx="0.8" fill="#3f3f46"/>
        <ellipse cx="0" cy="7.4" rx="3.3" ry="4.6" fill="${BULBS[i]}"/>
        <ellipse cx="-1.1" cy="6" rx="0.9" ry="1.7" fill="#fff" opacity=".6"/>
      </g>
    </g>`;
  }

  // A few baubles hanging under the garland, clear of the bow.
  const BOW_AT = 0.4;
  const baubles = (
    [
      [0.2, "#f43f5e", "#be123c"],
      [0.66, "#ffc93c", "#c98a12"],
      [0.84, "#f43f5e", "#be123c"],
    ] as const
  )
    .map(([t, color, dark]) => {
      const r = thick * 0.24;
      const [x, y] = offset(t, girth(t) * 0.3 + r * 1.1);
      return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${dark}"/>
        <circle cx="${f(x - r * 0.12)}" cy="${f(y - r * 0.12)}" r="${f(r * 0.86)}" fill="${color}"/>
        <ellipse cx="${f(x - r * 0.35)}" cy="${f(y - r * 0.4)}" rx="${f(r * 0.28)}" ry="${f(r * 0.18)}" fill="#fff" opacity=".8" transform="rotate(-35 ${f(x - r * 0.35)} ${f(y - r * 0.4)})"/>
        <rect x="${f(x - r * 0.3)}" y="${f(y - r * 1.2)}" width="${f(r * 0.6)}" height="${f(r * 0.36)}" rx="${f(r * 0.1)}" fill="#d4d4d8"/>`;
    })
    .join("");

  const knot = offset(BOW_AT, thick * 0.05);
  const bowSize = Math.min(shape.width * 0.25, width * 0.42);
  const bowMark = withBow ? bow(knot[0], knot[1], bowSize) : "";
  return `${core}${needles}${baubles}${lights}${bowMark}`;
}

// A ribbon bow `size` wide, its knot at (x, y): two loops, a knot and two tails with notched
// ends. Drawn 100 units wide, the left half mirrored for the right.
function bow(x: number, y: number, size: number) {
  const half = (flip: string, tail: string) => `<g transform="${flip}">
      <path d="M-3,3C-9,20-14,36-21,56L-13,51L-7,59C-1,40 3,22 5,4Z" fill="${tail}"/>
      <path d="M0,0C-14,-24-46,-31-49,-11C-51,8-25,12 0,0Z" fill="#f43f5e"/>
      <path d="M-3,-2C-14,-14-33,-18-39,-10C-33,-3-17,0-3,-2Z" fill="#be123c" opacity=".75"/>
      <path d="M-12,-14C-22,-22-36,-22-43,-13" fill="none" stroke="#fb7185" stroke-width="3" stroke-linecap="round"/>
    </g>`;
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${(size / 100).toFixed(3)})" style="filter:drop-shadow(0 3px 3px rgb(0 0 0 / 0.4))">
    ${half("", "#e11d48")}
    ${half("scale(-1 1)", "#be123c")}
    <rect x="-9" y="-9" width="18" height="18" rx="6" fill="#be123c"/>
    <rect x="-7" y="-8" width="13" height="14" rx="5" fill="#f43f5e"/>
    <path d="M-4,-5h6" stroke="#fb7185" stroke-width="2.4" stroke-linecap="round"/>
  </g>`;
}

// Snow on the rim or lid: a thick band along the rim's front with drips over it, and a thinner
// one along its back, leaving the opening between them clear for the gifts.
function snowTop(shape: JarShape, random: () => number) {
  const first = shape.outside[0];
  const last = shape.outside[shape.outside.length - 1];
  const x0 = Math.min(first.x, last.x) - 3;
  const x1 = Math.max(first.x, last.x) + 3;
  const y0 = (first.y + last.y) / 2;
  const rx = (x1 - x0) / 2;
  const cx = x0 + rx;
  // The rim seen from a little above: an ellipse this much flatter than it's wide.
  const ry = rx * 0.1;
  const rise = Math.max(9, Math.min(20, rx * 0.13));
  const arc = (x: number) => Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2));
  const taper = (x: number) =>
    Math.min(1, (rx - Math.abs(x - cx)) / (rx * 0.25)) ** 0.6;

  const front: XY[] = [[x0, y0 + 2]];
  for (let x = x0 + 8; x < x1 - 8; x += 9 + random() * 12) {
    const top = rise * (0.45 + random() * 0.55) * taper(x);
    front.push([x, y0 + ry * arc(x) - top]);
  }
  front.push([x1, y0 + 2]);
  for (let x = x1 - 6 - random() * 6; x > x0 + 6; x -= 7 + random() * 10) {
    const deep = random() < 0.3;
    const drip = rise * (deep ? 0.6 + random() * 0.5 : 0.15 + random() * 0.15);
    front.push([x, y0 + ry * arc(x) + drip * taper(x)]);
  }

  const back: XY[] = [[x0 + rx * 0.08, y0 - 1]];
  for (let x = x0 + rx * 0.15; x < x1 - rx * 0.15; x += 12 + random() * 12) {
    const top = rise * (0.3 + random() * 0.3) * taper(x);
    back.push([x, y0 - ry * arc(x) - top]);
  }
  back.push([x1 - rx * 0.08, y0 - 1]);
  for (let x = x1 - rx * 0.15; x > x0 + rx * 0.15; x -= 18) {
    back.push([x, y0 - ry * arc(x) + 2]);
  }
  return `<g style="${SNOW_SHADOW}">
    <path d="${closedCurve(back)}" fill="url(#xmas-snow)"/>
    <path d="${closedCurve(front)}" fill="url(#xmas-snow)"/>
  </g>`;
}

// A low drift round the jar's foot, wider than it, bluish underneath, with a couple of glints.
function snowbank(shape: JarShape, random: () => number) {
  const xs = shape.outside.map((p) => p.x);
  const bottom = Math.max(...shape.outside.map((p) => p.y));
  const foot = across(shape.outside, bottom - 4);
  const cx = shape.width / 2;
  const half = Math.min(
    shape.width * 0.55,
    Math.max(
      foot ? (foot.right - foot.left) * 0.8 : 0,
      (Math.max(...xs) - Math.min(...xs)) * 0.42,
    ),
  );
  const tall = shape.height * 0.09;
  const points: XY[] = [[cx - half, bottom + 3]];
  const LUMPS = 9;
  for (let i = 1; i < LUMPS; i++) {
    const u = i / LUMPS;
    const envelope = Math.sin(Math.PI * u) ** 0.45;
    points.push([
      cx - half + u * half * 2 + (random() - 0.5) * 10,
      bottom + 3 - tall * envelope * (0.6 + random() * 0.4),
    ]);
  }
  points.push(
    [cx + half, bottom + 3],
    [cx + half * 0.6, bottom + 7],
    [cx - half * 0.6, bottom + 7],
  );
  const glints = [0.3, 0.68]
    .map((u) => {
      const x = cx - half + u * half * 2;
      const y = bottom - tall * 0.45;
      return `<path d="M${f(x)},${f(y - 4)}l1,3 3,1-3,1-1,3-1-3-3-1 3-1Z" fill="#fff"/>`;
    })
    .join("");
  return `<g style="${SNOW_SHADOW}"><path d="${closedCurve(points)}" fill="url(#xmas-bank)"/>${glints}</g>`;
}

// The garland's row: bottom to top, so the first row as narrow as the narrowest is the lowest.
function garlandRow(shape: JarShape) {
  const rows: { y: number; left: number; right: number }[] = [];
  const from = shape.garlandY ?? shape.bodyTop;
  const to = shape.garlandY ?? shape.mouth.y + 4;
  for (let y = from; y >= to; y -= 2) {
    const row = across(shape.outside, y);
    if (row) rows.push({ y, ...row });
  }
  const narrowest = Math.min(...rows.map((row) => row.right - row.left));
  return rows.find((row) => row.right - row.left <= narrowest + 4);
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

function f(n: number) {
  return n.toFixed(1);
}

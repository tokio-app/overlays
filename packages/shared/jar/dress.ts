// The Christmas theme's dressing for a jar: a pine garland swagged round its neck with lights
// woven in, a few baubles and a red bow, snow on its rim or lid, and the jar sunk into snow.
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
 * SVG markup over the jar (`front`) and behind it (`back`), their viewBox the jar's box. The
 * garland hangs at the bottom of the neck, the lowest row between the mouth and the body's top
 * that's about as narrow as the narrowest, or at the jar's `garlandY`. `bow: false` leaves the bow
 * off, for a jar that has one.
 */
export function dressJar(
  shape: JarShape,
  { bow = true } = {},
): { front: string; back: string } {
  // Seeded by the jar, so a jar looks the same each time it's dressed.
  const random = seeded(Math.round(shape.width * 31 + shape.height));
  const base = sunk(shape, random);
  const parts = [
    base.front,
    garland(shape, random, bow),
    topSnow(shape, random),
  ];
  const glows = BULBS.map(
    (color, i) =>
      `<radialGradient id="xmas-glow-${i}"><stop offset="0" stop-color="${color}" stop-opacity=".7"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`,
  ).join("");
  const svg = (defs: string, body: string) =>
    `<svg viewBox="0 0 ${shape.width} ${shape.height}" aria-hidden="true"><defs>${defs}</defs>${body}</svg>`;
  const bank = (
    id: string,
  ) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#e6edf4"/><stop offset="1" stop-color="#a9bdd2"/>
    </linearGradient>`;
  return {
    front: svg(
      `${glows}
      <linearGradient id="xmas-snow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d5e0ea"/>
      </linearGradient>
      <linearGradient id="xmas-snow-top" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#eef3f8"/><stop offset="1" stop-color="#ffffff"/>
      </linearGradient>
      ${bank("xmas-bank")}`,
      parts.join(""),
    ),
    back: svg(bank("xmas-bank-back"), base.back),
  };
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

// Snow lying on the rim or lid, in perspective: a lumpy ring along its top (a pillow on a lid),
// thicker and rolled over the front, thin along the back, the opening inside left clear.
function topSnow(shape: JarShape, random: () => number) {
  const ring = topRing(shape);
  if (!ring) return "";
  const { outer, inner, front, span } = ring;
  const n = outer.length;
  const last = front.length - 1;
  const thick = Math.max(8, Math.min(18, span * 0.12));
  // A wavy rim's crests hold more snow than its troughs.
  const crest = outer.map(([, y], i) => {
    const around = (outer[(i + n - 2) % n][1] + outer[(i + 2) % n][1]) / 2;
    return Math.max(-0.75, Math.min(1, ((around - y) / 8) * 1.6));
  });
  // Soft pillows of different sizes along the ring, merging into one another.
  const pillows: { at: number; size: number; width: number }[] = [];
  for (let at = random() * 2; at < n; at += 2.2 + random() * 2.4) {
    pillows.push({ at, size: 0.5 + random() * 0.5, width: 1 + random() * 0.8 });
  }
  const lumps = outer.map((_, i) =>
    Math.max(
      ...pillows.map(({ at, size, width }) => {
        const gap = Math.min(Math.abs(i - at), n - Math.abs(i - at));
        return size * Math.exp(-((gap / width) ** 2));
      }),
    ),
  );
  const lift = outer.map(
    (_, i) =>
      thick * (0.3 + 0.7 * front[i]) * (0.4 + 0.8 * lumps[i]) * (1 + crest[i]),
  );
  const [cx, cy] = ring.center;
  const top = outer.map(([x, y], i): XY => {
    const d = Math.hypot(x - cx, y - cy) || 1;
    const bulge = 2 * lumps[i];
    return [x + ((x - cx) / d) * bulge, y + ((y - cy) / d) * bulge - lift[i]];
  });
  const hole = inner?.map(([x, y], i): XY => [x, y - lift[i] * 0.45]);
  // One or two soft overhangs over the front, never a row of icicles.
  const hangs = [0.25 + random() * 0.2, 0.6 + random() * 0.2].slice(
    0,
    random() < 0.5 ? 1 : 2,
  );
  const hang = (i: number) =>
    1 +
    hangs.reduce(
      (sum, at) => sum + thick * 0.5 * Math.exp(-(((i / last - at) * 10) ** 2)),
      0,
    );
  const roll = [
    ...top.slice(0, last + 1),
    ...outer
      .slice(0, last + 1)
      .map(([x, y], i): XY => [x, y + hang(i) * front[i]])
      .reverse(),
  ];
  const contact = outer
    .slice(0, last + 1)
    .map(([x, y]) => `${f(x)},${f(y + 1.5)}`)
    .join(" ");
  return `<g style="filter:drop-shadow(0 1px 1.5px rgb(30 41 59 / 0.35))">
    <polyline points="${contact}" fill="none" stroke="#64748b" stroke-width="3" stroke-linecap="round" opacity=".55" style="filter:blur(1.2px)"/>
    <path d="${closedCurve(roll)}" fill="url(#xmas-snow)"/>
    <path d="${closedCurve(top)}${hole ? closedCurve(hole) : ""}" fill="url(#xmas-snow-top)" fill-rule="evenodd"/>
  </g>`;
}

// The rim's top edge as a loop from its right tip round the front to its left tip and back round
// the back, with the opening's edge inside it, how much each point faces the front (0 to 1) and
// the rim's span.
function topRing(shape: JarShape) {
  if (shape.lip) {
    const { back, front } = shape.lip;
    const outer: XY[] = [
      ...[...front].reverse().map((p): XY => [p.x, p.y]),
      ...back.slice(1, -1).map((p): XY => [p.x, p.y]),
    ];
    const left = front[0];
    const right = front[front.length - 1];
    const center: XY = [
      (left.x + right.x) / 2,
      outer.reduce((sum, [, y]) => sum + y, 0) / outer.length,
    ];
    const last = front.length - 1;
    const facing = outer.map((_, i) =>
      i <= last ? Math.sin((Math.PI * i) / last) : 0,
    );
    // The fluted lip is thin glass: the snow on it is a narrow band along it.
    const k = 0.93;
    const inner = outer.map(([x, y]): XY => [
      center[0] + (x - center[0]) * k,
      center[1] + (y - center[1]) * k,
    ]);
    return {
      outer,
      inner,
      front: facing,
      center,
      span: (right.x - left.x) / 2,
    };
  }
  const rim = shape.rim;
  if (!rim) return undefined;
  const N = 44;
  const angles = Array.from({ length: N }, (_, i) => (Math.PI * 2 * i) / N);
  const outer = angles.map((a): XY => [
    rim.cx + rim.rx * Math.cos(a),
    rim.y + rim.ry * Math.sin(a),
  ]);
  const k = (rim.inner ?? 0) / rim.rx;
  const inner =
    rim.inner === undefined
      ? undefined
      : angles.map((a): XY => [
          rim.cx + rim.rx * k * Math.cos(a),
          rim.y + rim.ry * k * Math.sin(a),
        ]);
  return {
    outer,
    inner,
    // The first half, 0 to 180 degrees, is the front, from the right tip to the left.
    front: angles
      .map((a) => Math.max(0, Math.sin(a)))
      .slice(0, N / 2 + 1)
      .concat(angles.slice(N / 2 + 1).map(() => 0)),
    center: [rim.cx, rim.y] as XY,
    span: rim.rx,
  };
}

// The jar sunk into snow: the snow's surface meets it along its foot's front ellipse, raised off
// its bottom, piling up a little against it and sloping away on both sides. Its back half goes
// behind the jar (`back`), to show faintly through glass.
function sunk(shape: JarShape, random: () => number) {
  const bottom = Math.max(...shape.outside.map((p) => p.y));
  const floor = Math.max(...shape.outline.map((p) => p.y));
  // About a tenth of the jar's height, but no higher than just over its floor, so the gifts
  // resting there still show.
  const front = Math.min(
    bottom - 6,
    Math.max(bottom - shape.height * 0.1, floor - 6),
  );
  const cx = shape.width / 2;
  const foot = across(shape.outside, bottom - 4);
  const footHalf = foot ? (foot.right - foot.left) / 2 : shape.width * 0.3;
  // The level's ellipse round the jar, as flat as a rim seen from a little above.
  let rx = footHalf;
  let ry = rx * 0.09;
  const level = front - ry;
  const row = across(shape.outside, level);
  if (row) {
    rx = (row.right - row.left) / 2 + 1;
    ry = rx * 0.09;
  }
  const cy = front - ry;
  const reach = Math.min(
    shape.width * 0.75,
    Math.max(footHalf * 1.4, rx + shape.width * 0.22),
  );
  const ground = bottom + 5;
  const arc = (x: number) => Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2));

  // The front: its far ends on the ground, mounds rising to the jar's sides, the ridge along the
  // front of the foot, and the ground under it.
  const side = (sign: -1 | 1): XY[] => {
    const points: XY[] = [];
    // From the far end, where the drift meets the ground, up to the jar's side.
    for (let u = 0.85; u > 0.06; u -= 0.14 + random() * 0.06) {
      const x = cx + sign * (rx + (reach - rx) * u);
      const rise = (ground - front + 6) * (1 - u) ** 1.2;
      points.push([x, ground - rise * (0.85 + random() * 0.3)]);
    }
    points.push([cx + sign * rx, front - 6 - random() * 3]);
    return points;
  };
  const ridge: XY[] = [];
  for (let x = cx - rx + 10; x < cx + rx - 10; x += 12 + random() * 10) {
    ridge.push([x, cy + ry * arc(x) - 2 - random() * 4]);
  }
  const left = side(-1);
  const right = side(1).reverse();
  const frontPoints: XY[] = [
    [cx - reach, ground - 1],
    ...left,
    [cx - rx + 2, front - 3],
    ...ridge,
    [cx + rx - 2, front - 3],
    ...right,
    [cx + reach, ground - 1],
    [cx + reach * 0.55, ground + 4],
    [cx, ground + 6],
    [cx - reach * 0.55, ground + 4],
  ];
  const contact = ridge
    .map(([x]) => `${f(x)},${f(cy + ry * arc(x) - 3)}`)
    .join(" ");
  const glints = [-0.75, 0.7]
    .map((u) => {
      const x = cx + u * (rx + (reach - rx) * 0.4);
      const y = cy + 6;
      return `<path d="M${f(x)},${f(y - 4)}l1,3 3,1-3,1-1,3-1-3-3-1 3-1Z" fill="#fff"/>`;
    })
    .join("");

  // The back: the level's far side, seen through the glass.
  const backPoints: XY[] = [[cx - rx + 2, front - 4]];
  for (let x = cx - rx + 8; x < cx + rx - 8; x += 16 + random() * 10) {
    backPoints.push([x, front - 6 - ry * 1.4 * arc(x) - random() * 4]);
  }
  backPoints.push([cx + rx - 2, front - 4]);
  for (let x = cx + rx - 12; x > cx - rx + 12; x -= 24) {
    backPoints.push([x, cy + ry * arc(x) + 4]);
  }

  return {
    front: `<polyline points="${contact}" fill="none" stroke="#475569" stroke-width="4" stroke-linecap="round" opacity=".5" style="filter:blur(1.5px)"/>
      <g style="${SNOW_SHADOW}"><path d="${closedCurve(frontPoints)}" fill="url(#xmas-bank)"/>${glints}</g>`,
    back: `<path d="${closedCurve(backPoints)}" fill="url(#xmas-bank-back)" opacity=".55"/>`,
  };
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

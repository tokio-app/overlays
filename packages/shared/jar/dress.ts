// The Christmas theme's dressing for a jar: a pine garland swagged round its neck with lights
// woven in, a few baubles and a red bow, snow on its rim or lid, and the jar sunk into snow.
// Worked out from the jar's silhouette, so it fits every design. Only drawn: the gifts never
// touch it.
import { closedCurve, seeded } from "../christmas/cap";
import type { JarShape, Point } from "./types";

// The kit's bulb colors (christmas/lights.ts), so the jars' lights match the other overlays'.
const BULBS = ["#f43f5e", "#ffc93c", "#4ade80", "#7dd3fc"];
const PINE = ["#14532d", "#1f7a4a", "#2f9e63"];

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
      </linearGradient>`,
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

// Snow lying on the rim, in perspective: a ring along its top ellipse that's uneven on purpose,
// with two or three thick pillows mostly on the front, thin stretches and a bare gap or two between
// them, one soft overhang on the front, and the opening inside left clear.
function topSnow(shape: JarShape, random: () => number) {
  if (shape.lip) return lipSnow(shape.lip, random);
  const rim = shape.rim;
  if (!rim) return "";
  const N = 48;
  const angles = Array.from({ length: N }, (_, i) => (Math.PI * 2 * i) / N);
  // 0 to 180 degrees is the front, from the right end to the left.
  const facing = angles.map((a) => Math.max(0, Math.sin(a)));
  const bump = (i: number, at: number, width: number) => {
    const gap = Math.min(Math.abs(i - at), N - Math.abs(i - at));
    return Math.exp(-((gap / width) ** 2));
  };
  const thick = Math.max(10, Math.min(24, rim.rx * 0.16));
  // The pillows: two on the front, one anywhere.
  const pillows = [
    { at: 4 + random() * 7, size: 0.8 + random() * 0.4, width: 1.8 + random() },
    {
      at: 13 + random() * 7,
      size: 0.8 + random() * 0.4,
      width: 1.8 + random(),
    },
    { at: random() * N, size: 0.5 + random() * 0.4, width: 1.5 + random() },
  ];
  // The bare gaps, on the sides or the back.
  const gaps = [26 + random() * 6, 38 + random() * 8].slice(
    0,
    random() < 0.5 ? 1 : 2,
  );
  const cover = angles.map((_, i) =>
    Math.max(0, 1 - Math.max(...gaps.map((at) => bump(i, at, 1.1))) * 1.15),
  );
  const lift = angles.map(
    (_, i) =>
      thick *
      (0.3 + 0.7 * facing[i]) *
      (0.3 +
        Math.max(
          ...pillows.map(({ at, size, width }) => size * bump(i, at, width)),
        )) *
      cover[i],
  );
  const k = (rim.inner ?? 0) / rim.rx;
  // The snow's band on the rim, pinched to nothing at the gaps.
  const point = (a: number, r: number): XY => [
    rim.cx + rim.rx * r * Math.cos(a),
    rim.y + rim.ry * r * Math.sin(a),
  ];
  const mid = (1 + k) / 2;
  const jitter = angles.map(() => (random() - 0.5) * 0.035);
  const outer = angles.map((a, i) => {
    const r = mid + (1 - mid) * cover[i] + (0.015 * cover[i] * lift[i]) / thick;
    const [x, y] = point(a, r);
    return [x, y - lift[i]] as XY;
  });
  const inner = angles.map((a, i) => {
    const r = mid - (mid - k) * cover[i] + jitter[i] * cover[i];
    const [x, y] = point(a, r);
    return [x, y - lift[i] * 0.45] as XY;
  });
  // One soft overhang, under the biggest front pillow.
  const hangAt =
    pillows[0].size > pillows[1].size ? pillows[0].at : pillows[1].at;
  const last = N / 2;
  const rollBottom = angles
    .slice(0, last + 1)
    .map((a, i): XY => {
      const [x, y] = point(a, 1);
      return [
        x,
        y + (1 + thick * 0.6 * bump(i, hangAt, 1.6)) * facing[i] * cover[i],
      ];
    })
    .reverse();
  const roll = [...outer.slice(0, last + 1), ...rollBottom];
  const contact = angles
    .slice(0, last + 1)
    .map((a, i) => (cover[i] > 0.3 ? point(a, 1) : undefined))
    .filter((p) => p !== undefined)
    .map(([x, y]) => `${f(x)},${f(y + 1.5)}`)
    .join(" ");
  return `<g style="filter:drop-shadow(0 1px 1.5px rgb(30 41 59 / 0.35))">
    <polyline points="${contact}" fill="none" stroke="#64748b" stroke-width="3" stroke-linecap="round" opacity=".5" style="filter:blur(1.2px)"/>
    <path d="${closedCurve(roll)}" fill="url(#xmas-snow)"/>
    <path d="${closedCurve(outer)}${rim.inner === undefined ? "" : closedCurve(inner)}" fill="url(#xmas-snow-top)" fill-rule="evenodd"/>
  </g>`;
}

// Snow on a fluted lip: a soft pillow on each crest, rolled a little over the front ones, and the
// troughs between left bare.
function lipSnow(lip: { back: Point[]; front: Point[] }, random: () => number) {
  const along = (line: Point[], x: number) => {
    for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]];
      if (x <= q.x) return p.y + ((x - p.x) / (q.x - p.x || 1)) * (q.y - p.y);
    }
    return line[line.length - 1].y;
  };
  const crests = (line: Point[]) =>
    line.filter(
      (p, i) =>
        i > 0 &&
        i < line.length - 1 &&
        p.y < line[i - 1].y &&
        p.y <= line[i + 1].y,
    );
  const span = lip.front[lip.front.length - 1].x - lip.front[0].x;
  const mound = (
    line: Point[],
    x: number,
    width: number,
    height: number,
    hang: number,
  ) => {
    const top: XY[] = [];
    const base: XY[] = [];
    // A round dome over the crest, its ends settling onto the lip on either side.
    const crestY = along(line, x);
    const lean = (random() - 0.5) * 0.2;
    for (let s = 0; s <= 1.001; s += 0.125) {
      const px = x + (s - 0.5) * width;
      const y = along(line, px);
      const u = Math.min(1, Math.max(-1, 2 * s - 1 - lean));
      const dome = crestY + height * 0.2 - height * Math.sqrt(1 - u * u);
      top.push([px, Math.min(y, dome)]);
      base.push([px, y + hang * Math.sin(Math.PI * s) ** 2]);
    }
    return `<path d="${closedCurve([...top, ...base.reverse()])}" fill="url(#xmas-snow)"/>`;
  };
  const size = span / 380;
  const back = crests(lip.back).map((p) =>
    mound(
      lip.back,
      p.x,
      (40 + random() * 8) * size,
      (8 + random() * 3) * size,
      0,
    ),
  );
  // The tips are left bare: a pillow there would follow the steep edge into a spike.
  const front = crests(lip.front).map((p) =>
    mound(
      lip.front,
      p.x,
      (58 + random() * 10) * size,
      (14 + random() * 4) * size,
      4 * size,
    ),
  );
  return `<g style="filter:drop-shadow(0 1px 1.5px rgb(30 41 59 / 0.35))">${back.join("")}${front.join("")}</g>`;
}

// The jar sunk into a drift. In front, the snow's edge follows the foot's front ellipse at the
// contact height, so the jar goes down into it. At each side the snow is piled against the jar and
// rolls away to the ground in smaller and smaller lumps. It's all round blobs over one gradient,
// so the drift has no points or straight slopes. Its far half goes behind the jar (`back`), to
// show faintly through glass. A jar on a thin foot and a stem (the candy jar) sinks only its foot
// and the stem's lower half: the snow's level is the stem's middle, below the body, and reaches
// past the foot.
function sunk(shape: JarShape, random: () => number) {
  const bottom = Math.max(...shape.outside.map((p) => p.y));
  const floor = Math.max(...shape.outline.map((p) => p.y));
  const cx = shape.width / 2;
  const halfAt = (y: number) => {
    const row = across(shape.outside, y);
    return row ? (row.right - row.left) / 2 : 0;
  };
  const stem = stemOf(shape, bottom, halfAt);
  // The level's ellipse round the jar, as flat as a rim seen from a little above.
  let rx: number;
  let cy: number;
  if (stem) {
    rx = stem.foot + 6;
    cy = stem.y;
  } else {
    // About a tenth of the jar's height, but no higher than just over its floor, so the gifts
    // resting there still show.
    const front = Math.min(
      bottom - 6,
      Math.max(bottom - shape.height * 0.1, floor - 6),
    );
    rx = halfAt(bottom - 4) || shape.width * 0.3;
    const level = halfAt(front - rx * 0.09);
    if (level) rx = level + 1;
    cy = front - rx * 0.09;
  }
  const ry = rx * 0.09;
  // Where the snow meets the jar, for the contact shadow: the stem, or the whole level.
  const meets = stem ? halfAt(cy) : rx;
  const ground = bottom + 4;
  const arc = (x: number) => Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2));
  // How tall the snow stands at the jar's sides.
  const tall = ground - cy;

  // Blobs stand on the ground, which cuts off their lower halves.
  const blobs = [
    `<path d="M${f(cx - rx)},${f(ground + 8)}V${f(cy)}A${f(rx)},${f(ry)} 0 0 0 ${f(cx + rx)},${f(cy)}V${f(ground + 8)}Z"/>`,
  ];
  const blob = (x: number, height: number, width: number, y = ground) =>
    blobs.push(
      `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(width)}" ry="${f(height)}"/>`,
    );
  // A few soft lumps along the front arc.
  for (
    let x = cx - rx * 0.75;
    x < cx + rx * 0.75;
    x += rx * (0.3 + random() * 0.3)
  ) {
    const height = tall * (0.05 + random() * 0.06);
    blob(x, height, height * (2.4 + random()), cy + ry * arc(x) + height * 0.4);
  }
  // At each side, a shoulder piled against the jar, then two smaller lumps down to the ground.
  let reach = rx;
  for (const sign of [-1, 1]) {
    const h1 = tall * (1.06 + random() * 0.1);
    const w1 = h1 * (1.3 + random() * 0.3);
    const x1 = cx + sign * (rx - w1 * 0.15);
    const h2 = h1 * (0.55 + random() * 0.1);
    const w2 = h2 * (1.5 + random() * 0.4);
    const x2 = x1 + sign * (w1 * 0.62 + random() * 4);
    const h3 = h1 * (0.28 + random() * 0.08);
    const w3 = h3 * (1.8 + random() * 0.5);
    const x3 = x2 + sign * (w2 * 0.72 + random() * 4);
    blob(x1, h1, w1);
    blob(x2, h2, w2);
    blob(x3, h3, w3);
    reach = Math.max(reach, Math.abs(x3 - cx) + w3);
  }
  const top = ground - tall * 1.2;
  const edgeX = reach + 20;
  const contact: string[] = [];
  for (let x = cx - meets + 6; x < cx + meets - 6; x += 6) {
    contact.push(`${f(x)},${f(cy + ry * arc(x) - 3)}`);
  }

  // The far half: the level's back, seen through the glass, or past a stem in plain sight.
  const backPoints: XY[] = [[cx - rx + 2, cy + 1]];
  for (let x = cx - rx + 8; x < cx + rx - 8; x += 16 + random() * 10) {
    backPoints.push([x, cy - ry * arc(x) - 2 - random() * 3]);
  }
  backPoints.push([cx + rx - 2, cy + 1]);
  for (let x = cx + rx - 12; x > cx - rx + 12; x -= 24) {
    backPoints.push([x, cy + ry * arc(x) + 3]);
  }

  return {
    front: `<linearGradient id="xmas-drift" gradientUnits="userSpaceOnUse" x1="0" y1="${f(top)}" x2="0" y2="${f(ground)}">
        <stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#f1f5f9"/><stop offset=".8" stop-color="#d6e0eb"/><stop offset="1" stop-color="#b6c7d9"/>
      </linearGradient>
      <clipPath id="xmas-drift-ground"><path d="M${f(cx - edgeX)},${f(top - 20)}H${f(cx + edgeX)}V${f(ground)}Q${f(cx)},${f(ground + 6)} ${f(cx - edgeX)},${f(ground)}Z"/></clipPath>
      <ellipse cx="${f(cx)}" cy="${f(ground + 2)}" rx="${f(reach * 0.95)}" ry="5" fill="#3b4a63" opacity=".4" style="filter:blur(3px)"/>
      <polyline points="${contact.join(" ")}" fill="none" stroke="#7f93ad" stroke-width="3" stroke-linecap="round" opacity=".55" style="filter:blur(1.5px)"/>
      <g fill="url(#xmas-drift)" clip-path="url(#xmas-drift-ground)">${blobs.join("")}</g>`,
    back: `<path d="${closedCurve(backPoints)}" fill="url(#xmas-bank-back)" opacity="${stem ? 1 : 0.55}"/>`,
  };
}

// A thin foot under a stem: from the bottom up, within the bottom 8% of the jar, the first row much
// narrower than the foot below it. The stem runs up from there while it stays that narrow; its
// middle is where the snow stops. Null for a jar without one.
function stemOf(
  shape: JarShape,
  bottom: number,
  halfAt: (y: number) => number,
) {
  let foot = 0;
  for (let y = bottom - 2; y > bottom - shape.height * 0.08; y -= 2) {
    const half = halfAt(y);
    if (half >= foot) {
      foot = half;
    } else if (half < foot * 0.6) {
      let top = y;
      while (top > y - shape.height * 0.2) {
        const above = halfAt(top - 2);
        if (!above || above >= foot * 0.6) break;
        top -= 2;
      }
      return { y: (y + top) / 2, foot };
    }
  }
  return null;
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

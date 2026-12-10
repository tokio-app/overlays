// A cap of snow resting on an element's top edge: a drift that rises above the edge and drips a
// little over it. Redrawn when the element's size changes, in the same shape each time.

const SVG = "http://www.w3.org/2000/svg";
let caps = 0;

/** Puts snow on `el`, which must not clip what overflows it. Returns a function that removes it. */
export function snowCap(el: HTMLElement): () => void {
  const svg = document.createElementNS(SVG, "svg");
  svg.classList.add("snowcap");
  svg.setAttribute("aria-hidden", "true");
  caps += 1;
  const id = `snowcap-${caps}`;
  const seed = caps * 7919;
  el.append(svg);
  if (getComputedStyle(el).position === "static") {
    el.style.position = "relative";
  }

  function draw() {
    const width = el.offsetWidth;
    const tall = el.offsetHeight;
    if (!width || !tall) return;
    const style = getComputedStyle(el);
    const radius = Math.min(
      parseFloat(style.borderTopLeftRadius) || 0,
      tall / 2,
    );
    // How thick the snow is, and how far its drips reach below the edge.
    const rise = Math.max(6, Math.min(20, tall * 0.22));
    const drip = rise * 0.55;
    const inset = radius * 0.3;
    // How far the top edge drops at the drift's ends, where a rounded corner starts curving.
    const drop = radius - Math.sqrt(radius ** 2 - (radius - inset) ** 2);
    const height = rise + drop + drip;
    svg.setAttribute("width", `${width}`);
    svg.setAttribute("height", `${height}`);
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    // Inline too, so an overlay's own `svg { width: 100% }` can't stretch it.
    svg.style.width = `${width}px`;
    svg.style.height = `${height}px`;
    svg.style.left = `${-(parseFloat(style.borderLeftWidth) || 0)}px`;
    svg.style.top = `${-rise - (parseFloat(style.borderTopWidth) || 0)}px`;
    svg.innerHTML = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d5e0ea"/>
    </linearGradient></defs>
    <path d="${drift(width, radius, inset, rise, drip, seeded(seed))}" fill="url(#${id})"/>`;
  }

  const observer = new ResizeObserver(draw);
  observer.observe(el);
  draw();
  return () => {
    observer.disconnect();
    svg.remove();
  };
}

// The drift's outline: mounds along the top, thinning to its ends on the rounded corners, and
// drips under the edge. y = rise is the element's top edge.
function drift(
  width: number,
  radius: number,
  inset: number,
  rise: number,
  drip: number,
  random: () => number,
): string {
  const left = inset;
  const right = width - inset;
  // Where the element's top edge is at x, lower on its rounded corners.
  const edge = (x: number) => {
    const into = Math.max(radius - x, x - (width - radius), 0);
    return rise + radius - Math.sqrt(Math.max(radius ** 2 - into ** 2, 0));
  };
  // The snow thins over its last stretch at each end.
  const taper = (x: number) =>
    Math.min(1, (x - left) / (rise * 2.5), (right - x) / (rise * 2.5)) ** 0.7;
  const points: [number, number][] = [[left, edge(left) + drip * 0.3]];
  for (
    let x = left + rise * 0.6;
    x < right - rise * 0.6;
    x += 10 + random() * 14
  ) {
    points.push([x, edge(x) - rise * (0.45 + random() * 0.55) * taper(x)]);
  }
  points.push([right, edge(right) + drip * 0.3]);
  for (let x = right - 6 - random() * 6; x > left + 6; x -= 7 + random() * 10) {
    const deep = random() < 0.3;
    points.push([
      x,
      edge(x) + drip * (deep ? 0.55 + random() * 0.45 : 0.12 + random() * 0.15),
    ]);
  }
  return closedCurve(points);
}

// A smooth closed path through the points (Catmull-Rom as cubic Béziers).
export function closedCurve(points: [number, number][]): string {
  const n = points.length;
  const at = (i: number) => points[(i + n) % n];
  const xy = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`;
  let d = `M${xy(...at(0))}`;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${xy(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)} ${xy(
      p2[0] - (p3[0] - p1[0]) / 6,
      p2[1] - (p3[1] - p1[1]) / 6,
    )} ${xy(...p2)}`;
  }
  return `${d}Z`;
}

// The same numbers for the same seed, so a redraw keeps the drift's shape.
export function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

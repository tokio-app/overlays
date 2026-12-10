// A string of Christmas lights, sagging between hooks, its bulbs twinkling out of step.

const COLORS = ["#f43f5e", "#ffc93c", "#4ade80", "#7dd3fc"];
// The wire's top, and a bulb's length with its cap.
const TOP = 2;
const BULB = 12;

/**
 * The lights as SVG markup, `width` px wide, sagging about every 180 px. `scale` sizes the bulbs
 * and their spacing.
 */
export function lightString(width: number, scale = 1): string {
  const sags = Math.max(1, Math.round(width / (180 * scale)));
  const span = width / sags;
  const depth = Math.min(18 * scale, 5 * scale + span * 0.07);
  const height = TOP + depth + BULB * scale + 2;
  let wire = `M0,${TOP}`;
  let bulbs = "";
  let n = 0;
  for (let i = 0; i < sags; i++) {
    const x0 = i * span;
    const x2 = x0 + span;
    const cx = x0 + span / 2;
    const cy = TOP + depth * 2;
    wire += `Q${cx.toFixed(1)},${cy.toFixed(1)} ${x2.toFixed(1)},${TOP}`;
    const count = Math.max(2, Math.round(span / (30 * scale)));
    for (let j = 1; j <= count; j++) {
      const t = j / (count + 1);
      const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t ** 2 * x2;
      const y = (1 - t) ** 2 * TOP + 2 * (1 - t) * t * cy + t ** 2 * TOP;
      // The wire's slope there. The bulb hangs partway between straight down and square to it.
      const angle =
        (Math.atan2(
          2 * (1 - t) * (cy - TOP) + 2 * t * (TOP - cy),
          2 * (1 - t) * (cx - x0) + 2 * t * (x2 - cx),
        ) *
          180) /
        Math.PI;
      const color = COLORS[n++ % COLORS.length];
      const twinkle = `--glow:${color};--delay:${(-Math.random() * 4).toFixed(2)}s;--twinkle:${(2.4 + Math.random() * 1.8).toFixed(2)}s`;
      bulbs += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(angle * 0.6).toFixed(1)}) scale(${scale.toFixed(2)})">
        <g class="bulb" style="${twinkle}">
          <rect x="-1.9" y="-0.6" width="3.8" height="3.6" rx="0.8" fill="#3f3f46"/>
          <ellipse cx="0" cy="7.4" rx="3.3" ry="4.6" fill="${color}"/>
          <ellipse cx="-1.1" cy="6" rx="0.9" ry="1.7" fill="#fff" opacity=".6"/>
        </g>
      </g>`;
    }
  }
  return `<svg width="${width}" height="${height.toFixed(1)}" viewBox="0 0 ${width} ${height.toFixed(1)}" aria-hidden="true">
    <path d="${wire}" fill="none" stroke="#4b5a50" stroke-width="${(1.4 * scale).toFixed(1)}" stroke-linecap="round"/>${bulbs}
  </svg>`;
}

/**
 * Hangs the lights above `el`, their lowest bulbs just over its top edge, inset from rounded
 * corners. `el` must not clip what overflows it. Returns a function that takes them down.
 */
export function hangLights(el: HTMLElement): () => void {
  const holder = document.createElement("div");
  holder.className = "xmas-lights";
  holder.setAttribute("aria-hidden", "true");
  el.append(holder);
  if (getComputedStyle(el).position === "static") {
    el.style.position = "relative";
  }

  let drawn = "";
  function draw() {
    const width = el.offsetWidth;
    const size = `${width}x${el.offsetHeight}`;
    if (!width || size === drawn) return;
    drawn = size;
    const radius = Math.min(
      parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0,
      el.offsetHeight / 2,
    );
    const inset = radius * 0.5;
    holder.style.left = `${inset}px`;
    // Bigger bulbs on a taller element, as on a card scaled up by the Size setting.
    const scale = Math.min(2, Math.max(1, el.offsetHeight / 80));
    holder.innerHTML = lightString(Math.round(width - inset * 2), scale);
  }

  const observer = new ResizeObserver(draw);
  observer.observe(el);
  draw();
  return () => {
    observer.disconnect();
    holder.remove();
  };
}

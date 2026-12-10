// The Christmas theme's pictures, drawn for the overlays. Santa's red is Tokio's Rose.

export const SANTA_HAT = `<svg viewBox="0 0 100 86" aria-hidden="true">
  <path d="M12 66C14 40 30 15 54 10c20-4 34 10 37 32l-7 2c-2-8-6-13-12-14 6 12 11 22 14 36z" fill="#f43f5e"/>
  <path d="M72 30c6 12 11 22 14 36H74c-1-14-2-26-2-36z" fill="#be123c"/>
  <path d="M54 10c20-4 34 10 37 32l-7 2c-4-16-14-26-30-34z" fill="#fb7185" opacity=".5"/>
  <rect x="5" y="58" width="90" height="22" rx="11" fill="#f8fafc"/>
  <rect x="9" y="70" width="82" height="9" rx="4.5" fill="#d5e0ea"/>
  <circle cx="89" cy="46" r="10" fill="#f8fafc"/>
  <circle cx="91" cy="49" r="6" fill="#d5e0ea" opacity=".8"/>
</svg>`;

// Stroked in the page's color: `color` on the icon's container sets it.
export const SNOWFLAKE = `<svg viewBox="-12 -12 24 24" aria-hidden="true">
  <g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
    <path d="M0 0V-10M0-6l-3-3M0-6l3-3"/>
    <path d="M0 0V-10M0-6l-3-3M0-6l3-3" transform="rotate(60)"/>
    <path d="M0 0V-10M0-6l-3-3M0-6l3-3" transform="rotate(120)"/>
    <path d="M0 0V-10M0-6l-3-3M0-6l3-3" transform="rotate(180)"/>
    <path d="M0 0V-10M0-6l-3-3M0-6l3-3" transform="rotate(240)"/>
    <path d="M0 0V-10M0-6l-3-3M0-6l3-3" transform="rotate(300)"/>
  </g>
</svg>`;

/** A sprig of holly: two spiky leaves and three berries. */
export function holly(): string {
  const leaf = hollyLeaf();
  return `<svg viewBox="-34 -24 68 36" aria-hidden="true">
    <g fill="#1f7a4a" stroke="#14532d" stroke-width="1.2" stroke-linejoin="round">
      <path d="${leaf}" transform="rotate(-152) translate(3 0)"/>
      <path d="${leaf}" transform="rotate(-28) translate(3 0)"/>
    </g>
    <g stroke="#14532d" stroke-width="1" opacity=".7">
      <path d="M3 0H29" transform="rotate(-152)"/>
      <path d="M3 0H29" transform="rotate(-28)"/>
    </g>
    <g fill="#f43f5e" stroke="#9f1239" stroke-width="1">
      <circle cx="-4.6" cy="2.6" r="4.6"/><circle cx="4.6" cy="2.6" r="4.6"/><circle cx="0" cy="-3.4" r="4.6"/>
    </g>
    <g fill="#fff" opacity=".7">
      <circle cx="-6" cy="1.2" r="1.2"/><circle cx="3.2" cy="1.2" r="1.2"/><circle cx="-1.4" cy="-4.8" r="1.2"/>
    </g>
  </svg>`;
}

// One leaf along the x axis, 32 px long, with three spikes on each side and one at the tip.
function hollyLeaf(): string {
  const length = 32;
  const spikes = 4;
  const edge = (x: number) => 7.5 * Math.sin((Math.PI * x) / length) ** 0.8;
  const xy = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`;
  let d = "M0,0";
  for (let i = 1; i <= spikes; i++) {
    const x = (length * i) / spikes;
    const middle = (length * (i - 0.5)) / spikes;
    d += `Q${xy(middle, -edge(middle) * 0.45)} ${xy(x, i === spikes ? 0 : -edge(x))}`;
  }
  for (let i = spikes - 1; i >= 0; i--) {
    const x = (length * i) / spikes;
    const middle = (length * (i + 0.5)) / spikes;
    d += `Q${xy(middle, edge(middle) * 0.45)} ${xy(x, i === 0 ? 0 : edge(x))}`;
  }
  return `${d}Z`;
}

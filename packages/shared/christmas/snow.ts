// Light snow behind the overlay. Each flake fades in, drifts down and fades out before it has
// fallen far, so a browser source of any size shows no edge where the snow starts or stops.

export interface Snowfall {
  stop(): void;
}

interface Flake {
  x: number;
  y: number;
  radius: number;
  // Px per second.
  speed: number;
  // How far and how fast it sways from side to side.
  sway: number;
  phase: number;
  // Seconds since it appeared, and how long it lasts.
  age: number;
  life: number;
  // Its brightest, while it's neither fading in nor out.
  alpha: number;
}

const FADE_IN = 0.2;
const FADE_OUT = 0.3;

export function snowfall(host: HTMLElement): Snowfall {
  const canvas = document.createElement("canvas");
  canvas.className = "snowfall";
  canvas.setAttribute("aria-hidden", "true");
  host.prepend(canvas);
  const context = canvas.getContext("2d")!;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let width = 0;
  let height = 0;
  let flakes: Flake[] = [];
  let frame = 0;
  let last = 0;

  function flake(): Flake {
    const radius = 1.4 + Math.random() * 2.4;
    // Bigger flakes are nearer: brighter and faster.
    const near = (radius - 1.4) / 2.4;
    return {
      x: Math.random() * width,
      y: Math.random() * height * 0.85,
      radius,
      speed: 14 + near * 26 + Math.random() * 8,
      sway: 6 + Math.random() * 14,
      phase: Math.random() * Math.PI * 2,
      age: 0,
      life: 4 + Math.random() * 6,
      alpha: 0.45 + near * 0.45,
    };
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    // About one flake per 16,000 px², so a small source still gets a few.
    const count = Math.round(
      Math.min(110, Math.max(10, (width * height) / 16000)),
    );
    flakes = Array.from({ length: count }, () => {
      const one = flake();
      // Spread the first ones through their lives, so they don't all fade in at once.
      one.age = Math.random() * one.life;
      return one;
    });
    if (still) draw(0);
  }

  function draw(seconds: number) {
    context.clearRect(0, 0, width, height);
    for (const one of flakes) {
      one.age += seconds;
      if (one.age >= one.life) Object.assign(one, flake());
      one.y += one.speed * seconds;
      const t = one.age / one.life;
      const fade =
        t < FADE_IN ? t / FADE_IN : t > 1 - FADE_OUT ? (1 - t) / FADE_OUT : 1;
      const x = one.x + Math.sin(one.phase + one.age * 0.9) * one.sway;
      const glow = context.createRadialGradient(
        x,
        one.y,
        0,
        x,
        one.y,
        one.radius,
      );
      glow.addColorStop(0, `rgba(248, 250, 252, ${one.alpha * fade})`);
      glow.addColorStop(0.55, `rgba(248, 250, 252, ${one.alpha * fade * 0.8})`);
      glow.addColorStop(1, "rgba(248, 250, 252, 0)");
      context.fillStyle = glow;
      context.beginPath();
      context.arc(x, one.y, one.radius, 0, Math.PI * 2);
      context.fill();
    }
  }

  function tick(now: number) {
    // A long gap (a hidden page) moves the snow as if a frame had passed.
    const seconds = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    draw(seconds);
    frame = requestAnimationFrame(tick);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  if (!still) frame = requestAnimationFrame(tick);

  return {
    stop() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.remove();
    },
  };
}

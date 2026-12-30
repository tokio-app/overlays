import {
  applyTheme,
  readTheme,
  santaHat,
  type Theme,
} from "@tokio-overlays/shared/christmas";
import { snowCap } from "@tokio-overlays/shared/christmas/cap";
import "@tokio-overlays/shared/christmas/style.css";
import { css, mix, parseColor } from "@tokio-overlays/shared/color";
import { decorateWith } from "@tokio-overlays/shared/decorations";
import { dressJar } from "@tokio-overlays/shared/jar/dress";
import { startPictureJar } from "@tokio-overlays/shared/jar/pictures/app";
import { STAR } from "./icons";
import { DEFAULT_JAR, JARS } from "./jars";
import type { GlowJar } from "./jars/types";
import "./style.css";

const jarBack = document.getElementById("jar-back")!;
const jarFront = document.getElementById("jar-front")!;
const sparkleLayer = document.getElementById("sparkles")!;
const tag = document.getElementById("tag")!;
// The Christmas theme's pieces, hidden by its style.css unless the theme is on.
const jarLightsLayer = document.createElement("div");
jarLightsLayer.className = "jar xmas-lights";
jarLightsLayer.setAttribute("aria-hidden", "true");
jarFront.after(jarLightsLayer);
// The snow behind the jar, which shows through the glass.
const jarSnowLayer = document.createElement("div");
jarSnowLayer.className = "jar xmas-lights";
jarSnowLayer.setAttribute("aria-hidden", "true");
jarBack.before(jarSnowLayer);
snowCap(document.getElementById("total")!);
santaHat(document.getElementById("tag-photo")!.parentElement!);

let accent = "#f43f5e";
let theme: Theme = "standard";

await startPictureJar({
  id: "glow-jar",
  jars: JARS,
  defaultJar: DEFAULT_JAR,
  // The keys are the field ids in config.yaml.
  readConfig: (config) => {
    theme = readTheme(config.theme, theme);
    applyTheme(theme);
    if (typeof config.accent_color === "string") accent = config.accent_color;
    const colors = {
      "--text-color": config.text_color,
      "--coin-color": config.coin_color,
    };
    for (const [property, value] of Object.entries(colors)) {
      if (typeof value === "string") {
        document.documentElement.style.setProperty(property, value);
      }
    }
  },
  // The tag's cord is like what the jar is tied with.
  dressJar: (design) => {
    tag.dataset.cord = design.cord;
    // The tag already hangs from a bow.
    const dressed = dressJar(design, { bow: false });
    jarLightsLayer.innerHTML = dressed.front;
    jarSnowLayer.innerHTML = dressed.back;
    showSparkles(design);
  },
  dressBubble: snowCap,
  // The main color's tones, lighter where the light falls and darker below, and its glow, for the
  // CSS. The jar's pictures are repainted in it too, once.
  showColors: (layers) => {
    const main = parseColor(accent) ?? [244, 63, 94];
    const tones = {
      "--accent": css(main),
      "--accent-light": css(mix(main, [255, 255, 255], 0.35)),
      "--accent-deep": css(mix(main, [0, 0, 0], 0.25)),
      "--accent-glow": css(main, 0.55),
    };
    const root = document.documentElement.style;
    for (const [property, value] of Object.entries(tones)) {
      root.setProperty(property, value);
    }
    for (const layer of layers) layer.paint(main);
  },
});
decorateWith("twinkle");

// Each sparkle twinkles on a beat of its own, so they never pulse together.
function showSparkles({ sparkles }: GlowJar) {
  sparkleLayer.replaceChildren(
    ...sparkles.map(({ x, y, r }, i) => {
      const sparkle = document.createElement("span");
      const dot = r < 3;
      // A star's glow reaches 2.6 times as far as its points.
      const reach = dot ? r : r * 2.6;
      sparkle.className = dot ? "sparkle dot" : "sparkle";
      if (!dot) sparkle.innerHTML = STAR;
      Object.assign(sparkle.style, {
        left: `${x - reach}px`,
        top: `${y - reach}px`,
        width: `${reach * 2}px`,
        height: `${reach * 2}px`,
        animationDuration: `${2.6 + (i % 5) * 0.45}s`,
        animationDelay: `${-i * 0.7}s`,
      });
      return sparkle;
    }),
  );
}

// The Theme setting. Christmas marks the page with html[data-theme="christmas"], which shows the
// pieces in style.css, and lets it snow behind the overlay.
import { decorateWith } from "../decorations";
import { oneOf } from "../settings";
import { SANTA_HAT } from "./icons";
import { snowfall, type Snowfall } from "./snow";

export const THEMES = ["standard", "christmas"] as const;
export type Theme = (typeof THEMES)[number];

let snow: Snowfall | null = null;
let lightsOff: (() => void) | null = null;

export function readTheme(value: unknown, fallback: Theme): Theme {
  return oneOf(value, THEMES, fallback);
}

/** Applies the theme to the page. Call it again whenever the setting changes. */
export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  if (theme === "christmas") {
    snow ??= snowfall(document.body);
    lightsOff ??= decorateWith("xmas-twinkle");
  } else {
    snow?.stop();
    snow = null;
    lightsOff?.();
    lightsOff = null;
  }
}

/**
 * Puts a Santa hat on a round photo. `el` is the photo's container, which must not clip it and
 * must outlive the picture: setPicture empties the photo itself.
 */
export function santaHat(el: HTMLElement) {
  if (el.querySelector(":scope > .santa-hat")) return;
  el.insertAdjacentHTML(
    "beforeend",
    `<span class="santa-hat" aria-hidden="true">${SANTA_HAT}</span>`,
  );
}

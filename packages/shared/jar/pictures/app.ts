import {
  tokio,
  TOKIO_EVENTS,
  type ConfigData,
  type GiftData,
} from "@tokioapp/overlay";
import { parseColor } from "../../color";
import { COIN, CROWN } from "../../icons";
import { find, hours, randomInt, setPicture } from "../../util";
import { GIFT_BOX } from "../gifts";
import { Jar, placement, STAGE } from "../jar";
import { loadTally, playSample, saveTally } from "../page";
import { Tally, type Gifting } from "../tally";
import type { Point } from "../types";
import "./style.css";
import { loadLayer, type Layer } from "./tint";
import { loadDesign } from "./trace";
import type { JarDesign, JarPictures } from "./types";

/** What sets apart the overlays that run the app: their id, their jars and their looks. */
export interface PictureJarApp<J extends JarPictures> {
  /** The overlay's id. Its jar is saved under `<id>:<overlay id>`. */
  id: string;
  /** The jars, by their value in config.yaml's jar setting. */
  jars: Record<string, J>;
  defaultJar: string;
  /** Reads the settings only this overlay has, by their field ids in config.yaml. */
  readConfig?: (config: ConfigData) => void;
  /** Dresses the page for the jar put on it. */
  dressJar?: (design: JarDesign<J>, id: string) => void;
  /** Dresses a gift bubble when it's made. */
  dressBubble?: (el: HTMLElement) => void;
  /** Shows the colors read on the jar's layers: with each jar and after each config. */
  showColors?: (layers: readonly Layer[]) => void;
  /** Called with each gift. */
  onGift?: () => void;
}

// The pictures' bottom edge sits on this line, in the middle of the stage, with the total under it.
// The jar stands a little above it, its shadow inside the pictures. Without the total, the pictures
// stand on the stage's bottom instead.
const BOTTOM = 630;

type Side = "left" | "right";

// A gift bubble beside the jar. Its tail touches the jar at `anchor`, a point of the jar's own.
interface Bubble {
  el: HTMLElement;
  photo: HTMLElement;
  name: HTMLElement;
  gift: HTMLImageElement;
  coins: HTMLElement;
  coin: HTMLElement;
  side: Side;
  anchor: Point;
  /** The gifter and gift's streak it shows. Empty while it's hidden. */
  key: string;
  picture: string;
  /** When it was last filled in, for reusing the stalest one. */
  shownAt: number;
  timer?: ReturnType<typeof setTimeout>;
}

/**
 * Starts an overlay whose jars are pictures: gifts drop into the jar and pile up, with a bubble for
 * each gift beside it, the top gifter's tag hanging from it and the total under it.
 */
export async function startPictureJar<J extends JarPictures>({
  id,
  jars,
  defaultJar,
  readConfig,
  dressJar,
  dressBubble,
  showColors,
  onGift,
}: PictureJarApp<J>) {
  const stage = document.getElementById("stage")!;
  const canvas = find("gifts", HTMLCanvasElement);
  const spill = find("spill", HTMLCanvasElement);
  const jarBack = document.getElementById("jar-back")!;
  const jarFront = document.getElementById("jar-front")!;
  const tag = document.getElementById("tag")!;
  const tagPhoto = document.getElementById("tag-photo")!;
  const tagName = document.getElementById("tag-name")!;
  const bubbleList = document.getElementById("bubbles")!;
  const bubbleTemplate = find("bubble-template", HTMLTemplateElement);
  const total = document.getElementById("total")!;
  const totalCoins = document.getElementById("total-coins")!;

  const params = new URLSearchParams(location.search);
  // Tokio fills in the ID. While developing, open the page with ?id=<test ID>, made on Tokio's
  // Tools page, ?demo for the sample gifters, ?jar=<id> to pick a jar, or ?edges to draw the jar's
  // map over its art. Tokio's Test button makes up a new gifter for every event, so only the samples
  // (or a real LIVE) show a gifter's coins adding up.
  const overlayId = window.__OVERLAY_ID__ || params.get("id") || "";
  // Tokio's Overlays page previews the overlay in an iframe with this name. There, and with ?demo,
  // sample gifters keep sending gifts until the first real one, so the preview doesn't sit empty.
  const preview = window.name === `TOKIO_APP-${overlayId}`;
  const demo = preview || params.has("demo");
  const storageKey = `${id}:${overlayId}`;

  let jarId = defaultJar;
  let maxGifts = 150;
  let giftSize = 20;
  let resetMs = hours(6);
  let showTotal = true;
  let showBubbles = true;
  let bubbleMs = 5000;
  let showTopGifter = true;
  let overflow = false;
  // The line the pictures stand on.
  let bottom = BOTTOM;
  applyConfig(window.__OVERLAY_CONFIG__);

  // The stage's width in px, set by fit().
  let stageWidth = STAGE.minWidth;
  // The jar's edges come from its walls picture, read before anything drops into it.
  let design = await loadDesign(jars[jarId]);
  let layers = await loadLayers(design);
  // The jar on the stage, or the one loading to replace it.
  let shownJar = jarId;
  const jar = new Jar(canvas, spill, design, { maxGifts, giftSize }, bottom);
  jar.setOverflow(overflow);
  // Kept across reloads, since streaming apps reload overlays when scenes change.
  let tally = demo
    ? new Tally(resetMs, dropLimit())
    : loadTally(storageKey, resetMs, dropLimit());
  jar.onRemove = (drop) => {
    tally.forget(drop);
    scheduleSave();
  };
  let bubbles = makeBubbles();
  // The side of the bubble that last took a new gift, so the next one goes to the other.
  let lastSide: Side | undefined;
  // The top gifter on the tag.
  let tagHandle = "";
  let tagPicture: string | null = null;
  let saveTimer: ReturnType<typeof setTimeout> | undefined;

  for (const coin of document.querySelectorAll(".coin")) coin.innerHTML = COIN;
  for (const crown of document.querySelectorAll(".crown"))
    crown.innerHTML = CROWN;
  showDesign();
  showColors?.(layers);
  fit();
  addEventListener("resize", fit);
  // Streaming apps reload overlays when scenes change, so the last second's gifts are saved first.
  addEventListener("pagehide", () => {
    if (saveTimer) save();
  });
  jar.settle(tally.drops);
  jar.start();
  renderTotal();
  renderTag();
  let stopSample = demo ? playSample(handleGift) : undefined;

  // Sent when the streamer saves the overlay's settings.
  tokio.on(TOKIO_EVENTS.CONFIG, (config) => {
    const was = bottom;
    applyConfig(config);
    tally.resetMs = resetMs;
    Object.assign(jar.options, { maxGifts, giftSize });
    jar.setOverflow(overflow);
    tally.maxDrops = dropLimit();
    jar.trim();
    if (jarId !== shownJar) {
      void swapJar(jarId);
    } else if (bottom !== was) {
      // Moving the jar would push the gifts on the stage's bottom into it, so they pour in again.
      jar.setDesign(design, tally.drops, bottom);
      placeDesign();
    }
    showColors?.(layers);
    renderTotal();
    renderTag();
    if (!showBubbles) hideBubbles();
  });

  tokio.on(TOKIO_EVENTS.GIFT, (data) => {
    // The first gift replaces the sample ones.
    if (stopSample) {
      stopSample();
      stopSample = undefined;
      tally = new Tally(resetMs, dropLimit());
      jar.clear();
      hideBubbles();
      renderTag();
      renderTotal();
    }
    handleGift(data);
  });

  tokio.connect(overlayId);

  // The keys are the field ids in config.yaml.
  function applyConfig(config: ConfigData) {
    // ?jar=<id> wins, to look at each jar while developing.
    const jarValue = params.get("jar") ?? config.jar;
    if (typeof jarValue === "string" && Object.hasOwn(jars, jarValue)) {
      jarId = jarValue;
    }
    if (typeof config.max_gifts === "number") maxGifts = config.max_gifts;
    if (typeof config.gift_size === "number") giftSize = config.gift_size;
    if (typeof config.overflow === "boolean") overflow = config.overflow;
    if (typeof config.reset_hours === "number") {
      resetMs = hours(config.reset_hours);
    }
    showTotal = config.show_total !== false;
    // Without the total, the jar stands on the stage's bottom. Only the setting moves it: the total
    // also hides while it's 0, but the jar mustn't jump at the first gift.
    bottom = showTotal ? BOTTOM : STAGE.height;
    showBubbles = config.show_bubbles !== false;
    if (typeof config.bubble_seconds === "number") {
      bubbleMs = config.bubble_seconds * 1000;
    }
    showTopGifter = config.show_top_gifter !== false;
    readConfig?.(config);
  }

  // A jar's pictures, on canvases a main color can repaint.
  function loadLayers(pictures: J) {
    const own = parseColor(pictures.color ?? "") ?? [0, 0, 0];
    return Promise.all([
      loadLayer(pictures.back, pictures.backTint, own),
      loadLayer(pictures.front, pictures.frontTint, own),
    ]);
  }

  // Puts another jar on the stage, with the same gifts poured into it. If the jar setting changes
  // again while it loads, the newer one wins.
  async function swapJar(next: string) {
    shownJar = next;
    const nextDesign = await loadDesign(jars[next]);
    const nextLayers = await loadLayers(nextDesign);
    if (next !== shownJar) return;
    design = nextDesign;
    layers = nextLayers;
    hideBubbles();
    bubbles = makeBubbles();
    jar.setDesign(design, tally.drops, bottom);
    showDesign();
    showColors?.(layers);
  }

  // Puts the jar's pictures on the page, with what the overlay dresses it in.
  function showDesign() {
    placeDesign();
    jarBack.replaceChildren(layers[0].canvas);
    jarFront.replaceChildren(layers[1].canvas);
    dressJar?.(design, shownJar);
    if (params.has("edges")) showEdges();
  }

  // For checking the edges read from the walls picture: the inner wall and the outside, over the
  // art.
  function showEdges() {
    const points = (list: Point[]) =>
      list.map((p) => `${p.x},${p.y}`).join(" ");
    jarFront.insertAdjacentHTML(
      "beforeend",
      `<svg viewBox="0 0 ${design.width} ${design.height}" style="position: absolute; left: 0; top: 0" aria-hidden="true">
        <polyline points="${points(design.outline)}" fill="none" stroke="#84cc16" stroke-width="1.5"/>
        <polygon points="${points(design.outside)}" fill="none" stroke="#22d3ee" stroke-width="1.5"/>
      </svg>`,
    );
  }

  // Puts the jar in the middle of the stage, each bubble's tail on the jar, the tag's knot where its
  // bow is, and the total under where it stands.
  function placeDesign() {
    const box = placement(design, stageWidth, bottom);
    const ground = Math.max(...design.outside.map((p) => p.y));
    const root = document.documentElement.style;
    root.setProperty("--stage-width", `${stageWidth}px`);
    root.setProperty("--jar-x", `${box.x}px`);
    root.setProperty("--jar-y", `${box.y}px`);
    root.setProperty("--jar-width", `${box.width}px`);
    root.setProperty("--jar-height", `${box.height}px`);
    root.setProperty("--tag-x", `${box.x + design.tag.x}px`);
    root.setProperty("--tag-y", `${box.y + design.tag.y}px`);
    root.setProperty("--ground-y", `${box.y + ground}px`);
    for (const { el, anchor } of bubbles) {
      el.style.setProperty("--tip-x", `${box.x + anchor.x}px`);
      el.style.setProperty("--tip-y", `${box.y + anchor.y}px`);
    }
  }

  // Scales the stage to the page's height, at its bottom, and makes it as wide as the page, so the
  // jar stands in the middle and spilled gifts reach the page's edges. A narrow page gets the
  // stage's least width, scaled down to fit.
  function fit() {
    // A source can be 0 px while it's hidden. The last size stays until it shows.
    if (!innerWidth || !innerHeight) return;
    const scale = Math.min(
      innerHeight / STAGE.height,
      innerWidth / STAGE.minWidth,
    );
    const width = Math.max(STAGE.minWidth, innerWidth / scale);
    stage.style.setProperty("--scale", String(scale));
    if (width !== stageWidth) {
      stageWidth = width;
      placeDesign();
    }
    jar.resize(scale, devicePixelRatio, stageWidth);
  }

  function handleGift(data: GiftData) {
    const gifting = tally.add(data.user, data.gift);
    if (!gifting) return;
    // The jar sat unused for the reset time, so it starts empty.
    if (gifting.reset) {
      jar.clear();
      hideBubbles();
    }
    for (const drop of gifting.drops) jar.drop(drop);

    if (showBubbles) showBubble(gifting);
    renderTag();
    renderTotal();
    scheduleSave();
    onGift?.();
  }

  // One bubble for each place the jar has for one, in place of the last jar's.
  function makeBubbles(): Bubble[] {
    bubbleList.replaceChildren();
    return [
      ...design.bubbles.left.map((anchor) => makeBubble("left", anchor)),
      ...design.bubbles.right.map((anchor) => makeBubble("right", anchor)),
    ];
  }

  // One element for a bubble place, hidden until a gift takes it.
  function makeBubble(side: Side, anchor: Point): Bubble {
    const el = bubbleTemplate.content.firstElementChild?.cloneNode(true);
    if (!(el instanceof HTMLElement)) {
      throw new Error("#bubble-template is empty.");
    }
    el.classList.add(side);
    bubbleList.append(el);
    dressBubble?.(el);
    const gift = within(el, ".gift", HTMLImageElement);
    // A gift picture that doesn't load shows the drawn box.
    gift.addEventListener("error", () => {
      if (gift.src !== GIFT_BOX) gift.src = GIFT_BOX;
    });
    const coin = within(el, ".coin", HTMLElement);
    coin.innerHTML = COIN;
    return {
      el,
      photo: within(el, ".photo", HTMLElement),
      name: within(el, ".name", HTMLElement),
      gift,
      coins: within(el, ".coins", HTMLElement),
      coin,
      side,
      anchor,
      key: "",
      picture: "",
      shownAt: 0,
      timer: undefined,
    };
  }

  // A gift's bubble. A streak that's already in one updates it in place, with its coins as they are
  // now. A new streak takes a hidden bubble on the side with fewer showing, at random, and with
  // every bubble showing, the one filled in longest ago.
  function showBubble(gifting: Gifting) {
    const showing = bubbles.find((b) => b.key === gifting.key);
    const bubble = showing ?? pickBubble();
    if (!showing) lastSide = bubble.side;

    bubble.key = gifting.key;
    bubble.shownAt = performance.now();
    bubble.name.textContent = gifting.gifter.name;
    bubble.coins.textContent = gifting.coins.toLocaleString();
    // Gifts worth no coins, like YouTube's, show none.
    bubble.coins.hidden = gifting.coins === 0;
    bubble.coin.hidden = gifting.coins === 0;
    const image = gifting.gift.image || GIFT_BOX;
    if (bubble.gift.getAttribute("src") !== image) bubble.gift.src = image;
    if (bubble.picture !== gifting.gifter.picture) {
      bubble.picture = gifting.gifter.picture;
      setPicture(bubble.photo, bubble.picture);
    }
    bubble.el.classList.add("visible");
    if (!showing) {
      bubble.el.animate(
        [
          { transform: "scale(0.92)", opacity: 0 },
          { transform: "scale(1)", opacity: 1 },
        ],
        { duration: 200, easing: "ease-out" },
      );
    }
    clearTimeout(bubble.timer);
    bubble.timer = setTimeout(() => hideBubble(bubble), bubbleMs);
  }

  function pickBubble(): Bubble {
    const showing = (side: Side) =>
      bubbles.filter((b) => b.side === side && b.key).length;
    const hidden = (side: Side) =>
      bubbles.filter((b) => b.side === side && !b.key);
    const left = showing("left");
    const right = showing("right");
    let side: Side;
    if (left !== right) side = left < right ? "left" : "right";
    else side = lastSide === "left" ? "right" : "left";
    const other: Side = side === "left" ? "right" : "left";

    const free = hidden(side).length > 0 ? hidden(side) : hidden(other);
    if (free.length > 0) return free[randomInt(0, free.length - 1)];
    return bubbles.reduce((oldest, b) =>
      b.shownAt < oldest.shownAt ? b : oldest,
    );
  }

  function hideBubble(bubble: Bubble) {
    clearTimeout(bubble.timer);
    bubble.key = "";
    bubble.el.classList.remove("visible");
  }

  function hideBubbles() {
    for (const bubble of bubbles) hideBubble(bubble);
  }

  // The tag shows the gifter with the most coins, once someone gave any. When someone else takes the lead it swings once,
  // around the knot it hangs from.
  function renderTag() {
    const leader = showTopGifter
      ? tally.top(1).find((gifter) => gifter.coins > 0)
      : undefined;
    tag.hidden = !leader;
    if (!leader) {
      tagHandle = "";
      tagPicture = null;
      return;
    }
    tagName.textContent = leader.name;
    if (tagPicture !== leader.picture) {
      tagPicture = leader.picture;
      setPicture(tagPhoto, leader.picture);
    }
    const swing = tagHandle !== "" && tagHandle !== leader.handle;
    tagHandle = leader.handle;
    if (swing) {
      const turn = (degrees: number) => ({
        transform: `rotate(calc(var(--tag-rest) + ${degrees} * var(--tag-swing)))`,
      });
      tag.animate([turn(0), turn(12), turn(-8), turn(4), turn(0)], {
        duration: 900,
        easing: "ease-out",
      });
    }
  }

  function renderTotal() {
    // Hidden until a gift is sent.
    total.hidden = !showTotal || tally.total === 0;
    totalCoins.textContent = tally.total.toLocaleString();
  }

  function scheduleSave() {
    if (demo || saveTimer) return;
    saveTimer = setTimeout(save, 1000);
  }

  function save() {
    clearTimeout(saveTimer);
    saveTimer = undefined;
    saveTally(storageKey, tally);
  }

  // The most gifts the tally keeps. With overflow, the jar picks which gifts go and tells it.
  function dropLimit() {
    return overflow ? Infinity : maxGifts;
  }
}

function within<T extends Element>(
  root: ParentNode,
  selector: string,
  type: new () => T,
): T {
  const el = root.querySelector(selector);
  if (!(el instanceof type)) throw new Error(`${selector} is missing.`);
  return el;
}

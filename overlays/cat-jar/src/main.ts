import { startPictureJar } from "@tokio-overlays/shared/jar/pictures/app";
import { CATS, DEFAULT_CAT } from "./cats";
import "./style.css";

const stage = document.getElementById("stage")!;
// How often a cat moves with no gifts coming in.
const IDLE_MS = 20_000;

void startPictureJar({
  id: "cat-jar",
  jars: CATS,
  defaultJar: DEFAULT_CAT,
  // Its look.css takes over the bubbles, the name card and the total.
  dressJar: (_, id) => {
    document.documentElement.dataset.cat = id;
  },
  onGift: move,
});

// A cat with something to move, like the lucky cat's arm, moves it a few times for a gift and every so
// often, and rests in between: moving without end would cost the computer the game runs on all along.
setInterval(move, IDLE_MS);
stage.addEventListener("animationend", () => stage.classList.remove("moving"));

function move() {
  stage.classList.add("moving");
}

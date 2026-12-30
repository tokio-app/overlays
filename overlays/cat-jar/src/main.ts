import { startPictureJar } from "@tokio-overlays/shared/jar/pictures/app";
import { CATS, DEFAULT_CAT } from "./cats";
import "./style.css";

void startPictureJar({
  id: "cat-jar",
  jars: CATS,
  defaultJar: DEFAULT_CAT,
  // Its look.css takes over the bubbles, the name card and the total.
  dressJar: (_, id) => {
    document.documentElement.dataset.cat = id;
  },
});

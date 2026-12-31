import type { JarPictures } from "@tokio-overlays/shared/jar/pictures/types";
import { maneki } from "./maneki";
import { porcelain } from "./porcelain";

/** The cats, by their value in config.yaml's jar setting. Each folder's look.css has its look. */
export const CATS: Record<string, JarPictures> = { porcelain, maneki };
export const DEFAULT_CAT = "porcelain";

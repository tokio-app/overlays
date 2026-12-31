import { bowl } from "./bowl";
import { mason } from "./mason";
import type { GlowJar } from "./types";

/** The jars, by their value in config.yaml's jar setting. */
export const JARS: Record<string, GlowJar> = { mason, bowl };
export const DEFAULT_JAR = "mason";

import { fileURLToPath } from "node:url";

export const ROOT = fileURLToPath(new URL("../../", import.meta.url));
/** Downloads and work files; never committed. */
export const CACHE = `${ROOT}.cache/course-cards`;

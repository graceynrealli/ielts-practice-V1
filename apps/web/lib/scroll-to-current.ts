/** Room kept below the sticky header: a node closer to it than this counts as hidden. */
const HEADER_GAP_PX = 16;

interface ScrollEnv {
  document: { querySelector: (selector: string) => Pick<Element, "getBoundingClientRect" | "scrollIntoView"> | null };
  window: {
    scrollY: number;
    innerHeight: number;
    location: { hash: string };
    matchMedia: (query: string) => { matches: boolean };
  };
}

/**
 * Brings the current lesson node into view, once, for someone who has not scrolled yet.
 * Does nothing when there is a #hash, when the page is already scrolled (reload, Back),
 * or when the node is already fully visible. Returns whether it scrolled.
 */
export const scrollToCurrentNode = ({ document, window }: ScrollEnv): boolean => {
  if (window.location.hash || window.scrollY > 0) return false;
  const node = document.querySelector('[data-state="current"]');
  if (!node) return false;
  // The header is sticky and wraps to two or three rows on a phone, so measure it instead of assuming a height.
  const headerBottom = document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 0;
  const rect = node.getBoundingClientRect();
  if (rect.top >= Math.max(headerBottom, 0) + HEADER_GAP_PX && rect.bottom <= window.innerHeight) return false;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  node.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
  return true;
};

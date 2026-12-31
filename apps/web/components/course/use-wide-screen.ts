"use client";

import { useEffect, useState } from "react";

/** Matches the desktop breakpoint of the CSS. */
const WIDE_QUERY = "(min-width: 860px)";

export const useWideScreen = (): boolean => {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const media = window.matchMedia?.(WIDE_QUERY);
    if (!media) return;
    const update = () => setWide(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return wide;
};

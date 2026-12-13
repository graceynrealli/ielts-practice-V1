"use client";

import { motionEnabled } from "@ielts/shared";
import { useEffect } from "react";
import { useSettings } from "../lib/settings";

/** Writes the effective motion setting to <html data-motion>, which the CSS and the confetti read (FEAT-015). */
export const MotionApplier = () => {
  const settings = useSettings();
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      document.documentElement.dataset["motion"] = motionEnabled(settings, query.matches) ? "on" : "off";
    };
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, [settings]);
  return null;
};

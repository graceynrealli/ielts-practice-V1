"use client";

import { useEffect, useRef } from "react";

const COLORS = ["#22b573", "#ffc21a", "#3aa0ff", "#ff5a4e", "#8b5cf6"];
const DURATION_MS = 2600;

interface Piece { x: number; y: number; vx: number; vy: number; r: number; c: string; a: number; va: number }

/** The Settings choice (<html data-motion>) wins; before it is set, follow the device. */
const reducedMotion = (): boolean => {
  const choice = document.documentElement.dataset["motion"];
  return choice ? choice === "off" : window.matchMedia("(prefers-reduced-motion: reduce)").matches;
};

/** Short celebration on a canvas. Draws nothing when motion is off (Settings or the device). */
export const Confetti = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reducedMotion()) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.scale(dpr, dpr);
    const pieces: Piece[] = Array.from({ length: 90 }, (_, k) => ({
      x: w / 2, y: h * 0.35,
      vx: (Math.random() - 0.5) * 11, vy: -Math.random() * 11 - 3,
      r: Math.random() * 6 + 4, c: COLORS[k % COLORS.length] ?? "#22b573",
      a: Math.random() * 6, va: (Math.random() - 0.5) * 0.4,
    }));
    const start = performance.now();
    let frameId = 0;
    const frame = (now: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const p of pieces) {
        p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.a += p.va;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.a);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.r / 2, -p.r / 3, p.r, p.r * 0.6);
        ctx.restore();
      }
      if (now - start < DURATION_MS) frameId = requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, w, h);
    };
    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, []);

  return <canvas ref={canvasRef} className="pr-confetti" aria-hidden="true" />;
};

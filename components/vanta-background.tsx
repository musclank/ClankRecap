"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

type VantaEffect = { destroy: () => void };
type VantaOptions = {
  el: HTMLElement;
  THREE: typeof THREE;
  mouseControls: boolean;
  touchControls: boolean;
  gyroControls: boolean;
  minHeight: number;
  minWidth: number;
  scale: number;
  scaleMobile: number;
  color: number;
  backgroundColor: number;
  points: number;
  maxDistance: number;
  spacing: number;
  showDots: boolean;
};

export default function VantaBackground() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!host.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let active = true;
    let effect: VantaEffect | undefined;

    void import("vanta/dist/vanta.net.min")
      .then(({ default: NET }) => {
        if (!active || !host.current) return;
        effect = NET({
          el: host.current,
          THREE,
          mouseControls: true,
          touchControls: true,
          gyroControls: false,
          minHeight: 200,
          minWidth: 200,
          scale: 1,
          scaleMobile: 0.7,
          color: 0x78964b,
          backgroundColor: 0x090b0b,
          points: 8,
          maxDistance: 20,
          spacing: 18,
          showDots: true
        } satisfies VantaOptions);
      })
      .catch(() => {
        // Keep the static dark background if WebGL or the Vanta module is unavailable.
      });

    return () => {
      active = false;
      effect?.destroy();
    };
  }, []);

  return <div ref={host} className="vanta-background" aria-hidden="true" />;
}

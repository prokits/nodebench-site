"use client";

import { useRef } from "react";

/**
 * Tells every [data-card] inside it where the mouse is, so each card can
 * light the part of its edge nearest the pointer.
 */
export default function Spotlight({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  return (
    <div ref={ref} className={className} onPointerMove={event => {
      if (event.pointerType !== "mouse") return;
      for (const card of ref.current?.querySelectorAll<HTMLElement>("[data-card]") ?? []) {
        const box = card.getBoundingClientRect();
        card.style.setProperty("--mx", event.clientX - box.left + "px");
        card.style.setProperty("--my", event.clientY - box.top + "px");
      }
    }}>
      {children}
    </div>
  );
}

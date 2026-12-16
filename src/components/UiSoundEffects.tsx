"use client";

import { useEffect } from "react";
import { playPlierCut, playUiClick } from "@/lib/sfx";

export default function UiSoundEffects() {
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null;
      if (!t) return;
      if (t.closest("[data-sfx='off']")) return;
      if (t.closest("[data-fence-button='1']")) { playPlierCut(); return; }
      const el = t.closest("a,button,[role='button'],input,select,textarea,label") as HTMLElement | null;
      if (!el) return;
      const tag = el.tagName.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") { playUiClick("soft"); return; }
      if (tag === "a" || el.classList.contains("btn-ghost")) { playUiClick("nav"); return; }
      playUiClick("button");
    };
    document.addEventListener("pointerdown", onPointerDown, { capture: true });
    return () => document.removeEventListener("pointerdown", onPointerDown, { capture: true } as any);
  }, []);
  return null;
}

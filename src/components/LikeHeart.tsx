"use client";

import { useEffect, useRef, useState } from "react";
import { playUiClick, playSprayDone } from "@/lib/sfx";

type Props = {
  memoryId: string;
  initialLiked?: boolean;
  initialCount?: number | null;
  size?: number;
  label?: boolean;
  onChanged?: (liked: boolean, count: number | null) => void;
};

export default function LikeHeart({ memoryId, initialLiked = false, initialCount = 0, size = 24, label = true, onChanged }: Props) {
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [phase, setPhase] = useState<"idle" | "painting">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const vibrationSupported = useRef(false);

  useEffect(() => {
    vibrationSupported.current = "vibrate" in navigator;
    setLiked(initialLiked);
    setCount(initialCount);
  }, [memoryId, initialLiked, initialCount]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const triggerVibration = () => {
    if (!vibrationSupported.current) return;
    try {
      const pattern = [12, 8, 12];
      navigator.vibrate?.(pattern);
    } catch {}
  };

  const toggle = async () => {
    if (phase === "painting") return;

    triggerVibration();

    if (liked) {
      playUiClick("soft");
      const prevLiked = liked, prevCount = count;
      setLiked(false);
      setCount((c) => (c === null ? c : Math.max(0, c - 1)));
      onChanged?.(false, count === null ? null : Math.max(0, count - 1));
      const r = await fetch(`/api/souvenirs/${memoryId}/like`, { method: "DELETE" });
      if (!r.ok) { setLiked(prevLiked); setCount(prevCount); onChanged?.(prevLiked, prevCount); return; }
      const d = await r.json().catch(() => ({}));
      const nextCount = typeof d.likes_count === "number" ? d.likes_count : count === null ? null : Math.max(0, count - 1);
      setCount(nextCount);
      onChanged?.(false, nextCount);
      return;
    }

    setPhase("painting");
    setLiked(true);
    setCount((c) => (c === null ? c : c + 1));
    onChanged?.(true, count === null ? null : count + 1);

    timer.current = setTimeout(async () => {
      setPhase("idle");
      playSprayDone();
      const r = await fetch(`/api/souvenirs/${memoryId}/like`, { method: "POST" });
      if (!r.ok) {
        setLiked(false);
        setCount(initialCount);
        onChanged?.(false, initialCount);
        return;
      }
      const d = await r.json().catch(() => ({}));
      const nextCount = typeof d.likes_count === "number" ? d.likes_count : count;
      setCount(nextCount);
      onChanged?.(true, nextCount);
    }, 620);
  };

  return (
    <span className={`like-spray ${liked ? "liked" : ""} ${phase === "painting" ? "painting" : ""}`}>
      <button
        type="button"
        className="like-spray-btn"
        style={{ width: size, height: size }}
        onClick={toggle}
        data-sfx="off"
        aria-label={liked ? "Retirer le like" : "Liker avec un spray rouge"}
        title={liked ? "Retirer le like" : "Spray rouge"}
      >
        <svg className="like-spray-svg" viewBox="0 0 64 64" aria-hidden>
          <path className="like-spray-outline" d="M32 56S5 39 5 22C5 13 12 7 20 7C26 7 30 10 32 14C34 10 38 7 44 7C52 7 59 13 59 22C59 39 32 56 32 56Z" />
          <path className="like-spray-fill" d="M32 56S5 39 5 22C5 13 12 7 20 7C26 7 30 10 32 14C34 10 38 7 44 7C52 7 59 13 59 22C59 39 32 56 32 56Z" />
        </svg>
        <span className="like-spray-cloud" />
        <span className="like-spray-dot" style={{ "--dx": "-12px", "--dy": "-18px" } as React.CSSProperties} />
        <span className="like-spray-dot" style={{ "--dx": "8px", "--dy": "-24px" } as React.CSSProperties} />
        <span className="like-spray-dot" style={{ "--dx": "18px", "--dy": "-4px" } as React.CSSProperties} />
        <span className="like-spray-dot" style={{ "--dx": "14px", "--dy": "16px" } as React.CSSProperties} />
        <span className="like-spray-dot" style={{ "--dx": "-8px", "--dy": "14px" } as React.CSSProperties} />
      </button>
      {label && <span className="muted" style={{ fontSize: 13 }}>{count !== null ? count : "—"}</span>}
    </span>
  );
}
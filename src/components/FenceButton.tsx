"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  children: React.ReactNode;
  onAction?: () => void | Promise<void>;
  href?: string;
  type?: "button" | "submit";
  className?: string;
  style?: React.CSSProperties;
  disabled?: boolean;
};

export default function FenceButton({ children, onAction, href, type = "button", className = "", style, disabled }: Props) {
  const router = useRouter();
  const [phase, setPhase] = useState<"idle" | "cutting" | "opening">("idle");

  const run = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (disabled || phase !== "idle") return;
    setPhase("cutting");
    await wait(320);
    setPhase("opening");
    await wait(260);
    if (href) router.push(href);
    else if (onAction) await onAction();
    // leave opened briefly for feedback
    setTimeout(() => setPhase("idle"), 500);
  };

  return (
    <button
      type={type === "submit" ? "button" : type}
      onClick={run}
      disabled={disabled}
      className={`fence-btn ${phase} ${className}`}
      style={style}
      data-fence-button="1"
    >
      <span className="fence-inner">{children}</span>
      <span className="fence-overlay" aria-hidden />
      <span className="fence-cut left" aria-hidden />
      <span className="fence-cut right" aria-hidden />
      <span className="plant p1" aria-hidden>🌿</span>
      <span className="plant p2" aria-hidden>🍃</span>
      <span className="plant p3" aria-hidden>🌱</span>
    </button>
  );
}

function wait(ms: number) { return new Promise((r) => setTimeout(r, ms)); }

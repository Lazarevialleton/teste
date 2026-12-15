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
  const [phase, setPhase] = useState<"idle" | "grabbing" | "opening">("idle");

  const run = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (disabled || phase !== "idle") return;
    setPhase("grabbing");
    await wait(420);
    setPhase("opening");
    await wait(320);
    if (href) router.push(href);
    else if (onAction) await onAction();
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
      <span className="plant p2" aria-hidden>🌿</span>
      <span className="plant p3" aria-hidden>🍃</span>
      {/* mechanic pliers animation */}
      <span className={`pliers-tool ${phase !== "idle" ? "show" : ""}`} aria-hidden>
        <svg width="90" height="90" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
          <g className="pliers-left">
            <path d="M18 4 C13 5 9 12 12 24 L26 34 L30 28 Z" fill="#d92727" stroke="#7f1d1d" strokeWidth="1.5"/>
            <rect x="22" y="11" width="5" height="11" rx="1.2" fill="#fca5a5" opacity="0.45"/>
            <path d="M26 32 L14 44 L8 58 L15 60 L22 46 L31 36 Z" fill="#c5cad3" stroke="#374151" strokeWidth="1.3"/>
            <path d="M12 47 L8 58 L15 60 Z" fill="#8b939e" stroke="#374151" strokeWidth="1"/>
            <path d="M9 54 L13 57 M11 50 L15 53" stroke="#4b5563" strokeWidth="1"/>
          </g>
          <g className="pliers-right">
            <path d="M46 4 C51 5 55 12 52 24 L38 34 L34 28 Z" fill="#ef3b3b" stroke="#7f1d1d" strokeWidth="1.5"/>
            <rect x="37" y="11" width="5" height="11" rx="1.2" fill="#fca5a5" opacity="0.35"/>
            <path d="M38 32 L50 44 L56 58 L49 60 L42 46 L33 36 Z" fill="#d9dde3" stroke="#374151" strokeWidth="1.3"/>
            <path d="M52 47 L56 58 L49 60 Z" fill="#969ea8" stroke="#374151" strokeWidth="1"/>
            <path d="M55 54 L51 57 M53 50 L49 53" stroke="#4b5563" strokeWidth="1"/>
          </g>
          <ellipse cx="32" cy="32" rx="4.5" ry="4" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="1.4"/>
          <circle cx="32" cy="32" r="1.8" fill="#6b0f0f"/>
        </svg>
      </span>
    </button>
  );
}

function wait(ms: number) { return new Promise((r) => setTimeout(r, ms)); }

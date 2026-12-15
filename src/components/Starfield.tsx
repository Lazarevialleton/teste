"use client";

import { useEffect, useState } from "react";

type CanDef = { left: string; top: string; color: string; delay: string; dur: string; rot: number; scale: number; drift: number; ease: string };

const COLORS = ["#ff4fd8", "#7dd3fc", "#a3ff12", "#fbbf24", "#c4b5fd", "#fb7185", "#34d399", "#ff7a00", "#60a5fa", "#f472b6"];
const EASES = ["linear", "cubic-bezier(.2,.7,.2,1)", "cubic-bezier(.4,0,1,1)", "cubic-bezier(0,0,.2,1)", "cubic-bezier(.3,.1,.2,1)"];

const BASE: CanDef[] = [
  { left: "6%",  top: "10%", color: "#ff4fd8", delay: "0s",   dur: "8.8s",  rot: -18, scale: 1, drift: 28, ease: "linear" },
  { left: "72%", top: "8%",  color: "#7dd3fc", delay: "3.4s", dur: "10s",   rot: -12, scale: 0.9, drift: 22, ease: "linear" },
  { left: "28%", top: "26%", color: "#a3ff12", delay: "6.2s", dur: "8.2s",  rot: -22, scale: 0.85, drift: 34, ease: "linear" },
  { left: "78%", top: "38%", color: "#fbbf24", delay: "1.7s", dur: "11s",   rot: -15, scale: 1.05, drift: 26, ease: "linear" },
  { left: "10%", top: "54%", color: "#c4b5fd", delay: "8.1s", dur: "9.5s",  rot: -20, scale: 0.82, drift: 30, ease: "linear" },
  { left: "56%", top: "62%", color: "#fb7185", delay: "4.9s", dur: "9s",    rot: -14, scale: 0.95, drift: 24, ease: "linear" },
  { left: "88%", top: "72%", color: "#34d399", delay: "11.3s",dur: "11.5s", rot: -17, scale: 0.75, drift: 20, ease: "linear" },
  { left: "38%", top: "76%", color: "#ff7a00", delay: "2.6s", dur: "9.8s",  rot: -21, scale: 0.8, drift: 32, ease: "linear" },
  { left: "18%", top: "36%", color: "#60a5fa", delay: "13.5s",dur: "12s",   rot: -13, scale: 0.7, drift: 18, ease: "linear" },
];

function Can({ color }: { color: string }) {
  return (
    <svg width="28" height="46" viewBox="0 0 28 46" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: "block" }}>
      <rect x="10" y="6" width="8" height="5" rx="1.5" fill="#d4d4d8" />
      <rect x="11.5" y="3" width="5" height="4" rx="1" fill="#a1a1aa" />
      <rect x="8.5" y="9.5" width="3.5" height="2" rx="0.5" fill={color} />
      <rect x="7" y="11" width="14" height="3" rx="1" fill="#e4e4e7" />
      <rect x="6" y="13" width="16" height="26" rx="3" fill={color} />
      <rect x="6" y="13" width="16" height="26" rx="3" fill="url(#shine)" />
      <rect x="7.5" y="20" width="13" height="10" rx="1.5" fill="rgba(0,0,0,0.25)" />
      <text x="14" y="27" fontSize="4.2" fontWeight="900" fill="#fff" textAnchor="middle" fontFamily="Arial Black, sans-serif">TAG</text>
      <ellipse cx="14" cy="39" rx="8" ry="2.2" fill="rgba(0,0,0,0.25)" />
      <defs>
        <linearGradient id="shine" x1="6" y1="13" x2="22" y2="39" gradientUnits="userSpaceOnUse">
          <stop stopColor="white" stopOpacity="0.35" />
          <stop offset="0.4" stopColor="white" stopOpacity="0.0" />
          <stop offset="1" stopColor="black" stopOpacity="0.25" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export default function Starfield({ showCans = true }: { showCans?: boolean }) {
  const [cans, setCans] = useState<CanDef[]>(BASE);

  useEffect(() => {
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    setCans(BASE.map((c, i) => ({
      ...c,
      left: `${rnd(-4, 78).toFixed(1)}%`,
      top: `${rnd(4, 78).toFixed(1)}%`,
      delay: `${rnd(0, 16).toFixed(2)}s`,
      dur: `${rnd(6.5, 14).toFixed(2)}s`,
      rot: -12 - rnd(0, 14),
      scale: 0.65 + rnd(0, 0.45),
      drift: rnd(18, 40),
      color: COLORS[(i + Math.floor(rnd(0, COLORS.length))) % COLORS.length],
      ease: EASES[Math.floor(rnd(0, EASES.length))],
    })));
  }, []);

  return (
    <div className="starfield" aria-hidden>
      {showCans && cans.map((c, i) => (
        <span
          key={i}
          className="shooting-can"
          style={{
            left: c.left,
            top: c.top,
            color: c.color,
            animationDelay: c.delay,
            animationDuration: c.dur,
            animationTimingFunction: c.ease,
            ["--rot" as any]: `${c.rot}deg`,
            ["--scale" as any]: c.scale,
            ["--drift" as any]: `${c.drift}vh`,
          }}
        >
          <span className="can-body">
            <Can color={c.color} />
            <span className="spray-jet" style={{ background: `linear-gradient(90deg, ${c.color}00 0%, ${c.color}55 18%, ${c.color}ff 72%, ${c.color} 100%)`, boxShadow: `0 0 10px ${c.color}, 0 0 24px ${c.color}88` }} />
            <span className="spray-mist-dot" style={{ background: c.color, left: -10, top: 5, animationDelay: "0s" }} />
            <span className="spray-mist-dot" style={{ background: c.color, left: -24, top: 1, animationDelay: ".18s", width: 3, height: 3 }} />
            <span className="spray-mist-dot" style={{ background: c.color, left: -38, top: 9, animationDelay: ".32s", width: 2, height: 2 }} />
            <span className="spray-mist-dot" style={{ background: c.color, left: -52, top: 3, animationDelay: ".08s", width: 3, height: 3 }} />
          </span>
        </span>
      ))}
    </div>
  );
}

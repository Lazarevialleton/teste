"use client";

const CANS = [
  { left: "8%", top: "12%", color: "#ff4fd8", delay: "0s", dur: "7s", rot: -18, scale: 1 },
  { left: "70%", top: "8%", color: "#7dd3fc", delay: "2.2s", dur: "8s", rot: -12, scale: 0.9 },
  { left: "35%", top: "28%", color: "#a3ff12", delay: "4.5s", dur: "7.5s", rot: -22, scale: 0.85 },
  { left: "82%", top: "35%", color: "#fbbf24", delay: "1s", dur: "9s", rot: -15, scale: 1.05 },
  { left: "15%", top: "55%", color: "#c4b5fd", delay: "5.5s", dur: "8.5s", rot: -20, scale: 0.8 },
  { left: "55%", top: "62%", color: "#fb7185", delay: "3.2s", dur: "7.8s", rot: -16, scale: 0.95 },
  { left: "90%", top: "70%", color: "#34d399", delay: "6.5s", dur: "9.5s", rot: -14, scale: 0.75 },
];

function Can({ color }: { color: string }) {
  return (
    <svg width="28" height="46" viewBox="0 0 28 46" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: "block" }}>
      {/* spray mist */}
      <g className="spray-mist">
        <circle cx="6" cy="3" r="1.2" fill={color} opacity="0.9" />
        <circle cx="2" cy="6" r="1" fill={color} opacity="0.7" />
        <circle cx="9" cy="0" r="0.8" fill={color} opacity="0.6" />
        <circle cx="-1" cy="2" r="0.9" fill={color} opacity="0.5" />
        <circle cx="4" cy="-2" r="0.7" fill={color} opacity="0.5" />
      </g>
      {/* nozzle */}
      <rect x="10" y="6" width="8" height="5" rx="1.5" fill="#d4d4d8" />
      <rect x="11.5" y="3" width="5" height="4" rx="1" fill="#a1a1aa" />
      <rect x="9" y="9" width="3" height="2" rx="0.5" fill={color} />
      {/* cap rim */}
      <rect x="7" y="11" width="14" height="3" rx="1" fill="#e4e4e7" />
      {/* body */}
      <rect x="6" y="13" width="16" height="26" rx="3" fill={color} />
      <rect x="6" y="13" width="16" height="26" rx="3" fill="url(#shine)" />
      {/* label */}
      <rect x="7.5" y="20" width="13" height="10" rx="1.5" fill="rgba(0,0,0,0.25)" />
      <text x="14" y="27" fontSize="4.2" fontWeight="900" fill="#fff" textAnchor="middle" fontFamily="Arial Black, sans-serif">TAG</text>
      {/* bottom */}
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
  return (
    <div className="starfield" aria-hidden>
      {showCans && CANS.map((c, i) => (
        <span
          key={i}
          className="shooting-can"
          style={{
            left: c.left,
            top: c.top,
            color: c.color,
            animationDelay: c.delay,
            animationDuration: c.dur,
            ["--rot" as any]: `${c.rot}deg`,
            ["--scale" as any]: c.scale,
          }}
        >
          <span className="can-trail" style={{ background: `linear-gradient(90deg, transparent, ${c.color})` }} />
          <span className="can-shake">
            <Can color={c.color} />
          </span>
        </span>
      ))}
    </div>
  );
}

"use client";

const CANS = [
  { left: "4%",  top: "8%",  color: "#ff4fd8", delay: "0s",    dur: "8.6s", rot: -18, scale: 1 },
  { left: "72%", top: "6%",  color: "#7dd3fc", delay: "3.4s",  dur: "9.8s", rot: -12, scale: 0.9 },
  { left: "28%", top: "24%", color: "#a3ff12", delay: "6.2s",  dur: "7.9s", rot: -24, scale: 0.85 },
  { left: "78%", top: "38%", color: "#fbbf24", delay: "1.7s",  dur: "10.5s",rot: -15, scale: 1.05 },
  { left: "10%", top: "52%", color: "#c4b5fd", delay: "8.1s",  dur: "9.2s", rot: -20, scale: 0.82 },
  { left: "56%", top: "60%", color: "#fb7185", delay: "4.9s",  dur: "8.8s", rot: -14, scale: 0.95 },
  { left: "88%", top: "74%", color: "#34d399", delay: "11.3s", dur: "10.8s",rot: -17, scale: 0.75 },
  { left: "38%", top: "76%", color: "#ff7a00", delay: "2.6s",  dur: "9.4s", rot: -21, scale: 0.8 },
  { left: "18%", top: "36%", color: "#60a5fa", delay: "13.5s", dur: "11.2s",rot: -13, scale: 0.7 },
];

function Can({ color }: { color: string }) {
  return (
    <svg width="28" height="46" viewBox="0 0 28 46" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: "block" }}>
      {/* nozzle */}
      <rect x="10" y="6" width="8" height="5" rx="1.5" fill="#d4d4d8" />
      <rect x="11.5" y="3" width="5" height="4" rx="1" fill="#a1a1aa" />
      <rect x="8.5" y="9.5" width="3.5" height="2" rx="0.5" fill={color} />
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
          <span className="can-shake">
            <Can color={c.color} />
            {/* paint spray from nozzle */}
            <span className="spray-jet" style={{ background: `linear-gradient(90deg, ${c.color}00 0%, ${c.color}66 18%, ${c.color}ff 70%, ${c.color} 100%)`, boxShadow: `0 0 10px ${c.color}, 0 0 24px ${c.color}88` }} />
            <span className="spray-mist-dot" style={{ background: c.color, left: -10, top: 5, animationDelay: "0s" }} />
            <span className="spray-mist-dot" style={{ background: c.color, left: -22, top: 0, animationDelay: ".15s", width: 3, height: 3 }} />
            <span className="spray-mist-dot" style={{ background: c.color, left: -34, top: 9, animationDelay: ".3s", width: 2, height: 2 }} />
            <span className="spray-mist-dot" style={{ background: c.color, left: -48, top: 3, animationDelay: ".05s", width: 3, height: 3 }} />
          </span>
        </span>
      ))}
    </div>
  );
}

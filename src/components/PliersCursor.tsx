"use client";

export default function PliersCursor({ x, y, biting }: { x: number; y: number; biting: boolean }) {
  return (
    <div className={`pliers-cursor ${biting ? "biting" : ""}`} style={{ left: x, top: y }} aria-hidden>
      {/* FACOM 997A.20-inspired end cutter nippers: red handles, dark jaws */}
      <svg width="84" height="84" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <g transform="rotate(-28 50 50)">
          {/* left handle (red) */}
          <path d="M34 6 C28 6 18 12 16 28 C15 38 24 46 38 50 L43 40 Z" fill="#d42020" stroke="#7a1212" strokeWidth="1.6"/>
          <path d="M22 18 C20 26 22 36 30 42" fill="none" stroke="#f28b8b" strokeWidth="2.2" strokeLinecap="round" opacity="0.55"/>
          <path d="M20 30 L17 34 M23 36 L20 40 M27 40 L24 44" stroke="#8b1414" strokeWidth="1.2" strokeLinecap="round" opacity="0.5"/>
          {/* right handle (red) */}
          <path d="M66 6 C72 6 82 12 84 28 C85 38 76 46 62 50 L57 40 Z" fill="#e52b2b" stroke="#7a1212" strokeWidth="1.6"/>
          <path d="M78 18 C80 26 78 36 70 42" fill="none" stroke="#f28b8b" strokeWidth="2.2" strokeLinecap="round" opacity="0.45"/>
          <path d="M80 30 L83 34 M77 36 L80 40 M73 40 L76 44" stroke="#8b1414" strokeWidth="1.2" strokeLinecap="round" opacity="0.5"/>

          {/* pivot */}
          <ellipse cx="50" cy="46" rx="6" ry="5" fill="#b91c1c" stroke="#6f1010" strokeWidth="1.4"/>
          <circle cx="50" cy="46" r="2.8" fill="#7a1212" stroke="#4a0a0a" strokeWidth="1"/>
          <circle cx="50" cy="46" r="1.2" fill="#c9a3a3"/>

          {/* left jaw (moves) */}
          <g className="jaw-l">
            <path d="M43 44 L30 64 L26 84 L34 86 L42 66 L50 50 Z" fill="#3f3f46" stroke="#1f1f23" strokeWidth="1.5"/>
            <path d="M30 64 L26 84 L34 86 L36 74 Z" fill="#52525b" stroke="#1f1f23" strokeWidth="1.1"/>
            <path d="M27 79 L29 84 L33 85" fill="none" stroke="#a1a1aa" strokeWidth="1" />
            <path d="M33 56 L38 60" stroke="#71717a" strokeWidth="1.2" strokeLinecap="round"/>
          </g>
          {/* right jaw (moves) */}
          <g className="jaw-r">
            <path d="M57 44 L70 64 L74 84 L66 86 L58 66 L50 50 Z" fill="#52525b" stroke="#1f1f23" strokeWidth="1.5"/>
            <path d="M70 64 L74 84 L66 86 L64 74 Z" fill="#71717a" stroke="#1f1f23" strokeWidth="1.1"/>
            <path d="M73 79 L71 84 L67 85" fill="none" stroke="#d4d4d8" strokeWidth="1" />
            <path d="M67 56 L62 60" stroke="#a1a1aa" strokeWidth="1.2" strokeLinecap="round"/>
          </g>

          {/* cutting edges */}
          <path d="M33 82 L38 70" stroke="#d4d4d8" strokeWidth="0.9" opacity="0.7"/>
          <path d="M67 82 L62 70" stroke="#e4e4e7" strokeWidth="0.9" opacity="0.7"/>

          {/* brand hint */}
          <text x="50" y="24" fontSize="4.5" fontWeight="700" fill="#fca5a5" textAnchor="middle" fontFamily="Arial, sans-serif" opacity="0.7">FACOM</text>
        </g>
      </svg>
    </div>
  );
}

"use client";

export default function PliersCursor({ x, y, biting }: { x: number; y: number; biting: boolean }) {
  return (
    <div className={`pliers-cursor ${biting ? "biting" : ""}`} style={{ left: x, top: y }} aria-hidden>
      <svg width="120" height="170" viewBox="0 0 100 170" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="rg" x1="0" x2="1">
            <stop offset="0%" stopColor="#a50f14" />
            <stop offset="45%" stopColor="#e53935" />
            <stop offset="100%" stopColor="#7f1010" />
          </linearGradient>
          <linearGradient id="mg" x1="0" x2="1">
            <stop offset="0%" stopColor="#6b7280" />
            <stop offset="50%" stopColor="#d7dbe2" />
            <stop offset="100%" stopColor="#4b5563" />
          </linearGradient>
        </defs>
        <g transform="rotate(-22 50 86)">
          {/* long left handle */}
          <path d="M36 2 L30 2 C23 4 14 18 13 44 C12 62 24 74 40 78 L46 62 L44 2 Z" fill="url(#rg)" stroke="#6b1010" strokeWidth="1.5"/>
          <path d="M22 28 C19 42 21 58 31 66" fill="none" stroke="#f6b2b2" strokeWidth="2.6" strokeLinecap="round" opacity="0.45"/>
          <path d="M19 48 L15 54 M23 56 L19 62 M28 62 L24 68" stroke="#7a1212" strokeWidth="1.3" strokeLinecap="round" opacity="0.55"/>
          <rect x="33" y="10" width="4" height="42" rx="1.2" fill="#7f1d1d" opacity="0.18"/>
          {/* long right handle */}
          <path d="M64 2 L70 2 C77 4 86 18 87 44 C88 62 76 74 60 78 L54 62 L56 2 Z" fill="url(#rg)" stroke="#6b1010" strokeWidth="1.5"/>
          <path d="M78 28 C81 42 79 58 69 66" fill="none" stroke="#f6b2b2" strokeWidth="2.6" strokeLinecap="round" opacity="0.35"/>
          <path d="M81 48 L85 54 M77 56 L81 62 M72 62 L76 68" stroke="#7a1212" strokeWidth="1.3" strokeLinecap="round" opacity="0.55"/>
          <rect x="63" y="10" width="4" height="42" rx="1.2" fill="#7f1d1d" opacity="0.18"/>

          {/* pivot */}
          <ellipse cx="50" cy="74" rx="7.5" ry="6.5" fill="#b71c1c" stroke="#5f0e0e" strokeWidth="1.6"/>
          <circle cx="50" cy="74" r="3.3" fill="#7a1212" stroke="#4a0a0a" strokeWidth="1"/>
          <circle cx="50" cy="74" r="1.3" fill="#d7b0b0"/>

          {/* left jaw (tip near 50,152) */}
          <g className="jaw-l">
            <path d="M43 72 L24 102 L17 146 L28 150 L42 108 L50 80 Z" fill="url(#mg)" stroke="#2f2f35" strokeWidth="1.6"/>
            <path d="M24 102 L17 146 L28 150 L34 116 Z" fill="#7b828d" stroke="#2f2f35" strokeWidth="1.1"/>
            <path d="M21 138 L25 148 L30 149" fill="none" stroke="#d4d4d8" strokeWidth="1" />
            <path d="M30 96 L40 103" stroke="#9ca3af" strokeWidth="1.3" strokeLinecap="round"/>
            <path d="M22 129 L31 131" stroke="#e5e7eb" strokeWidth="0.9" opacity="0.55"/>
          </g>
          {/* right jaw */}
          <g className="jaw-r">
            <path d="M57 72 L76 102 L83 146 L72 150 L58 108 L50 80 Z" fill="url(#mg)" stroke="#2f2f35" strokeWidth="1.6"/>
            <path d="M76 102 L83 146 L72 150 L66 116 Z" fill="#aeb6c2" stroke="#2f2f35" strokeWidth="1.1"/>
            <path d="M79 138 L75 148 L70 149" fill="none" stroke="#e5e7eb" strokeWidth="1" />
            <path d="M70 96 L60 103" stroke="#d1d5db" strokeWidth="1.3" strokeLinecap="round"/>
            <path d="M78 129 L69 131" stroke="#f3f4f6" strokeWidth="0.9" opacity="0.55"/>
          </g>

          {/* cutting edges meet at tip */}
          <path d="M27 146 L46 110" stroke="#eef2f7" strokeWidth="1.1" opacity="0.85"/>
          <path d="M73 146 L54 110" stroke="#eef2f7" strokeWidth="1.1" opacity="0.85"/>
          <circle cx="50" cy="148" r="1.6" fill="#d1d5db" opacity="0.7"/>

          <text x="50" y="30" fontSize="6" fontWeight="800" fill="#f7baba" textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" opacity="0.8">FACOM</text>
          <text x="50" y="38" fontSize="3" fill="#f7baba" textAnchor="middle" fontFamily="Arial, sans-serif" opacity="0.6">997A</text>
        </g>
      </svg>
    </div>
  );
}

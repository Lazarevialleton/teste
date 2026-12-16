"use client";

export default function PliersCursor({ x, y, biting }: { x: number; y: number; biting: boolean }) {
  return (
    <div className={`pliers-cursor ${biting ? "biting" : ""}`} style={{ left: x, top: y }} aria-hidden>
      <svg width="120" height="140" viewBox="0 0 100 150" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="rg" x1="0" x2="1">
            <stop offset="0%" stopColor="#b31217" />
            <stop offset="45%" stopColor="#e53935" />
            <stop offset="100%" stopColor="#8f1111" />
          </linearGradient>
          <linearGradient id="mg" x1="0" x2="1">
            <stop offset="0%" stopColor="#6b7280" />
            <stop offset="50%" stopColor="#d1d5db" />
            <stop offset="100%" stopColor="#4b5563" />
          </linearGradient>
        </defs>
        <g transform="rotate(-24 50 78)">
          {/* left handle */}
          <path d="M33 8 C27 8 14 18 13 40 C12 56 24 66 39 70 L45 58 Z" fill="url(#rg)" stroke="#6b1010" strokeWidth="1.5"/>
          <path d="M22 24 C19 36 21 50 31 58" fill="none" stroke="#f3a6a6" strokeWidth="2.4" strokeLinecap="round" opacity="0.45"/>
          <path d="M19 40 L16 45 M23 48 L20 53 M28 54 L25 59" stroke="#7a1212" strokeWidth="1.2" strokeLinecap="round" opacity="0.55"/>
          <path d="M36 14 L34 52" stroke="#7a1212" strokeWidth="0.8" opacity="0.25"/>
          {/* right handle */}
          <path d="M67 8 C73 8 86 18 87 40 C88 56 76 66 61 70 L55 58 Z" fill="url(#rg)" stroke="#6b1010" strokeWidth="1.5"/>
          <path d="M78 24 C81 36 79 50 69 58" fill="none" stroke="#f3a6a6" strokeWidth="2.4" strokeLinecap="round" opacity="0.35"/>
          <path d="M81 40 L84 45 M77 48 L80 53 M72 54 L75 59" stroke="#7a1212" strokeWidth="1.2" strokeLinecap="round" opacity="0.55"/>
          <path d="M64 14 L66 52" stroke="#7a1212" strokeWidth="0.8" opacity="0.25"/>

          {/* pivot */}
          <ellipse cx="50" cy="64" rx="7" ry="6" fill="#b71c1c" stroke="#5f0e0e" strokeWidth="1.6"/>
          <circle cx="50" cy="64" r="3.2" fill="#7a1212" stroke="#4a0a0a" strokeWidth="1"/>
          <circle cx="50" cy="64" r="1.3" fill="#d7b0b0"/>

          {/* left jaw */}
          <g className="jaw-l">
            <path d="M43 62 L26 90 L18 126 L28 130 L39 96 L50 70 Z" fill="url(#mg)" stroke="#2f2f35" strokeWidth="1.5"/>
            <path d="M26 90 L18 126 L28 130 L33 104 Z" fill="#6b7280" stroke="#2f2f35" strokeWidth="1.1"/>
            <path d="M20 120 L23 128 L27 129" fill="none" stroke="#d4d4d8" strokeWidth="1" />
            <path d="M31 84 L39 91" stroke="#9ca3af" strokeWidth="1.3" strokeLinecap="round"/>
            <path d="M22 112 L30 114" stroke="#e5e7eb" strokeWidth="0.8" opacity="0.5"/>
          </g>
          {/* right jaw */}
          <g className="jaw-r">
            <path d="M57 62 L74 90 L82 126 L72 130 L61 96 L50 70 Z" fill="url(#mg)" stroke="#2f2f35" strokeWidth="1.5"/>
            <path d="M74 90 L82 126 L72 130 L67 104 Z" fill="#9ca3af" stroke="#2f2f35" strokeWidth="1.1"/>
            <path d="M80 120 L77 128 L73 129" fill="none" stroke="#e5e7eb" strokeWidth="1" />
            <path d="M69 84 L61 91" stroke="#d1d5db" strokeWidth="1.3" strokeLinecap="round"/>
            <path d="M78 112 L70 114" stroke="#f3f4f6" strokeWidth="0.8" opacity="0.5"/>
          </g>

          {/* cutting edges */}
          <path d="M27 123 L37 98" stroke="#e5e7eb" strokeWidth="1" opacity="0.75"/>
          <path d="M73 123 L63 98" stroke="#f3f4f6" strokeWidth="1" opacity="0.75"/>

          <text x="50" y="32" fontSize="5.2" fontWeight="800" fill="#f7baba" textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" opacity="0.75">FACOM</text>
          <text x="50" y="39" fontSize="2.6" fill="#f7baba" textAnchor="middle" fontFamily="Arial, sans-serif" opacity="0.55">997A</text>
        </g>
      </svg>
    </div>
  );
}

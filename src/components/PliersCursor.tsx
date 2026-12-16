"use client";

export default function PliersCursor({ x, y, biting }: { x: number; y: number; biting: boolean }) {
  return (
    <div className={`pliers-cursor ${biting ? "biting" : ""}`} style={{ left: x, top: y }} aria-hidden>
      <svg width="120" height="216" viewBox="0 0 100 180" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="grip" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ff6b6b" />
            <stop offset="45%" stopColor="#d31f2a" />
            <stop offset="100%" stopColor="#7a0d14" />
          </linearGradient>
          <linearGradient id="steel" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6b7280" />
            <stop offset="35%" stopColor="#f3f4f6" />
            <stop offset="65%" stopColor="#9ca3af" />
            <stop offset="100%" stopColor="#4b5563" />
          </linearGradient>
          <radialGradient id="bolt" cx="35%" cy="30%">
            <stop offset="0%" stopColor="#f9fafb" />
            <stop offset="65%" stopColor="#9ca3af" />
            <stop offset="100%" stopColor="#4b5563" />
          </radialGradient>
        </defs>

        <path d="M38 4 C31 5 22 14 18 30 C14 46 18 62 31 78 C37 85 43 88 48 90 L53 74 C47 70 42 62 39 52 C35 38 35 20 40 7 Z" fill="url(#grip)" stroke="#650c12" strokeWidth="1.6" />
        <path d="M62 4 C69 5 78 14 82 30 C86 46 82 62 69 78 C63 85 57 88 52 90 L47 74 C53 70 58 62 61 52 C65 38 65 20 60 7 Z" fill="url(#grip)" stroke="#650c12" strokeWidth="1.6" />
        <path d="M25 30 C21 43 23 58 33 69" fill="none" stroke="#ffc2c2" strokeWidth="2.4" strokeLinecap="round" opacity="0.45" />
        <path d="M75 30 C79 43 77 58 67 69" fill="none" stroke="#ffc2c2" strokeWidth="2.4" strokeLinecap="round" opacity="0.35" />
        <path d="M21 42 L27 44 M20 50 L26 52 M22 58 L28 60 M25 65 L31 66" stroke="#7f1d1d" strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />
        <path d="M79 42 L73 44 M80 50 L74 52 M78 58 L72 60 M75 65 L69 66" stroke="#7f1d1d" strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />
        <text x="50" y="27" fontSize="6" fontWeight="900" textAnchor="middle" fill="#ffe4e6" fontFamily="Arial Black, Arial, sans-serif" opacity="0.9">FACOM</text>
        <text x="50" y="35" fontSize="3.2" textAnchor="middle" fill="#ffe4e6" fontFamily="Arial, sans-serif" opacity="0.75">997A.20</text>

        <path d="M43 75 L57 75 L62 98 L56 112 L44 112 L38 98 Z" fill="url(#steel)" stroke="#374151" strokeWidth="1.5" />
        <circle cx="50" cy="86" r="8.5" fill="url(#bolt)" stroke="#374151" strokeWidth="1.7" />
        <circle cx="50" cy="86" r="3.6" fill="#6b7280" stroke="#374151" strokeWidth="1" />
        <path d="M47 84 L53 88" stroke="#e5e7eb" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M47 88 L53 84" stroke="#e5e7eb" strokeWidth="1.2" strokeLinecap="round" />

        <g className="jaw-l">
          <path d="M44 88 C39 107 34 128 30 153 L38 168 L48 174 L49 162 C43 140 45 112 50 94 Z" fill="url(#steel)" stroke="#374151" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M34 143 L47 149 M32 149 L46 155 M33 156 L47 161" stroke="#f9fafb" strokeWidth="1.1" strokeLinecap="round" opacity="0.85" />
          <path d="M30 153 L38 168 L48 174" fill="none" stroke="#e5e7eb" strokeWidth="1.4" strokeLinecap="round" />
        </g>
        <g className="jaw-r">
          <path d="M56 88 C61 107 66 128 70 153 L62 168 L52 174 L51 162 C57 140 55 112 50 94 Z" fill="url(#steel)" stroke="#374151" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M66 143 L53 149 M68 149 L54 155 M67 156 L53 161" stroke="#f9fafb" strokeWidth="1.1" strokeLinecap="round" opacity="0.85" />
          <path d="M70 153 L62 168 L52 174" fill="none" stroke="#e5e7eb" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      </svg>
    </div>
  );
}

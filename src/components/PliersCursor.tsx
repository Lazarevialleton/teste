"use client";

export default function PliersCursor({ x, y, biting }: { x: number; y: number; biting: boolean }) {
  return (
    <div className={`pliers-cursor ${biting ? "biting" : ""}`} style={{ left: x, top: y }} aria-hidden>
      <svg width="80" height="140" viewBox="0 0 80 140" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="grip" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ff6b6b" />
            <stop offset="50%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#7f1d1d" />
          </linearGradient>
          <linearGradient id="steel" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#4b5563" />
            <stop offset="30%" stopColor="#9ca3af" />
            <stop offset="70%" stopColor="#d1d5db" />
            <stop offset="100%" stopColor="#374151" />
          </linearGradient>
          <radialGradient id="bolt" cx="35%" cy="30%">
            <stop offset="0%" stopColor="#f3f4f6" />
            <stop offset="60%" stopColor="#9ca3af" />
            <stop offset="100%" stopColor="#4b5563" />
          </radialGradient>
        </defs>

        {/* Poignée gauche - rectangulaire longue */}
        <rect x="6" y="4" width="14" height="68" rx="2" fill="url(#grip)" stroke="#7f1d1d" strokeWidth="1.2" />
        <rect x="8" y="10" width="10" height="4" rx="1" fill="#fee2e2" opacity="0.6" />
        <rect x="8" y="22" width="10" height="4" rx="1" fill="#fee2e2" opacity="0.4" />
        <rect x="8" y="34" width="10" height="4" rx="1" fill="#fee2e2" opacity="0.4" />
        <rect x="8" y="46" width="10" height="4" rx="1" fill="#fee2e2" opacity="0.4" />
        <rect x="8" y="58" width="10" height="4" rx="1" fill="#fee2e2" opacity="0.6" />

        {/* Poignée droite - rectangulaire longue */}
        <rect x="60" y="4" width="14" height="68" rx="2" fill="url(#grip)" stroke="#7f1d1d" strokeWidth="1.2" />
        <rect x="62" y="10" width="10" height="4" rx="1" fill="#fee2e2" opacity="0.6" />
        <rect x="62" y="22" width="10" height="4" rx="1" fill="#fee2e2" opacity="0.4" />
        <rect x="62" y="34" width="10" height="4" rx="1" fill="#fee2e2" opacity="0.4" />
        <rect x="62" y="46" width="10" height="4" rx="1" fill="#fee2e2" opacity="0.4" />
        <rect x="62" y="58" width="10" height="4" rx="1" fill="#fee2e2" opacity="0.6" />

        {/* Pivot central */}
        <ellipse cx="40" cy="76" rx="10" ry="8" fill="url(#steel)" stroke="#374151" strokeWidth="1.5" />
        <circle cx="40" cy="76" r="5" fill="url(#bolt)" stroke="#374151" strokeWidth="1" />
        <circle cx="40" cy="76" r="2" fill="#6b7280" />

        {/* Mâchoire gauche - ouverte par défaut */}
        <g className="jaw-l" transform-origin="40 76">
          <path d="M32 76 C28 90 22 105 18 122 L26 130 L36 124 L38 108 C34 95 35 85 38 78 Z" fill="url(#steel)" stroke="#374151" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M20 110 L34 115 M22 118 L36 121" stroke="#f3f4f6" strokeWidth="1" strokeLinecap="round" opacity="0.7" />
          <path d="M18 122 L26 130 L36 124" fill="none" stroke="#e5e7eb" strokeWidth="1.2" strokeLinecap="round" />
        </g>

        {/* Mâchoire droite - ouverte par défaut */}
        <g className="jaw-r" transform-origin="40 76">
          <path d="M48 76 C52 90 58 105 62 122 L54 130 L44 124 L42 108 C46 95 45 85 42 78 Z" fill="url(#steel)" stroke="#374151" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M60 110 L46 115 M58 118 L44 121" stroke="#f3f4f6" strokeWidth="1" strokeLinecap="round" opacity="0.7" />
          <path d="M62 122 L54 130 L44 124" fill="none" stroke="#e5e7eb" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      </svg>
    </div>
  );
}

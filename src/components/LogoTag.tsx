export default function LogoTag({ hero = false }: { hero?: boolean }) {
  const w = hero ? 520 : 180;
  const h = hero ? 170 : 60;
  return (
    <div style={{ display: "inline-block", lineHeight: 0, filter: hero ? "drop-shadow(0 0 18px rgba(124,58,237,0.45)) drop-shadow(0 0 40px rgba(34,211,238,0.2))" : "drop-shadow(0 0 6px rgba(124,58,237,0.35))" }}>
      <svg width={w} height={h} viewBox="0 0 520 170" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="GPGraff">
        <defs>
          <linearGradient id="g-fill" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff06a" />
            <stop offset="18%" stopColor="#ff5ec4" />
            <stop offset="38%" stopColor="#7df9ff" />
            <stop offset="58%" stopColor="#a3ff12" />
            <stop offset="78%" stopColor="#ff8a3d" />
            <stop offset="100%" stopColor="#c4b5fd" />
          </linearGradient>
          <linearGradient id="g-fill2" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ff4fd8" />
            <stop offset="50%" stopColor="#7dd3fc" />
            <stop offset="100%" stopColor="#fef08a" />
          </linearGradient>
          <filter id="g-outline">
            <feMorphology in="SourceAlpha" operator="dilate" radius="3.2" result="dilated" />
            <feFlood floodColor="#0a0a0a" result="black" />
            <feComposite in="black" in2="dilated" operator="in" result="outline" />
            <feMerge>
              <feMergeNode in="outline" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="g-shadow" x="-10%" y="-10%" width="130%" height="160%">
            <feDropShadow dx="5" dy="6" stdDeviation="0" floodColor="#0a0a0a" floodOpacity="0.55" />
          </filter>
          <style>{`
            .gt { font-family: 'Permanent Marker', 'Marker Felt', 'Comic Sans MS', cursive; font-size: 118px; }
          `}</style>
        </defs>

        {/* drips */}
        <g fill="#ff5ec4">
          <path d="M118 118 L118 148 Q118 158 112 158 Q106 158 106 148 L106 118 Z" />
          <path d="M318 120 L318 145 Q318 153 313 153 Q308 153 308 145 L308 120 Z" fill="#7df9ff" />
          <path d="M430 118 L430 150 Q430 160 424 160 Q418 160 418 150 L418 118 Z" fill="#a3ff12" />
        </g>

        {/* shadow layer */}
        <g transform="translate(6,7) skewX(-6) skewY(-1)">
          <text x="18" y="112" className="gt" fill="#1a0b2e" opacity="0.9">GPGraff</text>
        </g>

        {/* main outlined text */}
        <g filter="url(#g-shadow)" transform="skewX(-6) skewY(-1)">
          <text x="18" y="112" className="gt" fill="url(#g-fill)" stroke="#0a0a0a" strokeWidth="7" paintOrder="stroke fill" strokeLinejoin="round">GPGraff</text>
        </g>

        {/* inner highlight */}
        <g transform="skewX(-6) skewY(-1)" opacity="0.55">
          <text x="18" y="112" className="gt" fill="none" stroke="url(#g-fill2)" strokeWidth="1.5" paintOrder="stroke fill">GPGraff</text>
        </g>

        {/* splashes */}
        <g>
          <circle cx="470" cy="38" r="5" fill="#ff5ec4" />
          <circle cx="486" cy="52" r="3" fill="#7df9ff" />
          <circle cx="500" cy="34" r="4" fill="#fff06a" />
          <circle cx="30" cy="138" r="4" fill="#a3ff12" />
          <circle cx="18" cy="150" r="2.5" fill="#ff8a3d" />
          <path d="M492 80 l8 -3 l-2 8 l7 2 l-8 4 l1 8 l-6 -6 l-8 5 l4 -8 l-7 -4 z" fill="#c4b5fd" opacity="0.9" />
        </g>

        {/* underline spray */}
        <path d="M30 132 Q140 145 260 132 T470 136" stroke="url(#g-fill2)" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.8" />
      </svg>
    </div>
  );
}

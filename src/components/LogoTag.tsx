export default function LogoTag({ hero = false }: { hero?: boolean }) {
  const w = hero ? 360 : 150;
  const h = hero ? 120 : 52;
  return (
    <div style={{ display: "inline-block", lineHeight: 0, filter: hero ? "drop-shadow(0 6px 14px rgba(0,0,0,0.5))" : "none" }}>
      <svg width={w} height={h} viewBox="0 0 520 160" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="GPGraff">
        <defs>
          <linearGradient id="g-fill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ff6ad5" />
            <stop offset="100%" stopColor="#7c3aed" />
          </linearGradient>
          <style>{`.gt { font-family: 'Permanent Marker', 'Marker Felt', 'Comic Sans MS', cursive; font-size: 118px; }`}</style>
        </defs>
        <g transform="skewX(-7) rotate(-1 260 80)">
          <text x="18" y="118" className="gt" fill="#111111" stroke="#111111" strokeWidth="16" paintOrder="stroke fill" strokeLinejoin="round">GPGraff</text>
          <text x="18" y="118" className="gt" fill="url(#g-fill)" stroke="#111111" strokeWidth="5" paintOrder="stroke fill" strokeLinejoin="round">GPGraff</text>
          <text x="22" y="113" className="gt" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="2.2">GPGraff</text>
        </g>
      </svg>
    </div>
  );
}

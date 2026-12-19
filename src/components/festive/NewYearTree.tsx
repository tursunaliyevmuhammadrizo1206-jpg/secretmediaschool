import { motion } from 'framer-motion';

export function NewYearTree({ className = 'w-44 h-52' }: { className?: string }) {
  return (
    <motion.svg
      viewBox="0 0 220 260"
      className={className}
      aria-label="Yangi Yil archasi"
      initial={{ opacity: 0, scale: 0.92, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
    >
      <defs>
        <linearGradient id="treeTop" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2f855a" />
          <stop offset="100%" stopColor="#14532d" />
        </linearGradient>
        <linearGradient id="treeMid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1f7a4c" />
          <stop offset="100%" stopColor="#0f3d26" />
        </linearGradient>
        <linearGradient id="treeBase" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#166534" />
          <stop offset="100%" stopColor="#0a2e1c" />
        </linearGradient>
        <linearGradient id="goldStar" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#f5c542" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>

      {/* Soft snow mound under tree */}
      <ellipse cx="110" cy="242" rx="84" ry="12" fill="rgba(255,255,255,0.22)" />

      {/* Trunk */}
      <rect x="96" y="212" width="28" height="30" rx="4" fill="#5c3a21" />

      {/* Bottom tier */}
      <path d="M110 116 L28 216 Q110 230 192 216 Z" fill="url(#treeBase)" />
      {/* Middle tier */}
      <path d="M110 74 L44 164 Q110 176 176 164 Z" fill="url(#treeMid)" />
      {/* Top tier */}
      <path d="M110 38 L64 114 Q110 124 156 114 Z" fill="url(#treeTop)" />

      {/* Snow highlights on branch tips */}
      <path d="M64 114 Q84 119 96 113" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="4" strokeLinecap="round" />
      <path d="M126 115 Q142 119 156 114" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="4" strokeLinecap="round" />
      <path d="M44 164 Q70 170 86 163" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="4" strokeLinecap="round" />
      <path d="M132 163 Q152 170 176 164" fill="none" stroke="rgba(255,255,255,0.58)" strokeWidth="4" strokeLinecap="round" />
      <path d="M28 216 Q58 223 76 216" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="4.5" strokeLinecap="round" />

      {/* Gold garland ribbons */}
      <path d="M80 96 Q110 112 138 92" fill="none" stroke="#f5c542" strokeWidth="2.5" strokeDasharray="4 4" opacity="0.9" />
      <path d="M62 146 Q110 166 158 142" fill="none" stroke="#f5c542" strokeWidth="2.5" strokeDasharray="4 4" opacity="0.9" />
      <path d="M42 198 Q110 218 178 192" fill="none" stroke="#f5c542" strokeWidth="3" strokeDasharray="5 4" opacity="0.88" />

      {/* Ornaments */}
      <g className="ornament-sway">
        <circle cx="94" cy="94" r="6" fill="#dc2626" />
        <circle cx="92" cy="92" r="2" fill="rgba(255,255,255,0.75)" />
      </g>
      <circle cx="128" cy="102" r="5.5" fill="#f5c542" className="garland-bulb" style={{ animationDuration: '2.1s' }} />
      <circle cx="78" cy="144" r="6.5" fill="#ffffff" className="garland-bulb" style={{ animationDuration: '2.5s', animationDelay: '0.4s' }} />
      <circle cx="114" cy="138" r="7" fill="#dc2626" />
      <circle cx="112" cy="135" r="2" fill="rgba(255,255,255,0.75)" />
      <circle cx="145" cy="152" r="6" fill="#f5c542" className="garland-bulb" style={{ animationDuration: '1.9s', animationDelay: '0.8s' }} />
      <circle cx="62" cy="196" r="7.5" fill="#dc2626" />
      <circle cx="60" cy="193" r="2" fill="rgba(255,255,255,0.75)" />
      <circle cx="98" cy="186" r="6.5" fill="#f5c542" className="garland-bulb" style={{ animationDuration: '2.3s', animationDelay: '0.2s' }} />
      <circle cx="136" cy="202" r="7.5" fill="#dc2626" />
      <circle cx="134" cy="199" r="2" fill="rgba(255,255,255,0.75)" />
      <circle cx="164" cy="188" r="6" fill="#ffffff" className="garland-bulb" style={{ animationDuration: '2.6s', animationDelay: '0.6s' }} />

      {/* Gift boxes beneath */}
      <rect x="44" y="218" width="26" height="22" rx="3" fill="#dc2626" />
      <rect x="55" y="218" width="4" height="22" fill="#f5c542" />
      <rect x="44" y="227" width="26" height="4" fill="#f5c542" />

      <rect x="148" y="220" width="28" height="20" rx="3" fill="#f5c542" />
      <rect x="160" y="220" width="4" height="20" fill="#dc2626" />
      <rect x="148" y="228" width="28" height="4" fill="#dc2626" />

      {/* Golden Star Topper */}
      <g className="star-glow">
        <polygon
          points="110,10 116,26 133,26 119,36 124,52 110,42 96,52 101,36 87,26 104,26"
          fill="url(#goldStar)"
          style={{ filter: 'drop-shadow(0 0 10px rgba(245,197,66,0.75))' }}
        />
      </g>
    </motion.svg>
  );
}

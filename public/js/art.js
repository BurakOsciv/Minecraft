/* Custom Cartoon Isometric Minecraft Gold SVG Artwork (crisp at any zoom!) */
(() => {
  const SPARKLE = (x, y, s, c = '#FFFBEB') =>
    `<path transform="translate(${x},${y}) scale(${s})" d="M0-10 L2.7-2.7 L10 0 L2.7 2.7 L0 10 L-2.7 2.7 L-10 0 L-2.7-2.7Z" fill="${c}" stroke="#2A1A0F" stroke-width="1.8" stroke-linejoin="round"/>`;

  const INGOT = (x, y, scale = 1) => `
    <g transform="translate(${x},${y}) scale(${scale})">
      <polygon points="0,14 26,2 56,14 30,26" fill="#FFF07C" stroke="#2A1A0F" stroke-width="3.2" stroke-linejoin="round"/>
      <polygon points="0,14 30,26 30,40 0,28" fill="#F59E0B" stroke="#2A1A0F" stroke-width="3.2" stroke-linejoin="round"/>
      <polygon points="30,26 56,14 56,28 30,40" fill="#D97706" stroke="#2A1A0F" stroke-width="3.2" stroke-linejoin="round"/>
      <polygon points="10,14 28,6 44,13 26,20" fill="#FFFBEB" opacity="0.75"/>
    </g>`;

  const GOLD_BLOCK = (x, y, scale = 1) => `
    <g transform="translate(${x},${y}) scale(${scale})">
      <polygon points="24,0 48,12 24,24 0,12" fill="#FFF275" stroke="#2A1A0F" stroke-width="3.2" stroke-linejoin="round"/>
      <polygon points="0,12 24,24 24,48 0,36" fill="#FBBF24" stroke="#2A1A0F" stroke-width="3.2" stroke-linejoin="round"/>
      <polygon points="24,24 48,12 48,36 24,48" fill="#D97706" stroke="#2A1A0F" stroke-width="3.2" stroke-linejoin="round"/>
      <polygon points="10,12 24,5 38,12 24,19" fill="#FFFBEB" opacity="0.55"/>
      <rect x="6" y="21" width="10" height="6" rx="1" fill="#FFFBEB" opacity="0.4" transform="skewY(26)"/>
    </g>`;

  const BRAND_ICON = `
    <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="4" width="56" height="56" rx="14" fill="#F59E0B" stroke="#2A1A0F" stroke-width="5"/>
      <rect x="12" y="12" width="40" height="40" rx="8" fill="#FFE156" stroke="#D97706" stroke-width="3"/>
      <polygon points="18,22 36,16 46,24 28,30" fill="#FFFBEB" opacity="0.85"/>
      <path d="M32 18l4 9 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#FFFBEB" stroke="#2A1A0F" stroke-width="2.6" stroke-linejoin="round"/>
    </svg>`;

  const STEVE_FALLBACK = `
    <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      <rect width="64" height="64" fill="#C9966D"/>
      <rect width="64" height="18" fill="#4E342E"/>
      <rect x="0" y="18" width="10" height="8" fill="#4E342E"/>
      <rect x="54" y="18" width="10" height="8" fill="#4E342E"/>
      <rect x="10" y="28" width="14" height="8" fill="#FFFFFF"/>
      <rect x="17" y="28" width="7" height="8" fill="#4338CA"/>
      <rect x="40" y="28" width="14" height="8" fill="#FFFFFF"/>
      <rect x="40" y="28" width="7" height="8" fill="#4338CA"/>
      <rect x="25" y="36" width="14" height="8" fill="#A9714B"/>
      <rect x="18" y="44" width="28" height="10" fill="#5D4037"/>
      <rect x="24" y="44" width="16" height="5" fill="#C9966D"/>
    </svg>`;

  const ART_MAP = {
    pouch: `
      <svg viewBox="0 0 140 140" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="70" cy="118" rx="38" ry="10" fill="rgba(42,26,15,0.18)"/>
        <!-- Leather Pouch -->
        <path d="M42 54 C30 78, 28 114, 70 116 C112 114, 110 78, 98 54 Z" fill="#B45309" stroke="#2A1A0F" stroke-width="4.5" stroke-linejoin="round"/>
        <path d="M48 64 C40 82, 40 105, 64 108" fill="none" stroke="#D97706" stroke-width="5" stroke-linecap="round" opacity="0.65"/>
        <!-- Gold tie collar -->
        <path d="M46 46 L94 46 L90 58 L50 58 Z" fill="#92400E" stroke="#2A1A0F" stroke-width="4" stroke-linejoin="round"/>
        <rect x="42" y="52" width="56" height="10" rx="5" fill="#FFE156" stroke="#2A1A0F" stroke-width="3.5"/>
        <!-- Overflowing gold nuggets -->
        <circle cx="56" cy="42" r="11" fill="#FBBF24" stroke="#2A1A0F" stroke-width="3.5"/>
        <circle cx="72" cy="36" r="13" fill="#FFE156" stroke="#2A1A0F" stroke-width="3.5"/>
        <circle cx="86" cy="43" r="10" fill="#F59E0B" stroke="#2A1A0F" stroke-width="3.5"/>
        <circle cx="68" cy="31" r="4" fill="#FFFBEB"/>
        <!-- Emblem coin on pouch -->
        <circle cx="70" cy="86" r="14" fill="#FFE156" stroke="#2A1A0F" stroke-width="3.5"/>
        <path d="M70 76l3 6 6 1-4.5 4.5 1 6.5-5.5-3-5.5 3 1-6.5L61 83l6-1z" fill="#FFFBEB" stroke="#2A1A0F" stroke-width="1.8"/>
        ${SPARKLE(28, 36, 1.0)}
        ${SPARKLE(112, 52, 0.85, '#FFE156')}
      </svg>`,

    stack: `
      <svg viewBox="0 0 140 140" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="70" cy="116" rx="48" ry="11" fill="rgba(42,26,15,0.18)"/>
        ${INGOT(18, 70, 0.96)}
        ${INGOT(64, 70, 0.96)}
        ${INGOT(41, 56, 0.98)}
        ${INGOT(28, 42, 0.96)}
        ${INGOT(56, 38, 0.96)}
        ${INGOT(41, 24, 1.0)}
        ${SPARKLE(24, 34, 1.0)}
        ${SPARKLE(116, 36, 1.15, '#FFE156')}
        ${SPARKLE(114, 92, 0.78)}
      </svg>`,

    chest: `
      <svg viewBox="0 0 140 140" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="70" cy="118" rx="50" ry="11" fill="rgba(42,26,15,0.2)"/>
        <!-- Glowing light from chest -->
        <polygon points="32,68 18,22 122,22 108,68" fill="#FFFBEB" opacity="0.5"/>
        <!-- Open Lid -->
        <polygon points="22,42 56,22 120,40 86,60" fill="#B45309" stroke="#2A1A0F" stroke-width="4.5" stroke-linejoin="round"/>
        <polygon points="22,42 86,60 86,44 22,26" fill="#92400E" stroke="#2A1A0F" stroke-width="4" stroke-linejoin="round"/>
        <!-- Gold pile inside -->
        <ellipse cx="72" cy="64" rx="34" ry="14" fill="#FBBF24" stroke="#2A1A0F" stroke-width="3.5"/>
        ${INGOT(44, 46, 0.6)}
        ${INGOT(64, 44, 0.62)}
        <circle cx="56" cy="58" r="8" fill="#FFE156" stroke="#2A1A0F" stroke-width="3"/>
        <circle cx="86" cy="58" r="8" fill="#FFE156" stroke="#2A1A0F" stroke-width="3"/>
        <!-- Chest Base -->
        <rect x="24" y="64" width="92" height="48" rx="9" fill="#B45309" stroke="#2A1A0F" stroke-width="4.5"/>
        <rect x="24" y="64" width="92" height="12" rx="4" fill="#FFE156" stroke="#2A1A0F" stroke-width="3.5"/>
        <rect x="24" y="100" width="92" height="12" rx="4" fill="#F59E0B" stroke="#2A1A0F" stroke-width="3.5"/>
        <rect x="36" y="64" width="10" height="48" fill="#FFE156" stroke="#2A1A0F" stroke-width="3"/>
        <rect x="94" y="64" width="10" height="48" fill="#FFE156" stroke="#2A1A0F" stroke-width="3"/>
        <!-- Lock Plate -->
        <rect x="59" y="68" width="22" height="24" rx="5" fill="#FFF07C" stroke="#2A1A0F" stroke-width="3.5"/>
        <circle cx="70" cy="78" r="4" fill="#2A1A0F"/>
        <rect x="68" y="79" width="4" height="7" rx="1" fill="#2A1A0F"/>
        ${SPARKLE(20, 48, 0.95)}
        ${SPARKLE(120, 32, 1.15, '#FFE156')}
      </svg>`,

    crate: `
      <svg viewBox="0 0 140 140" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="70" cy="118" rx="50" ry="11" fill="rgba(42,26,15,0.2)"/>
        <!-- Main Vault Block -->
        <rect x="24" y="48" width="92" height="66" rx="10" fill="#92400E" stroke="#2A1A0F" stroke-width="4.5"/>
        <rect x="32" y="56" width="76" height="50" rx="6" fill="#F59E0B" stroke="#2A1A0F" stroke-width="3.5"/>
        <line x1="34" y1="58" x2="106" y2="104" stroke="#B45309" stroke-width="5"/>
        <line x1="106" y1="58" x2="34" y2="104" stroke="#B45309" stroke-width="5"/>
        <!-- Center Gold Seal -->
        <rect x="52" y="66" width="36" height="30" rx="7" fill="#FFE156" stroke="#2A1A0F" stroke-width="3.5"/>
        <polygon points="70,71 78,81 70,91 62,81" fill="#4ADE80" stroke="#2A1A0F" stroke-width="2.6"/>
        <!-- Gold blocks stacked on top -->
        ${GOLD_BLOCK(28, 18, 0.85)}
        ${GOLD_BLOCK(70, 18, 0.85)}
        ${GOLD_BLOCK(49, 6, 0.85)}
        ${SPARKLE(18, 28, 1.0)}
        ${SPARKLE(122, 42, 1.1, '#FFE156')}
      </svg>`,

    barrel: `
      <svg viewBox="0 0 140 140" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="70" cy="118" rx="46" ry="11" fill="rgba(42,26,15,0.2)"/>
        <!-- Barrel Body -->
        <path d="M34 46 C24 72, 24 94, 34 112 L106 112 C116 94, 116 72, 106 46 Z" fill="#B45309" stroke="#2A1A0F" stroke-width="4.5" stroke-linejoin="round"/>
        <path d="M52 46 C46 72, 46 94, 52 112" fill="none" stroke="#78350F" stroke-width="3.5"/>
        <path d="M88 46 C94 72, 94 94, 88 112" fill="none" stroke="#78350F" stroke-width="3.5"/>
        <!-- Royal Purple & Gold Bands -->
        <rect x="27" y="62" width="86" height="12" rx="5" fill="#FFE156" stroke="#2A1A0F" stroke-width="3.5"/>
        <rect x="29" y="92" width="82" height="12" rx="5" fill="#A855F7" stroke="#2A1A0F" stroke-width="3.5"/>
        <!-- Gold overflowing top -->
        <ellipse cx="70" cy="46" rx="36" ry="12" fill="#D97706" stroke="#2A1A0F" stroke-width="4"/>
        <circle cx="52" cy="40" r="11" fill="#FFE156" stroke="#2A1A0F" stroke-width="3"/>
        <circle cx="70" cy="32" r="14" fill="#FFF07C" stroke="#2A1A0F" stroke-width="3.2"/>
        <circle cx="88" cy="40" r="11" fill="#FBBF24" stroke="#2A1A0F" stroke-width="3"/>
        ${INGOT(44, 18, 0.72)}
        <polygon points="70,6 76,18 90,12 84,28 56,28 50,12 64,18" fill="#FFE156" stroke="#2A1A0F" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="70" cy="21" r="3.5" fill="#FB7185" stroke="#2A1A0F" stroke-width="1.5"/>
        ${SPARKLE(18, 42, 1.0)}
        ${SPARKLE(122, 34, 1.15, '#FFE156')}
      </svg>`,

    hoard: `
      <svg viewBox="0 0 140 140" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="70" cy="120" rx="56" ry="12" fill="rgba(42,26,15,0.22)"/>
        <!-- Radiant gold pyramid base -->
        ${GOLD_BLOCK(14, 72, 0.96)}
        ${GOLD_BLOCK(46, 72, 0.96)}
        ${GOLD_BLOCK(78, 72, 0.96)}
        <!-- Middle tier -->
        ${GOLD_BLOCK(30, 48, 0.96)}
        ${GOLD_BLOCK(62, 48, 0.96)}
        <!-- Top gold block -->
        ${GOLD_BLOCK(46, 24, 0.98)}
        <!-- Royal Cartoon Crown on Peak -->
        <g transform="translate(42, 4)">
          <path d="M4 26 L0 6 L16 16 L28 0 L40 16 L56 6 L52 26 Z" fill="#FFF07C" stroke="#2A1A0F" stroke-width="4" stroke-linejoin="round"/>
          <circle cx="28" cy="18" r="4.5" fill="#FB7185" stroke="#2A1A0F" stroke-width="2"/>
          <circle cx="14" cy="19" r="3.5" fill="#38BDF8" stroke="#2A1A0F" stroke-width="1.8"/>
          <circle cx="42" cy="19" r="3.5" fill="#4ADE80" stroke="#2A1A0F" stroke-width="1.8"/>
        </g>
        ${SPARKLE(16, 40, 1.15)}
        ${SPARKLE(124, 38, 1.2, '#FFE156')}
        ${SPARKLE(20, 108, 0.8, '#FFE156')}
        ${SPARKLE(122, 104, 0.95)}
      </svg>`
  };

  window.GoldArt = {
    brandIcon: BRAND_ICON,
    steveFallback: STEVE_FALLBACK,
    getPackSvg(artKey) {
      return ART_MAP[artKey] || ART_MAP.chest;
    }
  };
})();

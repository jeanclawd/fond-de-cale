/* ---------- ART: our own crew, drawn as two-ink block prints. Everything is inline SVG. ---------- */
const Art = (() => {
  const K = '#15262b', P = '#f3e6c8'; // ink, paper
  const cut = (d, w = 2) => `<path d="${d}" fill="none" stroke="${P}" stroke-width="${w}" stroke-linecap="round"/>`;
  const ink = (d, w) => w ? `<path d="${d}" fill="none" stroke="${K}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="${d}" fill="${K}"/>`;
  const dot = (x, y, r, f = P) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const TINT = { rat: '#e0a52e', octopus: '#d9553b', swordfish: '#5b9fb0', turtle: '#7fa35a', gull: '#d98a9a' };
  const waves = y => [0, 8, 16].map((d, i) => ink(`M${6 + i * 3} ${y + d}q5.5 -5 11 0t11 0t11 0t11 0t11 0t11 0t11 0t${9 - i * 6} 0`, 1.6)).join('');
  const DRAW = {
    rat: () => `${ink('M70 88C92 86 92 66 82 58', 3.5)}
      ${dot(27, 34, 15, K)}${dot(73, 34, 15, K)}${dot(27, 34, 8, TINT.rat)}${dot(73, 34, 8, TINT.rat)}
      ${ink('M50 26C70 26 78 44 72 58C67 70 58 82 50 84C42 82 33 70 28 58C22 44 30 26 50 26Z')}
      <path d="M27 41C34 30 66 30 73 41L71 47C60 40 40 40 29 47Z" fill="${TINT.octopus}"/>${dot(38, 40.5, 1.7)}${dot(50, 38.2, 1.7)}${dot(62, 40.5, 1.7)}
      ${dot(40, 54, 4)}${dot(60, 54, 4)}${dot(41, 55, 2, K)}${dot(59, 55, 2, K)}${dot(50, 77, 3.4, TINT.octopus)}
      ${cut('M41 70L20 65M41 73L21 76M59 70L80 65M59 73L79 76', 1.3)}${ink('M28 64L18 62M29 75L17 78M72 64L82 62M71 75L83 78', 1.3)}
      <path d="M46 82h8v9h-3.4v-6h-1.2v6H46Z" fill="${P}" stroke="${K}" stroke-width="1.2"/>`,
    octopus: () => `${ink('M50 14C72 14 80 32 74 48C71 56 70 60 72 64H28C30 60 29 56 26 48C20 32 28 14 50 14Z')}
      ${ink('M32 60C30 76 12 74 12 62C12 54 21 54 21 60M42 62C42 86 22 96 14 86M58 62C58 86 78 96 86 86M68 60C70 76 88 74 88 62C88 54 79 54 79 60M50 62C50 78 44 84 50 94', 7.5)}
      ${cut('M36 24C31 30 31 36 33 41M42 20C40 21 39 22 38 23', 2)}
      ${dot(40, 46, 6.5)}${dot(60, 46, 6.5)}<path d="M34 46a6.5 6.5 0 0 1 13 0ZM53 46a6.5 6.5 0 0 1 13 0Z" fill="${K}"/><path d="M34 45.4h13M53 45.4h13" stroke="${P}" stroke-width="1.4"/>${dot(41, 49, 2, K)}${dot(59, 49, 2, K)}
      ${cut('M45 58q5 3.5 10 0', 1.8)}${[[33, 70], [27, 74], [40, 78], [35, 85], [67, 70], [73, 74], [60, 78], [65, 85], [49, 76], [48, 84]].map(([x, y]) => dot(x, y, 1.3)).join('')}
      ${dot(15, 82, 6.5, TINT.rat)}<circle cx="15" cy="82" r="6.5" fill="none" stroke="${K}" stroke-width="1.8"/>${dot(85, 82, 6.5, TINT.rat)}<circle cx="85" cy="82" r="6.5" fill="none" stroke="${K}" stroke-width="1.8"/>`,
    swordfish: () => `<g transform="rotate(-32 50 54)">${ink('M-4 55L30 50.5V57Z')}
      ${ink('M26 53C34 42 54 40 70 47C78 50.5 84 52 90 53C84 57 78 59 70 61C54 67 34 64 26 53Z')}${ink('M44 45C46 30 54 26 62 25C58 33 60 40 66 47Z')}${ink('M50 62C50 72 44 77 38 78C41 71 40 66 42 62Z')}${ink('M84 53C90 48 94 38 100 34C98 44 97 50 97 53C97 57 99 64 102 74C94 69 90 59 84 53Z')}
      <path d="M31 56.5C44 62 60 61 76 56C62 66 42 66 31 56.5Z" fill="${P}"/>${dot(37, 50.5, 3)}${dot(36.6, 50.8, 1.5, K)}${cut('M45 46C43 50 43 54 45 58M50 32L55 43M56 29L60 42', 1.6)}${cut('M54 50h14M58 53.6h14', 1.3)}</g>
      ${waves(88)}`,
    turtle: () => `${ink('M30 40C14 32 8 40 9 50C18 50 26 52 32 54ZM70 40C86 32 92 40 91 50C82 50 74 52 68 54ZM34 74C26 80 24 88 28 94C36 92 40 86 42 80ZM66 74C74 80 76 88 72 94C64 92 60 86 58 80Z')}
      ${ink('M50 10C58 10 61 17 60 24C59 30 56 33 50 33C44 33 41 30 40 24C39 17 42 10 50 10Z')}${dot(45.5, 19, 2.2)}${dot(54.5, 19, 2.2)}
      <ellipse cx="50" cy="58" rx="27" ry="30" fill="${K}"/><ellipse cx="50" cy="58" rx="22.5" ry="25.5" fill="none" stroke="${P}" stroke-width="1.5"/>
      ${cut('M50 43L61 50V65L50 72L39 65V50ZM50 43V33M61 50L70 46M61 65L70 70M50 72V83M39 65L30 70M39 50L30 46', 1.7)}
      <path d="M47 51h6v4h4v6h-4v4h-6v-4h-4v-6h4Z" fill="${TINT.octopus}"/>`,
    gull: () => `${ink('M20 92C20 70 30 62 34 50C36 42 34 38 36 30C39 18 56 14 64 24C68 29 68 36 65 42C62 50 68 56 72 66C76 76 76 84 74 92Z')}
      <path d="M40 34C42 22 56 19 61 27C65 34 60 44 57 50C61 60 66 68 66 80C56 74 44 60 40 34Z" fill="${P}"/>
      <path d="M62 28L70 30C76 32 77 37 73 41C71 38 68 37 62 37Z" fill="${TINT.rat}" stroke="${K}" stroke-width="1.6"/>
      <g transform="rotate(-9 58 29)"><rect x="54" y="23.5" width="14" height="10" rx="1.5" fill="${K}"/><rect x="68" y="22" width="13" height="13" rx="1.5" fill="${TINT.octopus}" stroke="${K}" stroke-width="1.8"/><rect x="81" y="20.5" width="13" height="16" rx="1.5" fill="${K}"/></g>
      ${cut('M28 84C32 74 38 68 42 60M36 87C40 78 45 73 48 67M45 89C48 83 51 79 54 75', 1.8)}${ink('M39 27C44 16 58 14 64 23L41 32Z')}${cut('M43 26.5L60 20', 1.4)}`,
  };
  const pic = (r, cls = '') => `<svg class="pic ${cls}" viewBox="0 0 100 104" aria-hidden="true">${DRAW[r]()}</svg>`;
  const seal = r => `<svg class="seal" viewBox="0 0 100 104" style="--t:${TINT[r]}" aria-hidden="true"><circle cx="50" cy="52" r="51" fill="${TINT[r]}"/><g transform="translate(12 12) scale(.76)">${DRAW[r]()}</g></svg>`;
  const back = `<svg class="pic" viewBox="0 0 100 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="100" height="130" fill="#b23f2c"/><rect x="7" y="7" width="86" height="116" rx="4" fill="none" stroke="${P}" stroke-width="2"/><g fill="none" stroke="${P}" stroke-width="3" stroke-linecap="round"><path d="M50 40V92M36 52H64M28 74C30 88 40 93 50 93C60 93 70 88 72 74M24 80L28 73L34 78M66 78L72 73L76 80"/><circle cx="50" cy="34" r="6"/></g></svg>`;
  const coin = '<svg class="coin" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.6" fill="#e0a52e" stroke="#15262b" stroke-width="1.8"/><path d="M10 5.5v9M6.6 10h6.8" stroke="#15262b" stroke-width="1.8"/></svg>';
  return { TINT, pic, seal, back, coin, raw: r => DRAW[r]() };
})();

// The twelve alchemists. Portraits are drawn as SVG so they stay crisp at every size.
// These are documented PLACEHOLDER portraits: replace them with final artwork later
// (see ASSETS.md) without changing any gameplay code — only avatarSvg() needs to change.

let catalogue = null;

export async function loadAvatars() {
  if (catalogue) return catalogue;
  const res = await fetch('data/avatars.json');
  catalogue = await res.json();
  return catalogue;
}

export function avatarInfo(id) {
  return (catalogue || []).find((a) => a.id === id) || null;
}

// Drawing parameters: robe colours, accent, aura, skin, hair, style and chest emblem.
const LOOK = {
  'moon-alchemist':    { robe: ['#1b2a5c', '#0e1633'], accent: '#dfe6f5', aura: '#7c8fd0', skin: '#e8c4a0', hair: '#d9dde8', style: 'long',    emblem: 'crescent' },
  'forest-mystic':     { robe: ['#11613f', '#083322'], accent: '#9fe0a8', aura: '#2e9d6a', skin: '#6b4226', hair: '#1c1410', style: 'hood',    emblem: 'leaf' },
  'flame-weaver':      { robe: ['#8f1d1d', '#4a0c0c'], accent: '#f6c45a', aura: '#e0602a', skin: '#c68b59', hair: '#2a120c', style: 'short',   emblem: 'flame' },
  'celestial-scholar': { robe: ['#5a3c96', '#2b1a52'], accent: '#e2d6ff', aura: '#8e6bd8', skin: '#f1d3b5', hair: '#3b2418', style: 'bun',     emblem: 'stars' },
  'shadow-keeper':     { robe: ['#1a1b24', '#07080c'], accent: '#c8cedb', aura: '#3b3f57', skin: '#8d5524', hair: '#0c0c10', style: 'hood',    emblem: 'eye' },
  'crystal-sorcerer':  { robe: ['#5fb3c9', '#6b4fa8'], accent: '#f1fbff', aura: '#9fe3f0', skin: '#ffdfc4', hair: '#eef3f7', style: 'short',   emblem: 'crystal' },
  'ancient-wanderer':  { robe: ['#6b5338', '#3a2b1b'], accent: '#d9c28f', aura: '#a88752', skin: '#a66a3e', hair: '#c9c5bb', style: 'beard',   emblem: 'staff' },
  'dream-weaver':      { robe: ['#c9a6e8', '#8b6fc4'], accent: '#ffe1f2', aura: '#f2b8e0', skin: '#e0ac69', hair: '#f5c9e4', style: 'long',    emblem: 'swirl' },
  'storm-caller':      { robe: ['#173a7a', '#0a1a3d'], accent: '#9fd2ff', aura: '#3c7fd6', skin: '#5c3a21', hair: '#101820', style: 'wild',    emblem: 'bolt' },
  'sun-guardian':      { robe: ['#d9a632', '#8a6114'], accent: '#fff1b8', aura: '#f3c04f', skin: '#c68642', hair: '#2b1a0e', style: 'helm',    emblem: 'sun' },
  'rune-architect':    { robe: ['#2f5257', '#17292c'], accent: '#7ff0d8', aura: '#3fa892', skin: '#7a4b2a', hair: '#1b1210', style: 'braid',   emblem: 'rune' },
  'ethereal-seeker':   { robe: ['#e8e6f0', '#a9b6cf'], accent: '#ffffff', aura: '#c8e6ff', skin: '#f5e1d0', hair: '#f8f8ff', style: 'circlet', emblem: 'orb' },
};

const EMBLEMS = {
  crescent: '<path d="M53 80 a6 6 0 1 1 -6 -6 a4.5 4.5 0 1 0 6 6z"/>',
  leaf: '<path d="M50 74 C56 76 57 83 50 88 C43 83 44 76 50 74z"/>',
  flame: '<path d="M50 73 C55 78 56 82 53 86 C52 83 51 82 50 81 C49 83 47 85 47 86 C44 82 46 78 50 73z"/>',
  stars: '<path d="M50 74 l1.6 4 4 .3 -3 2.6 1 4 -3.6 -2.2 -3.6 2.2 1 -4 -3 -2.6 4 -.3z"/>',
  eye: '<path d="M43 81 Q50 74 57 81 Q50 88 43 81z"/><circle cx="50" cy="81" r="2" fill="#07080c"/>',
  crystal: '<path d="M50 72 L55 80 L50 89 L45 80z"/>',
  staff: '<path d="M50 73 v15" stroke-width="2"/><circle cx="50" cy="73" r="2.5"/>',
  swirl: '<path d="M50 81 m-5 0 a5 5 0 1 0 5 -5 a3 3 0 1 0 3 3" fill="none" stroke-width="1.6"/>',
  bolt: '<path d="M52 72 L46 82 H50 L48 89 L55 78 H51z"/>',
  sun: '<circle cx="50" cy="81" r="3.5"/><path d="M50 74v2.5M50 86v2.5M43 81h2.5M55 81h2.5M45 76l1.8 1.8M53.2 84.2l1.8 1.8M45 86l1.8-1.8M53.2 77.8L55 76" stroke-width="1.4"/>',
  rune: '<path d="M47 73 V89 M47 76 L54 80 L47 84 M54 80 V89" fill="none" stroke-width="1.8"/>',
  orb: '<circle cx="50" cy="81" r="4.5" fill-opacity=".85"/><circle cx="48.5" cy="79.5" r="1.4" fill="#fff"/>',
};

let uid = 0;

/** Returns an SVG string for an avatar portrait. */
export function avatarSvg(id, { title } = {}) {
  const L = LOOK[id] || LOOK['moon-alchemist'];
  const n = `av${++uid}`;
  const label = title || (avatarInfo(id) || {}).name || 'Alchemist';
  const backHair = {
    long: `<path d="M33 44 C30 62 30 74 26 86 L74 86 C70 74 70 62 67 44 Z" fill="${L.hair}"/>`,
    braid: `<path d="M64 46 C70 58 68 70 72 84" stroke="${L.hair}" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    circlet: `<path d="M36 44 C34 56 35 62 37 66 L63 66 C65 62 66 56 64 44 Z" fill="${L.hair}"/>`,
  }[L.style] || '';
  const frontHair = {
    long: `<path d="M36 46 C36 30 44 26 50 26 C58 26 65 31 64 46 C60 38 56 35 50 35 C44 35 40 39 36 46 Z" fill="${L.hair}"/>`,
    short: `<path d="M37 44 C36 31 44 27 50 27 C57 27 64 31 63 44 C61 37 57 34 50 34 C43 34 39 37 37 44 Z" fill="${L.hair}"/>`,
    bun: `<circle cx="50" cy="24" r="6" fill="${L.hair}"/><path d="M37 45 C36 31 44 28 50 28 C57 28 64 32 63 45 C60 38 56 35 50 35 C44 35 40 38 37 45 Z" fill="${L.hair}"/>`,
    wild: `<path d="M34 45 L36 32 L40 34 L42 26 L46 30 L50 22 L53 29 L58 25 L60 33 L65 31 L66 45 C61 37 56 34 50 34 C44 34 39 38 34 45 Z" fill="${L.hair}"/>`,
    braid: `<path d="M37 45 C36 31 44 27 50 27 C57 27 64 31 63 45 C60 37 56 34 50 34 C44 34 40 37 37 45 Z" fill="${L.hair}"/>`,
    beard: `<path d="M38 42 C38 31 44 28 50 28 C57 28 62 31 62 42 C59 36 55 34 50 34 C45 34 41 36 38 42 Z" fill="${L.hair}"/><path d="M39 50 C40 62 45 67 50 67 C55 67 60 62 61 50 C57 55 54 56 50 56 C46 56 43 55 39 50 Z" fill="${L.hair}"/>`,
    circlet: `<path d="M37 44 C36 31 44 28 50 28 C57 28 64 31 63 44 C60 37 56 34 50 34 C44 34 40 37 37 44 Z" fill="${L.hair}"/><path d="M37 38 Q50 32 63 38" stroke="${L.accent}" stroke-width="1.5" fill="none"/><circle cx="50" cy="34.5" r="2" fill="${L.aura}"/>`,
    hood: '',
    helm: '',
  }[L.style];
  const hood = L.style === 'hood'
    ? `<path d="M27 72 C24 42 34 20 50 20 C66 20 76 42 73 72 C67 60 64 44 50 40 C36 44 33 60 27 72 Z" fill="${L.robe[1]}"/><path d="M33 64 C33 42 40 26 50 26 C60 26 67 42 67 64" fill="none" stroke="${L.accent}" stroke-opacity=".35" stroke-width="1"/>`
    : '';
  const helm = L.style === 'helm'
    ? `<path d="M35 44 C34 28 42 22 50 22 C58 22 66 28 65 44 L61 44 C60 36 56 32 50 32 C44 32 40 36 39 44 Z" fill="${L.robe[0]}" stroke="${L.accent}" stroke-width="1"/><path d="M50 14 L53 22 L47 22 Z" fill="${L.accent}"/>`
    : '';
  const faceShade = L.style === 'hood' ? `<ellipse cx="50" cy="47" rx="13" ry="15" fill="#000" fill-opacity=".35"/>` : '';

  return `<svg viewBox="0 0 100 100" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="${n}a" cx="50%" cy="42%" r="60%">
      <stop offset="0%" stop-color="${L.aura}" stop-opacity=".75"/>
      <stop offset="55%" stop-color="${L.aura}" stop-opacity=".18"/>
      <stop offset="100%" stop-color="#0d1630"/>
    </radialGradient>
    <linearGradient id="${n}r" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${L.robe[0]}"/>
      <stop offset="100%" stop-color="${L.robe[1]}"/>
    </linearGradient>
    <clipPath id="${n}c"><circle cx="50" cy="50" r="49"/></clipPath>
  </defs>
  <g clip-path="url(#${n}c)">
    <rect width="100" height="100" fill="url(#${n}a)"/>
    <circle cx="22" cy="24" r=".9" fill="${L.accent}" opacity=".8"/><circle cx="80" cy="30" r=".7" fill="${L.accent}" opacity=".7"/><circle cx="74" cy="16" r=".5" fill="#fff" opacity=".7"/>
    ${backHair}
    <path d="M12 104 C14 80 30 68 50 68 C70 68 86 80 88 104 Z" fill="url(#${n}r)"/>
    <path d="M40 68 L50 84 L60 68" fill="none" stroke="${L.accent}" stroke-width="1.4" stroke-opacity=".8"/>
    <rect x="45" y="56" width="10" height="13" rx="3" fill="${L.skin}"/>
    <ellipse cx="50" cy="47" rx="13" ry="15" fill="${L.skin}"/>
    ${faceShade}
    <ellipse cx="45" cy="48" rx="1.8" ry="1.3" fill="${L.accent}"/><ellipse cx="55" cy="48" rx="1.8" ry="1.3" fill="${L.accent}"/>
    <path d="M46.5 55.5 Q50 57.2 53.5 55.5" stroke="#000" stroke-opacity=".35" stroke-width="1" fill="none"/>
    ${frontHair}${hood}${helm}
    <g fill="${L.accent}" stroke="${L.accent}">${EMBLEMS[L.emblem]}</g>
  </g>
  <circle cx="50" cy="50" r="49" fill="none" stroke="#c9a24b" stroke-opacity=".7" stroke-width="1.5"/>
</svg>`;
}

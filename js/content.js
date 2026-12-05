// Game content (names, teasers, Keeper dialogue) and the placeholder artwork for ingredients,
// cages and Mystic Keys. Final illustrations replace ingredientOrb / cageSvg / keySvg later
// without touching gameplay (see ASSETS.md).

let data = null;

export async function loadContent() {
  if (data) return data;
  const [ingredients, locations, dialogue] = await Promise.all(
    ['data/ingredients.json', 'data/locations.json', 'data/dialogue.json'].map((u) => fetch(u).then((r) => r.json())),
  );
  data = { ingredients, locations, dialogue };
  return data;
}

export const ingredient = (id) => data.ingredients.find((i) => i.id === id) || null;
export const location = (id) => data.locations.find((l) => l.id === id) || null;
export const dialogue = () => data.dialogue;
export const ingredientIndex = (id) => data.ingredients.findIndex((i) => i.id === id);

const GLYPHS = {
  tear: 'M50 30 C58 44 62 52 62 58 A12 12 0 0 1 38 58 C38 52 42 44 50 30Z',
  flame: 'M50 30 C60 42 64 50 60 60 C58 66 54 70 50 70 C44 70 40 64 40 58 C40 52 44 48 46 44 C47 50 50 52 52 50 C54 44 52 36 50 30Z',
  dawn: 'M32 60 A18 18 0 0 1 68 60Z M50 34 V40 M36 42 L40 46 M64 42 L60 46 M30 54 H34 M66 54 H70',
  heart: 'M50 68 C36 58 32 50 34 44 C36 38 44 36 50 44 C56 36 64 38 66 44 C68 50 64 58 50 68Z',
  rings: 'M50 50 m-16 0 a16 16 0 1 0 32 0 a16 16 0 1 0 -32 0 M50 50 m-8 0 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0',
  drop: 'M50 32 C56 44 60 50 60 56 A10 10 0 0 1 40 56 C40 50 44 44 50 32Z M44 58 C48 64 54 64 56 60',
  star: 'M50 32 L55 45 L69 45 L58 53 L62 67 L50 59 L38 67 L42 53 L31 45 L45 45Z',
  lotus: 'M50 66 C40 60 36 50 38 42 C44 46 48 52 50 58 C52 52 56 46 62 42 C64 50 60 60 50 66Z M50 58 C46 48 46 40 50 32 C54 40 54 48 50 58Z',
  crown: 'M34 62 L36 42 L44 52 L50 38 L56 52 L64 42 L66 62Z',
  feather: 'M60 32 C44 38 38 52 40 68 C50 62 60 48 60 32Z M40 68 L58 36',
  crystal: 'M50 30 L62 46 L50 70 L38 46Z M38 46 H62 M50 30 V70',
  wave: 'M30 54 C36 46 42 46 48 54 C54 62 60 62 66 54 C68 52 70 50 72 50 M30 44 C36 36 42 36 48 44',
  hourglass: 'M38 32 H62 M38 68 H62 M40 34 C40 46 50 48 50 50 C50 52 40 54 40 66 H60 C60 54 50 52 50 50 C50 48 60 46 60 34Z',
  thread: 'M32 60 C40 30 60 70 68 40 M34 40 C44 56 56 44 66 60',
  sun: 'M50 50 m-10 0 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0 M50 30 V36 M50 64 V70 M30 50 H36 M64 50 H70 M36 36 L40 40 M60 60 L64 64 M36 64 L40 60 M60 40 L64 36',
  dew: 'M50 34 C55 44 58 48 58 54 A8 8 0 0 1 42 54 C42 48 45 44 50 34Z M36 66 C44 62 56 62 64 66',
  infinity: 'M50 50 C44 40 32 40 32 50 C32 60 44 60 50 50 C56 40 68 40 68 50 C68 60 56 60 50 50Z',
  void: 'M50 50 m-16 0 a16 16 0 1 0 32 0 a16 16 0 1 0 -32 0',
  wisp: 'M50 68 C40 62 40 50 48 46 C42 40 46 32 54 34 C50 38 56 42 58 48 C62 56 58 64 50 68Z',
  spark: 'M50 30 L53 47 L70 50 L53 53 L50 70 L47 53 L30 50 L47 47Z',
};

const FILLED = new Set(['tear', 'flame', 'heart', 'drop', 'star', 'lotus', 'crown', 'wisp', 'spark', 'infinity']);

let n = 0;

/** A glowing orb with the ingredient's sigil. */
export function ingredientOrb(id, { dim = false } = {}) {
  const ing = ingredient(id);
  const c = ing ? ing.color : '#c9a24b';
  const g = GLYPHS[ing ? ing.glyph : 'spark'];
  const k = `orb${++n}`;
  const filled = FILLED.has(ing ? ing.glyph : 'spark');
  return `<svg viewBox="0 0 100 100" aria-hidden="true" class="orb${dim ? ' is-dim' : ''}">
    <defs><radialGradient id="${k}" cx="50%" cy="45%" r="55%"><stop offset="0%" stop-color="#fff" stop-opacity=".95"/><stop offset="35%" stop-color="${c}" stop-opacity=".9"/><stop offset="100%" stop-color="${c}" stop-opacity="0"/></radialGradient></defs>
    <circle cx="50" cy="50" r="46" fill="url(#${k})"/>
    <path d="${g}" fill="${filled ? '#0b1022' : 'none'}" fill-opacity=".55" stroke="#0b1022" stroke-opacity=".7" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

/** An enchanted cage tinted with the ingredient's colour, with the orb floating inside. */
export function cageSvg(id) {
  const ing = ingredient(id);
  const c = ing ? ing.color : '#c9a24b';
  const bars = Array.from({ length: 9 }, (_, i) => {
    const x = 40 + i * 15;
    return `<path d="M${x} 210 V${92 + Math.abs(4 - i) * Math.abs(4 - i) * 3.5}" />`;
  }).join('');
  return `<svg viewBox="0 0 200 240" class="cage" aria-hidden="true">
    <ellipse cx="100" cy="222" rx="78" ry="12" fill="${c}" opacity=".18"/>
    <g class="cage__orb">${ingredientOrb(id).replace('<svg ', '<svg x="55" y="95" width="90" height="90" ')}</g>
    <g fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" class="cage__bars">
      <path d="M30 210 H170 M34 200 H166" stroke-width="5"/>
      <path d="M40 120 C40 60 160 60 160 120" stroke-width="4"/>
      ${bars}
      <path d="M100 52 V36 M92 36 H108" stroke-width="4"/>
      <circle cx="100" cy="30" r="6"/>
    </g>
    <g class="cage__runes" fill="${c}" font-family="'Noto Sans Runic', serif" font-size="14" text-anchor="middle">
      <text x="48" y="196">ᚠ</text><text x="76" y="196">ᚱ</text><text x="124" y="196">ᛟ</text><text x="152" y="196">ᛉ</text>
    </g>
  </svg>`;
}

/** A Mystic Key: bow shaped by the ingredient's sigil, bit cut by its index. */
export function keySvg(id) {
  const ing = ingredient(id);
  const c = ing ? ing.color : '#c9a24b';
  const idx = Math.max(0, ingredientIndex(id));
  const teeth = [0, 1, 2].map((t) => `<rect x="${72 + t * 8}" y="${58}" width="5" height="${6 + ((idx + t * 3) % 4) * 3}" />`).join('');
  return `<svg viewBox="0 0 100 100" class="mkey" aria-hidden="true">
    <g fill="${c}" stroke="#0b1022" stroke-width="1">
      <circle cx="26" cy="50" r="16" fill="none" stroke="${c}" stroke-width="6"/>
      <rect x="40" y="46" width="52" height="8" rx="2"/>
      ${teeth}
    </g>
    <g transform="translate(26 50) scale(.32) translate(-50 -50)"><path d="${GLYPHS[ing ? ing.glyph : 'spark']}" fill="none" stroke="${c}" stroke-width="5"/></g>
  </svg>`;
}

# Asset replacement guide

Everything visual in Milestone 1 is drawn in code (SVG and CSS). These are **placeholders**, not final artwork. They can be replaced without touching gameplay.

| Asset | Where it is now | How to replace |
|---|---|---|
| Twelve alchemist portraits | `js/avatars.js` → `avatarSvg(id)` draws each portrait from the `LOOK` table | Put final images in `assets/avatars/<id>.webp` (square, at least 512 × 512) and change `avatarSvg()` to return `<img src="assets/avatars/${id}.webp" alt="…">`. The twelve ids are listed in `data/avatars.json` and must not change. |
| Alchemist names and descriptions | `data/avatars.json` | Edit the text. Keep the `id` values. |
| Laboratory objects (pouch, grimoire, hourglass and others) | `ART` in `js/laboratory.js` | Replace each SVG string with an `<img>` tag pointing to `assets/laboratory/<object>.webp`. |
| Landing rune ring | `index.html` (SVG) and `RUNES` in `js/app.js` | Edit the runes or replace the SVG. |
| Prologue backgrounds | `.prologue-stage[data-mood=…]` rules in `css/main.css` | Set `background-image: url(assets/story/<mood>.webp)` for each mood. |
| Prologue text | `data/story.json` | Edit freely. |
| Ingredient orbs, enchanted cages, Mystic Keys | `ingredientOrb()`, `cageSvg()` and `keySvg()` in `js/content.js` (colour and sigil per ingredient from `data/ingredients.json`) | Return `<img>` tags pointing to `assets/ingredients/<id>.webp`, `assets/cages/<id>.webp` and `assets/keys/<id>.webp`. Ids are I01–I20. |
| The Jungle Keeper | `KEEPER_SVG` in `js/expeditions.js` | Replace with an `<img>` of the final Keeper artwork. |
| Jungle board | `tileSvg()` and `boardSvg()` in `js/jungle.js` draw each tile from `js/map-data.js` | Either restyle the tile drawings, or place one illustrated 1500 × 1500 image under the locations layer. The terrain grid (walkable tiles) must stay the same in both `js/map-data.js` and the Worker's `src/map.js`. |
| App icon | `assets/icons/icon.svg` and the PNGs | Replace all four files, keeping the same names and sizes (192, 512, 512 maskable with safe padding). |

Image-generation prompts for the final avatars, laboratory, jungle, ingredients, cages, keys and Aetheryon will be delivered with Milestone 3, alongside the content they belong to.

// The 15 × 15 jungle: an illustrated board drawn in SVG, the explorer's sprite,
// and movement by keyboard (arrows / WASD), on-screen arrows, or tap-to-walk pathfinding.

import { ENTRANCE, LOCATIONS, MAP_SIZE, TERRAIN, coordName, isWalkable, locationAt } from './map-data.js';
import { findPath } from './pathfinding.js';
import { avatarSvg } from './avatars.js';
import { ingredient, location as locInfo } from './content.js';
import { esc, prefersReducedMotion } from './ui.js';

const T = 100; // tile size in SVG units
const ZOOMS = [36, 48, 62, 80];
const SAVE_EVERY_MS = 10_000;

let st = null;

// deterministic pseudo-random numbers so the board looks the same for everyone
function rnd(x, y, s = 0) {
  let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(s + 1, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

const cell = (x, y) => (x >= 0 && y >= 0 && x < MAP_SIZE && y < MAP_SIZE ? TERRAIN[y][x] : null);
const isRoad = (x, y) => ['=', 'B', 'E'].includes(cell(x, y)) || Boolean(locationAt(x, y));

function tileSvg(x, y) {
  const c = TERRAIN[y][x];
  const X = x * T;
  const Y = y * T;
  const shade = 0.85 + rnd(x, y) * 0.3;
  let s = '';
  const floor = `<rect x="${X}" y="${Y}" width="${T}" height="${T}" fill="#0f2c20" opacity="${shade.toFixed(2)}"/>`;
  const water = `<rect x="${X}" y="${Y}" width="${T}" height="${T}" fill="#0b2b42"/><path d="M${X + 12} ${Y + 38} q12 -8 24 0 t24 0 t24 0 M${X + 6} ${Y + 70} q12 -8 24 0 t24 0 t24 0" stroke="#4a8db8" stroke-opacity=".45" stroke-width="3" fill="none" class="wave"/>`;
  if (c === 'W') return water;
  if (c === 'B') {
    const horizontal = cell(x, y - 1) === 'W' || cell(x, y + 1) === 'W' ? false : true;
    const planks = Array.from({ length: 6 }, (_, i) => horizontal
      ? `<path d="M${X + 8 + i * 16} ${Y + 26} V${Y + 74}"/>`
      : `<path d="M${X + 26} ${Y + 8 + i * 16} H${X + 74}"/>`).join('');
    return `${water}<rect x="${horizontal ? X : X + 22}" y="${horizontal ? Y + 22 : Y}" width="${horizontal ? T : 56}" height="${horizontal ? 56 : T}" fill="#5a4630" stroke="#2a1d10" stroke-width="3"/><g stroke="#2a1d10" stroke-width="2">${planks}</g>`;
  }
  s += floor;
  // leaf litter
  for (let i = 0; i < 3; i++) s += `<circle cx="${X + 10 + rnd(x, y, i) * 80}" cy="${Y + 10 + rnd(x, y, i + 9) * 80}" r="${2 + rnd(x, y, i + 4) * 3}" fill="#1d4a33" opacity=".7"/>`;
  if (isRoad(x, y)) {
    const w = 34;
    const cx = X + T / 2;
    const cy = Y + T / 2;
    s += `<g fill="#6b5a3a" opacity=".55"><circle cx="${cx}" cy="${cy}" r="${w / 2 + 2}"/>`;
    if (isRoad(x - 1, y)) s += `<rect x="${X}" y="${cy - w / 2}" width="${T / 2}" height="${w}"/>`;
    if (isRoad(x + 1, y)) s += `<rect x="${cx}" y="${cy - w / 2}" width="${T / 2}" height="${w}"/>`;
    if (isRoad(x, y - 1)) s += `<rect x="${cx - w / 2}" y="${Y}" width="${w}" height="${T / 2}"/>`;
    if (isRoad(x, y + 1)) s += `<rect x="${cx - w / 2}" y="${cy}" width="${w}" height="${T / 2}"/>`;
    s += '</g>';
  }
  if (c === 'T') {
    for (let i = 0; i < 4; i++) {
      const cx = X + 20 + rnd(x, y, i + 20) * 60;
      const cy = Y + 20 + rnd(x, y, i + 30) * 60;
      const r = 20 + rnd(x, y, i + 40) * 14;
      s += `<circle cx="${cx}" cy="${cy + 6}" r="${r}" fill="#04140d" opacity=".6"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#0b4a2f"/><circle cx="${cx - r * 0.3}" cy="${cy - r * 0.3}" r="${r * 0.45}" fill="#15693f" opacity=".7"/>`;
    }
  }
  if (c === 'M') {
    const peak = Y + 8 + rnd(x, y, 5) * 16;
    const mid = X + 40 + rnd(x, y, 6) * 20;
    s += `<polygon points="${X + 2},${Y + 96} ${mid},${peak} ${X + 98},${Y + 96}" fill="#2c3352"/><polygon points="${mid},${peak} ${X + 98},${Y + 96} ${mid + 6},${Y + 96}" fill="#1c2238"/><polygon points="${mid - 12},${peak + 22} ${mid},${peak} ${mid + 13},${peak + 24} ${mid + 4},${peak + 18}" fill="#c8cedb" opacity=".85"/>`;
  }
  if (c === 'f') {
    for (let i = 0; i < 5; i++) {
      const cx = X + 14 + rnd(x, y, i + 50) * 72;
      const cy = Y + 18 + rnd(x, y, i + 60) * 66;
      s += `<path d="M${cx - 6} ${cy} a6 5 0 0 1 12 0 Z" fill="#7ff0d8" class="glow-soft"/><rect x="${cx - 1.5}" y="${cy}" width="3" height="6" fill="#cfe"/>`;
    }
  }
  if (c === '*') {
    for (let i = 0; i < 7; i++) {
      const cx = X + 12 + rnd(x, y, i + 70) * 76;
      const cy = Y + 12 + rnd(x, y, i + 80) * 76;
      s += `<circle cx="${cx}" cy="${cy}" r="3.5" fill="${i % 2 ? '#f3a6d8' : '#c9b6ff'}" class="glow-soft"/>`;
    }
  }
  if (c === 'r') {
    s += `<g fill="#4b4a52" stroke="#24232a" stroke-width="2"><rect x="${X + 14}" y="${Y + 30}" width="24" height="40"/><rect x="${X + 58}" y="${Y + 46}" width="28" height="24"/><rect x="${X + 40}" y="${Y + 70}" width="22" height="12"/></g>`;
  }
  if (c === 'E') {
    s += `<path d="M${X + 26} ${Y + 92} V${Y + 44} A24 24 0 0 1 ${X + 74} ${Y + 44} V${Y + 92}" fill="none" stroke="#c9a24b" stroke-width="5"/>`;
  }
  return s;
}

function locationSvg(loc, progress) {
  const cx = loc.x * T + T / 2;
  const cy = loc.y * T + T / 2;
  const info = locInfo(loc.id);
  const explored = progress.exploredLocations.includes(loc.id);
  const visited = progress.visitedLocations.includes(loc.id);
  const state = explored ? 'explored' : visited ? 'visited' : 'unexplored';
  const color = explored ? '#9aa0b4' : visited ? '#b9a4ff' : '#f3d08a';
  return `<g class="loc loc--${state}" data-loc="${loc.id}">
    <circle cx="${cx}" cy="${cy}" r="38" fill="${color}" opacity=".16" class="loc-halo"/>
    <circle cx="${cx}" cy="${cy}" r="22" fill="#0a0f20" stroke="${color}" stroke-width="3"/>
    <path d="M${cx} ${cy - 14} L${cx + 4} ${cy - 4} L${cx + 14} ${cy} L${cx + 4} ${cy + 4} L${cx} ${cy + 14} L${cx - 4} ${cy + 4} L${cx - 14} ${cy} L${cx - 4} ${cy - 4}Z" fill="${color}"/>
    ${explored ? `<path d="M${cx - 9} ${cy + 1} l6 6 l12 -13" stroke="#0a0f20" stroke-width="4" fill="none"/>` : ''}
    <text x="${cx}" y="${cy + 46}" class="loc-label">${esc(info ? info.name.replace(/^The /, '') : loc.id)}</text>
  </g>`;
}

function boardSvg(progress, avatarId) {
  let tiles = '';
  for (let y = 0; y < MAP_SIZE; y++) for (let x = 0; x < MAP_SIZE; x++) tiles += tileSvg(x, y);
  let grid = '';
  for (let i = 1; i < MAP_SIZE; i++) grid += `<path d="M${i * T} 0 V${MAP_SIZE * T} M0 ${i * T} H${MAP_SIZE * T}"/>`;
  let labels = '';
  for (let i = 0; i < MAP_SIZE; i++) {
    labels += `<text x="${i * T + T / 2}" y="-14" class="axis">${String.fromCharCode(65 + i)}</text>`;
    labels += `<text x="-20" y="${i * T + T / 2 + 6}" class="axis">${i + 1}</text>`;
  }
  const flies = Array.from({ length: 14 }, (_, i) => `<circle class="ff" cx="${rnd(i, 3) * 1500}" cy="${rnd(i, 7) * 1500}" r="4" style="--d:${(rnd(i, 9) * 6).toFixed(1)}s"/>`).join('');
  return `<svg class="jungle-svg" viewBox="-44 -44 1588 1588" role="img" aria-label="Map of the jungle">
    <defs>
      <radialGradient id="fog" cx="50%" cy="50%" r="72%"><stop offset="55%" stop-color="#030806" stop-opacity="0"/><stop offset="100%" stop-color="#030806" stop-opacity=".75"/></radialGradient>
    </defs>
    <rect x="-44" y="-44" width="1588" height="1588" fill="#06100c"/>
    <g class="tiles">${tiles}</g>
    <g class="grid" stroke="#c9a24b" stroke-opacity=".07" stroke-width="2">${grid}</g>
    <g class="locs">${LOCATIONS.map((l) => locationSvg(l, progress)).join('')}</g>
    <text x="${ENTRANCE.x * T + T / 2}" y="${ENTRANCE.y * T + T + 30}" class="loc-label">Entrance</text>
    <g class="fireflies-map">${flies}</g>
    <rect x="0" y="0" width="1500" height="1500" fill="url(#fog)" pointer-events="none"/>
    <g class="sprite"><ellipse cx="50" cy="88" rx="26" ry="8" fill="#000" opacity=".45"/><circle cx="50" cy="50" r="40" fill="none" stroke="#f3d08a" stroke-width="3" class="sprite-ring"/>${avatarSvg(avatarId).replace('<svg ', '<svg x="14" y="14" width="72" height="72" ')}</g>
    <g class="axes">${labels}</g>
  </svg>`;
}

// ---------------------------------------------------------------------------------------------

function placeSprite(instant) {
  const g = st.root.querySelector('.sprite');
  g.style.transition = instant || prefersReducedMotion() ? 'none' : `transform ${st.stepMs}ms linear`;
  g.style.transform = `translate(${st.pos.x * T}px, ${st.pos.y * T}px)`;
}

function centreOn(smooth = true) {
  const vp = st.viewport;
  const svg = st.root.querySelector('.jungle-svg');
  const sr = svg.getBoundingClientRect();
  const vr = vp.getBoundingClientRect();
  const scale = sr.width / 1588;
  const px = sr.left - vr.left + vp.scrollLeft + (st.pos.x * T + T / 2 + 44) * scale;
  const py = sr.top - vr.top + vp.scrollTop + (st.pos.y * T + T / 2 + 44) * scale;
  vp.scrollTo({ left: px - vp.clientWidth / 2, top: py - vp.clientHeight / 2, behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto' });
}

function applyZoom() {
  const svg = st.root.querySelector('.jungle-svg');
  st.size = Math.round(ZOOMS[st.zoom] * 1588 / T);
  svg.setAttribute('width', st.size);
  svg.setAttribute('height', st.size);
  centreOn(false);
}

function updateCard() {
  const card = document.querySelector('#screen-jungle .jungle-card');
  const where = document.querySelector('#screen-jungle .jungle-where');
  const loc = locationAt(st.pos.x, st.pos.y);
  where.textContent = loc ? `${locInfo(loc.id).name}, ${coordName(st.pos.x, st.pos.y)}` : `You stand at ${coordName(st.pos.x, st.pos.y)}`;
  if (!loc) { card.hidden = true; card.innerHTML = ''; return; }
  const info = locInfo(loc.id);
  const explored = st.progress.exploredLocations.includes(loc.id);
  const visited = st.progress.visitedLocations.includes(loc.id);
  let body;
  if (explored) {
    body = `<p>You have already freed the ingredient that waited here. Nothing more is caged in this place.</p>`;
  } else {
    body = `<p>${esc(info.teaser)}</p>
      ${visited ? '<p class="quiet">You searched here before. The cage can be found again.</p>' : ''}
      <button class="btn btn--gold" data-action="search-location">Search ${esc(info.name)}</button>
      <p class="quiet small">You can search only one place on each expedition.</p>`;
  }
  card.innerHTML = `<h3>${esc(info.name)}</h3>${body}`;
  card.hidden = false;
}

function maybeSave(force = false) {
  const now = Date.now();
  if (!force && now - st.lastSaveAt < SAVE_EVERY_MS) return;
  if (st.savedPos && st.savedPos.x === st.pos.x && st.savedPos.y === st.pos.y) return;
  st.lastSaveAt = now;
  st.savedPos = { ...st.pos };
  st.onSavePosition({ ...st.pos });
}

async function walk(path) {
  const token = ++st.walkToken;
  for (const step of path) {
    if (token !== st.walkToken || !st.active) return;
    st.pos = step;
    placeSprite(false);
    centreOn(true);
    await new Promise((r) => setTimeout(r, st.stepMs));
  }
  if (token !== st.walkToken) return;
  updateCard();
  maybeSave(Boolean(locationAt(st.pos.x, st.pos.y)));
}

function stepBy(dx, dy) {
  if (!st || !st.active) return;
  const nx = st.pos.x + dx;
  const ny = st.pos.y + dy;
  if (!isWalkable(nx, ny)) return;
  walk([{ x: nx, y: ny }]);
}

function onKey(e) {
  if (!st || !st.active || document.querySelector('dialog[open]') || !document.getElementById('coach').hidden) return;
  if (e.target.closest && e.target.closest('input, textarea')) return;
  const map = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0], W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0] };
  const m = map[e.key];
  if (!m) return;
  e.preventDefault();
  stepBy(m[0], m[1]);
}

function onMapClick(e) {
  if (!st || !st.active) return;
  const svg = st.root.querySelector('.jungle-svg');
  const pt = svg.createSVGPoint();
  pt.x = e.clientX;
  pt.y = e.clientY;
  const p = pt.matrixTransform(svg.getScreenCTM().inverse());
  const x = Math.floor(p.x / T);
  const y = Math.floor(p.y / T);
  const path = findPath(st.pos, { x, y });
  if (path && path.length) walk(path);
}

function onVisibility() {
  if (document.visibilityState === 'hidden' && st && st.active) maybeSave(true);
}

// ---------------------------------------------------------------------------------------------

export function openJungle({ expedition, progress, avatarId, onSearch, onSavePosition }) {
  const screen = document.getElementById('screen-jungle');
  const root = screen.querySelector('.jungle-map');
  root.innerHTML = boardSvg(progress, avatarId);
  const narrow = window.matchMedia('(max-width: 700px)').matches;
  st = {
    active: true,
    root,
    viewport: screen.querySelector('.jungle-viewport'),
    pos: { ...(expedition.position || ENTRANCE) },
    savedPos: { ...(expedition.position || ENTRANCE) },
    lastSaveAt: Date.now(),
    progress,
    zoom: narrow ? 1 : 2,
    size: 0,
    stepMs: prefersReducedMotion() ? 40 : 150,
    walkToken: 0,
    expedition,
    onSearch,
    onSavePosition,
  };
  applyZoom();
  placeSprite(true);
  updateCard();
  requestAnimationFrame(() => centreOn(false));
}

export function closeJungle() {
  if (st) { st.active = false; st.walkToken++; }
}

export const currentPosition = () => (st ? { ...st.pos } : null);

export function initJungle() {
  const screen = document.getElementById('screen-jungle');
  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onVisibility);
  screen.querySelector('.jungle-map').addEventListener('click', onMapClick);
  screen.querySelector('.dpad').addEventListener('click', (e) => {
    const b = e.target.closest('[data-move]');
    if (!b) return;
    const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[b.dataset.move];
    stepBy(d[0], d[1]);
  });
  screen.addEventListener('click', (e) => {
    const act = e.target.closest('[data-action]');
    if (!act || !st) return;
    if (act.dataset.action === 'zoom-in' && st.zoom < ZOOMS.length - 1) { st.zoom++; applyZoom(); }
    if (act.dataset.action === 'zoom-out' && st.zoom > 0) { st.zoom--; applyZoom(); }
    if (act.dataset.action === 'search-location') {
      const loc = locationAt(st.pos.x, st.pos.y);
      if (loc) st.onSearch(loc, { ...st.pos }, act);
    }
  });
}

export function ingredientName(id) {
  const i = ingredient(id);
  return i ? i.name : 'an ingredient';
}

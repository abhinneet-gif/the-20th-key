// GENERATED from tools/map.py — keep the website copy (js/map-data.js) and the Worker copy (src/map.js) identical.
// Coordinates: x = column (A=0 … O=14), y = row (1=0 … 15=14).

export const MAP_SIZE = 15;

// Terrain: . forest floor, = ancient path, B stone bridge, r ruins, f glowing mushrooms, * magical flowers, E entrance (all walkable);
// T ancient trees, M mountain, W deep water (blocked).
export const TERRAIN = [
  "MMr.=.TT.=.MMW.",
  "M.=.=.T..=..BW.",
  "MM..=..f.=.T=W.",
  "T...=.=====.=B=",
  "TT..=.W.W=...*.",
  ".=..=.W.W=T.TTT",
  ".=====B.WWWB==.",
  "T.f..=WWW.=...M",
  "TT=..=..=.=.=MM",
  ".=*.T====.=.=..",
  ".=..T.=.=...=..",
  "M=.=..=MM.=====",
  ".===..=.M.=.TT=",
  "W.f...=.=*..==.",
  "WW..TT=E====.=="
];

export const WALKABLE = '.=BrfE*';

export const ENTRANCE = { x: 7, y: 14 }; // H15

export const LOCATIONS = [
  { id: 'L01', coord: 'C2', x: 2, y: 1 },
  { id: 'L02', coord: 'M3', x: 12, y: 2 },
  { id: 'L03', coord: 'B6', x: 1, y: 5 },
  { id: 'L04', coord: 'F4', x: 5, y: 3 },
  { id: 'L05', coord: 'I2', x: 8, y: 1 },
  { id: 'L06', coord: 'N7', x: 13, y: 6 },
  { id: 'L07', coord: 'E1', x: 4, y: 0 },
  { id: 'L08', coord: 'H6', x: 7, y: 5 },
  { id: 'L09', coord: 'C10', x: 2, y: 9 },
  { id: 'L10', coord: 'L5', x: 11, y: 4 },
  { id: 'L11', coord: 'F8', x: 5, y: 7 },
  { id: 'L12', coord: 'K9', x: 10, y: 8 },
  { id: 'L13', coord: 'B13', x: 1, y: 12 },
  { id: 'L14', coord: 'O2', x: 14, y: 1 },
  { id: 'L15', coord: 'E12', x: 4, y: 11 },
  { id: 'L16', coord: 'J12', x: 9, y: 11 },
  { id: 'L17', coord: 'N11', x: 13, y: 10 },
  { id: 'L18', coord: 'H10', x: 7, y: 9 },
  { id: 'L19', coord: 'L14', x: 11, y: 13 },
  { id: 'L20', coord: 'O15', x: 14, y: 14 },
];

export function isWalkable(x, y) {
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= MAP_SIZE || y >= MAP_SIZE) return false;
  return WALKABLE.includes(TERRAIN[y][x]);
}

export function locationAt(x, y) {
  return LOCATIONS.find((l) => l.x === x && l.y === y) || null;
}

export function coordName(x, y) {
  return `${String.fromCharCode(65 + x)}${y + 1}`;
}

/**
 * Painting the rooms of the house: a floor and a wallpaper per zone (a room can have two zones,
 * like the bedroom and bathroom upstairs). Both can be changed in build mode.
 */
import Phaser from 'phaser';

export type Rect = { x: number; y: number; w: number; h: number };
export type Zone = { id: string; name: string; x: number; w: number; wall: string; floor: string };
export type HomeSpec = { key: string; map: { w: number; h: number }; room: Rect; wallTop: number; door?: { x: number; w: number }; zones: Zone[] };
export type Surfaces = Record<string, { wall: string; floor: string }>;

const KEY = (k: string) => `poopyworld.surfaces.${k}.v1`;

export function loadSurfaces(spec: HomeSpec): Surfaces {
  const out: Surfaces = {};
  let saved: Surfaces = {};
  try { saved = JSON.parse(localStorage.getItem(KEY(spec.key)) ?? '{}'); } catch { /* defaults */ }
  for (const z of spec.zones) out[z.id] = { wall: saved[z.id]?.wall ?? z.wall, floor: saved[z.id]?.floor ?? z.floor };
  return out;
}
export function saveSurfaces(spec: HomeSpec, s: Surfaces) {
  try { localStorage.setItem(KEY(spec.key), JSON.stringify(s)); } catch { /* ignore */ }
}

type Ctx = CanvasRenderingContext2D;

function rng(seed: number) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}

/** Draws one wallpaper into a w x h band at (x, y). */
function wallpaper(c: Ctx, scene: Phaser.Scene, id: string, x: number, y: number, w: number, h: number) {
  c.save();
  c.beginPath(); c.rect(x, y, w, h); c.clip();
  const fill = (col: string) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const r = rng(id.length * 97 + x);
  switch (id) {
    case 'cream': {
      const walls = scene.textures.get('walls').getSourceImage() as HTMLImageElement;
      for (let xx = x; xx < x + w; xx += 32) c.drawImage(walls, 224, 0, 32, 96, xx, y, 32, h);
      break;
    }
    case 'stripes-mint': fill('#e4f4ea'); c.fillStyle = '#bfe3cf'; for (let xx = x; xx < x + w; xx += 16) c.fillRect(xx, y, 7, h); break;
    case 'stripes-rose': fill('#fbe6ec'); c.fillStyle = '#f2c4d2'; for (let xx = x; xx < x + w; xx += 16) c.fillRect(xx, y, 7, h); c.fillStyle = '#fff6f8'; for (let xx = x + 10; xx < x + w; xx += 16) c.fillRect(xx, y, 1, h); break;
    case 'dots-blue': fill('#cfe2f4'); c.fillStyle = '#f4faff'; for (let yy = y + 4, row = 0; yy < y + h; yy += 10, row++) for (let xx = x + (row % 2) * 6; xx < x + w; xx += 12) c.fillRect(xx, yy, 2, 2); break;
    case 'flowers': fill('#fff4e0');
      for (let yy = y + 6, row = 0; yy < y + h; yy += 16, row++) for (let xx = x + 4 + (row % 2) * 8; xx < x + w; xx += 16) {
        c.fillStyle = ['#f6a0b8', '#a8c8f0', '#f8d070'][(row + Math.floor(xx / 16)) % 3];
        c.fillRect(xx - 2, yy, 2, 2); c.fillRect(xx + 2, yy, 2, 2); c.fillRect(xx, yy - 2, 2, 2); c.fillRect(xx, yy + 2, 2, 2);
        c.fillStyle = '#f8e070'; c.fillRect(xx, yy, 2, 2);
        c.fillStyle = '#9cc890'; c.fillRect(xx + 3, yy + 4, 2, 1);
      }
      break;
    case 'wainscot': fill('#efe2c4');
      c.fillStyle = '#e4d4b0'; for (let xx = x; xx < x + w; xx += 24) c.fillRect(xx, y, 1, h);
      c.fillStyle = '#8e5c36'; c.fillRect(x, y + h - 42, w, 42);
      c.fillStyle = '#6e4224'; for (let xx = x; xx < x + w; xx += 32) { c.fillRect(xx + 4, y + h - 36, 24, 1); c.fillRect(xx + 4, y + h - 36, 1, 26); c.fillRect(xx + 4, y + h - 10, 24, 1); }
      c.fillStyle = '#b07a4a'; c.fillRect(x, y + h - 44, w, 4);
      break;
    case 'brick': fill('#c9b49a');
      for (let yy = y, row = 0; yy < y + h; yy += 8, row++) for (let xx = x - (row % 2) * 8; xx < x + w; xx += 16) {
        c.fillStyle = ['#b45c3c', '#a8523a', '#be6644'][Math.floor(r() * 3)]; c.fillRect(xx + 1, yy + 1, 14, 6);
        c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(xx + 1, yy + 1, 14, 1);
      }
      break;
    case 'tiles': fill('#f2f6f8'); c.fillStyle = '#cbd4dc';
      for (let xx = x; xx < x + w; xx += 10) c.fillRect(xx, y, 1, h);
      for (let yy = y; yy < y + h; yy += 10) c.fillRect(x, yy, w, 1);
      c.fillStyle = '#9ec8e0'; c.fillRect(x, y + h - 30, w, 3);
      break;
    case 'night': {
      const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#141c3c'); g.addColorStop(1, '#2c3870'); c.fillStyle = g; c.fillRect(x, y, w, h);
      for (let i = 0; i < w / 6; i++) { c.fillStyle = r() > 0.85 ? '#ffe9a0' : '#ffffff'; const s = r() > 0.9 ? 2 : 1; c.fillRect(x + Math.floor(r() * w), y + Math.floor(r() * h), s, s); }
      c.fillStyle = '#fff4d0'; c.beginPath(); c.arc(x + w - 40, y + 22, 9, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#141c3c'; c.beginPath(); c.arc(x + w - 36, y + 19, 8, 0, Math.PI * 2); c.fill();
      break;
    }
    case 'jungle': fill('#2f6a40');
      for (let i = 0; i < w / 5; i++) {
        const lx = x + r() * w, ly = y + r() * h;
        c.fillStyle = ['#3f8a50', '#57a860', '#2a5a36', '#6cbc6c'][Math.floor(r() * 4)];
        c.beginPath(); c.ellipse(lx, ly, 6 + r() * 4, 3, r() * Math.PI, 0, Math.PI * 2); c.fill();
      }
      for (let i = 0; i < w / 60; i++) { c.fillStyle = '#f8a0c0'; const fx = x + r() * w, fy = y + r() * h; c.fillRect(fx, fy, 3, 3); }
      break;
    case 'sunset': {
      const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#7a60c0'); g.addColorStop(0.5, '#f07890'); g.addColorStop(1, '#ffc070'); c.fillStyle = g; c.fillRect(x, y, w, h);
      c.fillStyle = 'rgba(255,240,200,.25)'; for (let yy = y + 8; yy < y + h; yy += 12) c.fillRect(x, yy, w, 1);
      break;
    }
    case 'turtles': fill('#c4ece2');
      for (let yy = y + 10, row = 0; yy < y + h; yy += 22, row++) for (let xx = x + 8 + (row % 2) * 14; xx < x + w; xx += 28) {
        c.fillStyle = '#7cb87a'; c.fillRect(xx - 5, yy - 1, 2, 2); c.fillRect(xx + 3, yy - 1, 2, 2); c.fillRect(xx - 5, yy + 3, 2, 2); c.fillRect(xx + 3, yy + 3, 2, 2); c.fillRect(xx + 6, yy, 3, 3);
        c.fillStyle = '#3e7a48'; c.beginPath(); c.ellipse(xx, yy + 1, 5, 4, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#5a9a5a'; c.fillRect(xx - 2, yy, 4, 2);
      }
      break;
    default: fill('#e8dcc0');
  }
  c.restore();
  if (id !== 'cream') {
    // crown moulding and skirting board
    c.fillStyle = '#fdf8ea'; c.fillRect(x, y, w, 3);
    c.fillStyle = '#c9bfa6'; c.fillRect(x, y + 3, w, 1);
    c.fillStyle = '#7a4e2e'; c.fillRect(x, y + h - 8, w, 8);
    c.fillStyle = '#a06a40'; c.fillRect(x, y + h - 8, w, 2);
  }
}

function floor(c: Ctx, scene: Phaser.Scene, id: string, x: number, y: number, w: number, h: number) {
  c.save();
  c.beginPath(); c.rect(x, y, w, h); c.clip();
  if (id === 'wood' || !scene.textures.exists(`home-floor-${id}`)) {
    const img = scene.textures.get('floorwood').getSourceImage() as HTMLImageElement;
    const rnd = new Phaser.Math.RandomDataGenerator([`floor${x}`]);
    for (let yy = y; yy < y + h; yy += 32) for (let xx = x; xx < x + w; xx += 32) c.drawImage(img, 64, rnd.pick([0, 0, 1, 2]) * 32, 32, 32, xx, yy, 32, 32);
  } else {
    const img = scene.textures.get(`home-floor-${id}`).getSourceImage() as HTMLImageElement;
    for (let yy = y; yy < y + h; yy += img.height) for (let xx = x; xx < x + w; xx += img.width) c.drawImage(img, xx, yy);
  }
  c.restore();
}

/** Paints walls and floors of all zones into one texture and shows it at the back. */
export function paintHome(scene: Phaser.Scene, spec: HomeSpec, s: Surfaces, old?: Phaser.GameObjects.Image) {
  const key = `${spec.key}-paint-${spec.zones.map((z) => `${s[z.id].wall}.${s[z.id].floor}`).join('-')}`;
  if (!scene.textures.exists(key)) {
    const tex = scene.textures.createCanvas(key, spec.map.w, spec.map.h)!;
    const c = tex.getContext();
    c.imageSmoothingEnabled = false;
    const R = spec.room;
    for (const z of spec.zones) {
      floor(c, scene, s[z.id].floor, z.x, R.y, z.w, R.h);
      wallpaper(c, scene, s[z.id].wall, z.x, spec.wallTop, z.w, R.y - spec.wallTop);
    }
    if (spec.door) floor(c, scene, s[spec.zones[0].id].floor, spec.door.x - spec.door.w / 2, R.y + R.h, spec.door.w, 16);
    // soft shadow under the wall
    const grad = c.createLinearGradient(0, R.y, 0, R.y + 14);
    grad.addColorStop(0, 'rgba(40,20,10,0.35)'); grad.addColorStop(1, 'rgba(40,20,10,0)');
    c.fillStyle = grad; c.fillRect(R.x, R.y, R.w, 14);
    tex.refresh();
  }
  if (old) { old.setTexture(key); return old; }
  return scene.add.image(0, 0, key).setOrigin(0).setDepth(-1000);
}

/** A small preview swatch of a wallpaper or floor, as a data URL (for the build menu). */
export function surfacePreview(scene: Phaser.Scene, kind: 'wall' | 'floor', id: string) {
  const cv = document.createElement('canvas');
  cv.width = 64; cv.height = 52;
  const c = cv.getContext('2d')!;
  c.imageSmoothingEnabled = false;
  if (kind === 'wall') wallpaper(c, scene, id, 0, 0, 64, 52);
  else floor(c, scene, id, 0, 0, 64, 52);
  return cv;
}

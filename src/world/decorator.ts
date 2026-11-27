/**
 * Build mode, Sims style. Buy furniture from a catalogue with categories and prices,
 * see a ghost that shows green or red where it fits, move and turn things, give them a colour,
 * sell them back, change the wallpaper and floor of each room, and watch the room's "sfeer" grow.
 * Everything is saved in this browser.
 */
import Phaser from 'phaser';
import { sprites } from '../assets';
import { FURNITURE, FURNITURE_BY_KEY, CATS, SWATCHES, WALLPAPERS, FLOORS, type FurnitureDef, type PlacedItem, type Cat } from '../content/furniture';
import { coins, spend, earn, setCoins } from '../content/coins';
import { loadMystery } from '../content/mystery';
import { loadBirthday, everCelebrated } from '../content/birthday';
import { paintHome, loadSurfaces, saveSurfaces, surfacePreview, type HomeSpec, type Surfaces, type Rect } from './homeRoom';
import { sound } from '../audio/sound';

const GRID = 8;
type Live = { item: PlacedItem; img: Phaser.GameObjects.Image; zone?: Phaser.GameObjects.Zone; glow?: Phaser.GameObjects.Image };
type SolidFn = (x: number, y: number, w: number, h: number) => Phaser.GameObjects.Zone;
type Snapshot = { items: PlacedItem[]; surfaces: Surfaces; coins: number };

const $ = (id: string) => document.getElementById(id)!;
const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export function texOf(def: FurnitureDef): [string, string | undefined] {
  if (def.sprite) { const sp = sprites[def.sprite]; return sp ? [sp[0], def.sprite] : ['__MISSING', undefined]; }
  return [def.tex ?? `home-${def.key}`, undefined];
}

/** Sfeer (mood) of a set of items and surfaces: a score and 0-5 stars. */
export function moodOf(items: PlacedItem[], surfaces: Surfaces) {
  let score = 0;
  for (const it of items) score += FURNITURE_BY_KEY[it.key]?.mood ?? 0;
  for (const s of Object.values(surfaces)) {
    score += WALLPAPERS.find((w) => w.id === s.wall)?.mood ?? 0;
    score += FLOORS.find((f) => f.id === s.floor)?.mood ?? 0;
  }
  const stars = Math.max(0, Math.min(5, Math.floor(score / 9)));
  const words = ['Kaal en leeg', 'Een beginnetje', 'Best gezellig', 'Heel gezellig!', 'Prachtig ingericht!', 'Een droomhuis!'];
  return { score, stars, word: words[stars] };
}

export class Decorator {
  private live: Live[] = [];
  private selected: Live | null = null;
  private placing: { def: FurnitureDef; ghost: Phaser.GameObjects.Image; ok: boolean } | null = null;
  private dragFrom: { x: number; y: number } | null = null;
  private undoStack: Snapshot[] = [];
  private active = false;
  private gridGfx: Phaser.GameObjects.Graphics;
  private nextId = 1;
  private mode: 'buy' | 'build' = 'buy';
  private cat: Cat | 'alles' = 'alles';
  private zoneId: string;
  private surfaces: Surfaces;
  private paint?: Phaser.GameObjects.Image;
  private arrow: Phaser.GameObjects.Text;
  private onCoins = () => this.renderStats();

  constructor(
    private scene: Phaser.Scene,
    private spec: HomeSpec,
    private storageKey: string,
    defaults: PlacedItem[],
    private blocked: Rect[],
    private makeSolid: SolidFn,
    private onChange: (items: PlacedItem[]) => void,
  ) {
    this.zoneId = spec.zones[0].id;
    this.surfaces = loadSurfaces(spec);
    this.paint = paintHome(scene, spec, this.surfaces);
    let items = defaults;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) items = JSON.parse(saved);
    } catch { /* use defaults */ }
    // anything sitting where stairs or doors now are goes back to the shop (with a refund)
    items = items.filter((it) => {
      const def = FURNITURE_BY_KEY[it.key];
      if (!def) return false;
      const f = this.footprint(def, it.x, it.y);
      if (f && this.blocked.some((b) => overlap(f, b))) { earn(def.price); return false; }
      return true;
    });
    this.nextId = Math.max(0, ...items.map((i) => i.id)) + 1;
    for (const it of items) this.spawn({ ...it });
    this.gridGfx = scene.add.graphics().setDepth(4000).setVisible(false);
    this.arrow = scene.add.text(0, 0, '▼', { fontFamily: 'monospace', fontSize: '14px', color: '#ffd23a', stroke: '#3a2418', strokeThickness: 3 }).setOrigin(0.5, 1).setDepth(200000).setVisible(false);
    scene.tweens.add({ targets: this.arrow, y: '-=4', duration: 400, yoyo: true, repeat: -1 });
    this.drawGrid();
    this.wireInput();
    window.addEventListener('coins', this.onCoins);
    scene.events.once('shutdown', () => { window.removeEventListener('coins', this.onCoins); if (this.active) this.toggle(); });
    this.onChange(this.items());
  }

  get isActive() { return this.active; }
  items(): PlacedItem[] { return this.live.map((l) => ({ ...l.item })); }
  get mood() { return moodOf(this.items(), this.surfaces); }

  toggle() {
    this.active = !this.active;
    this.gridGfx.setVisible(this.active);
    $('build-bar').hidden = !this.active;
    const s = this.scene;
    s.registry.set('started', !this.active);
    s.registry.set('building', this.active);
    const player = (s as unknown as { player?: Phaser.GameObjects.Sprite }).player;
    player?.setAlpha(this.active ? 0.35 : 1);
    document.getElementById('hud')!.hidden = this.active;
    if (this.active) { sound.sfx('confirm'); this.renderAll(); this.fitCamera(true); } else { this.cancelPlacing(); this.select(null); sound.sfx('back'); this.fitCamera(false); }
    for (const l of this.live) l.img.input!.enabled = this.active;
  }

  private camBounds: { x: number; y: number; w: number; h: number } | null = null;

  /** In build mode the camera zooms out so the whole room is visible above the menu. */
  private fitCamera(on: boolean) {
    const cam = this.scene.cameras.main;
    const player = (this.scene as unknown as { player?: Phaser.GameObjects.Sprite }).player;
    if (!on) {
      cam.zoomTo(1, 250);
      if (this.camBounds) { const b = this.camBounds; cam.setBounds(b.x, b.y, b.w, b.h); }
      if (player) cam.startFollow(player, true, 0.14, 0.14);
      return;
    }
    const b = cam.getBounds();
    this.camBounds = { x: b.x, y: b.y, w: b.width, h: b.height };
    cam.stopFollow();
    cam.removeBounds();
    requestAnimationFrame(() => {
      const canvas = this.scene.game.canvas.getBoundingClientRect();
      const bar = $('build-bar').getBoundingClientRect();
      const frac = Phaser.Math.Clamp(bar.height / canvas.height, 0, 0.7);
      const r = this.spec.room;
      const top = this.spec.wallTop - 18, bottom = r.y + r.h + 18;
      const z = Math.min(1, (cam.height * (1 - frac) - 8) / (bottom - top), cam.width / (r.w + 40));
      const cx = r.x + r.w / 2, cy = (top + bottom) / 2 + (frac * cam.height) / 2 / z;
      cam.zoomTo(z, 300);
      cam.pan(cx, cy, 300, 'Sine.easeInOut');
    });
  }

  // ---------- items ----------

  private footprint(def: FurnitureDef, x: number, y: number): Rect | null {
    if (!def.solid || def.floor || def.wall) return null;
    const [w, h] = def.solid;
    return { x: x - w / 2, y: y - h, w, h };
  }

  private spawn(item: PlacedItem) {
    const def = FURNITURE_BY_KEY[item.key];
    if (!def) return null;
    const [tex, frame] = texOf(def);
    if (!this.scene.textures.exists(tex)) return null;
    const img = this.scene.add.image(item.x, item.y, tex, frame).setOrigin(0.5, 1).setFlipX(item.flip);
    img.setInteractive({ useHandCursor: true, draggable: true, pixelPerfect: false });
    img.input!.enabled = this.active;
    const l: Live = { item, img };
    if (def.light) l.glow = this.scene.add.image(0, 0, 'glow').setTint(def.light).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.55).setScale(0.55).setDepth(90005);
    this.live.push(l);
    this.refresh(l);
    return l;
  }

  private refresh(l: Live) {
    const def = FURNITURE_BY_KEY[l.item.key];
    l.img.setPosition(l.item.x, l.item.y).setFlipX(l.item.flip);
    if (l.item.tint && l.item.tint !== 0xffffff) l.img.setTint(l.item.tint); else l.img.clearTint();
    l.img.setDepth(def.floor ? -500 + l.item.y / 1000 : def.wall ? 60 + l.item.y / 1000 : l.item.z ?? l.item.y);
    l.glow?.setPosition(l.item.x, l.item.y - l.img.height * (def.wall ? 0.5 : 0.85));
    if (def.solid && !def.floor && !def.wall) {
      const [w, h] = def.solid;
      if (!l.zone) l.zone = this.makeSolid(l.item.x - w / 2, l.item.y - h, w, h);
      l.zone.setPosition(l.item.x, l.item.y - h / 2);
      (l.zone.body as Phaser.Physics.Arcade.StaticBody).updateFromGameObject();
    }
    if (this.selected === l) this.placeArrow();
  }

  private remove(l: Live) {
    l.img.destroy();
    l.zone?.destroy();
    l.glow?.destroy();
    this.live = this.live.filter((x) => x !== l);
  }

  private placeArrow() {
    const l = this.selected;
    this.arrow.setVisible(!!l);
    if (l) this.arrow.setPosition(l.item.x, l.item.y - l.img.height - 2);
  }

  private select(l: Live | null) {
    if (this.selected) this.refresh(this.selected);
    this.selected = l;
    if (l) l.img.setTint(0xffe08a);
    this.placeArrow();
    this.renderSel();
  }

  private snapshot() {
    this.undoStack.push({ items: this.items(), surfaces: JSON.parse(JSON.stringify(this.surfaces)), coins: coins() });
    if (this.undoStack.length > 30) this.undoStack.shift();
  }

  private commit() {
    const items = this.items();
    try { localStorage.setItem(this.storageKey, JSON.stringify(items)); } catch { /* fine */ }
    saveSurfaces(this.spec, this.surfaces);
    this.onChange(items);
    this.renderStats();
  }

  undo() {
    const prev = this.undoStack.pop();
    if (!prev) return;
    for (const l of [...this.live]) this.remove(l);
    for (const it of prev.items) this.spawn(it);
    for (const l of this.live) l.img.input!.enabled = this.active;
    this.surfaces = prev.surfaces;
    this.paint = paintHome(this.scene, this.spec, this.surfaces, this.paint);
    setCoins(prev.coins);
    this.select(null);
    sound.sfx('back');
    this.commit();
    this.renderGrid();
  }

  turn() {
    const l = this.selected;
    if (!l) return;
    this.snapshot();
    const def = FURNITURE_BY_KEY[l.item.key];
    if (def.turnsInto) {
      const item = { ...l.item, key: def.turnsInto };
      this.remove(l);
      const n = this.spawn(item);
      if (n) { n.img.input!.enabled = true; this.select(n); }
    } else {
      l.item.flip = !l.item.flip;
      this.refresh(l);
      l.img.setTint(0xffe08a);
    }
    sound.sfx('wood');
    this.commit();
  }

  sellSelected() {
    const l = this.selected;
    if (!l) return;
    this.snapshot();
    const def = FURNITURE_BY_KEY[l.item.key];
    this.puff(l.item.x, l.item.y);
    this.remove(l);
    this.select(null);
    earn(def.price);
    sound.sfx('coin');
    this.toast(`+${def.price} ● verkocht`);
    this.commit();
  }

  private colour(c: number) {
    const l = this.selected;
    if (!l) return;
    this.snapshot();
    l.item.tint = c;
    this.refresh(l);
    l.img.setTint(c === 0xffffff ? 0xffe08a : c);
    sound.sfx('pop');
    this.commit();
    this.renderSel();
  }

  // ---------- buying ----------

  private startPlacing(def: FurnitureDef) {
    this.cancelPlacing();
    this.select(null);
    const [tex, frame] = texOf(def);
    const ghost = this.scene.add.image(0, 0, tex, frame).setOrigin(0.5, 1).setAlpha(0.75).setDepth(150000);
    this.placing = { def, ghost, ok: false };
    const p = this.scene.input.activePointer;
    this.moveGhost(p.worldX || this.spec.room.x + this.spec.room.w / 2, p.worldY || this.spec.room.y + this.spec.room.h / 2);
    sound.sfx('select');
    this.renderGrid();
    this.renderSel();
  }

  private cancelPlacing() {
    if (!this.placing) return;
    this.placing.ghost.destroy();
    this.placing = null;
    this.renderGrid();
    this.renderSel();
  }

  private clampPos(def: FurnitureDef, h: number, halfW: number, x: number, y: number) {
    const r = this.spec.room;
    const sx = Math.round(x / GRID) * GRID, sy = Math.round(y / GRID) * GRID;
    const cx = Phaser.Math.Clamp(sx, r.x + Math.min(halfW, r.w / 2), r.x + r.w - Math.min(halfW, r.w / 2));
    if (def.wall) return { x: cx, y: Phaser.Math.Clamp(sy, this.spec.wallTop + h + 4, r.y - 2) };
    const minY = def.floor ? r.y + Math.min(h, 40) : r.y + Math.min(def.solid?.[1] ?? 8, 40) + 4;
    return { x: cx, y: Phaser.Math.Clamp(sy, minY, r.y + r.h) };
  }

  private fits(def: FurnitureDef, x: number, y: number, ignore?: Live) {
    const f = this.footprint(def, x, y);
    if (!f) return true;
    if (this.blocked.some((b) => overlap(f, b))) return false;
    for (const l of this.live) {
      if (l === ignore) continue;
      const o = this.footprint(FURNITURE_BY_KEY[l.item.key], l.item.x, l.item.y);
      if (o && overlap(f, o)) return false;
    }
    return true;
  }

  private moveGhost(x: number, y: number) {
    const pl = this.placing;
    if (!pl) return;
    const p = this.clampPos(pl.def, pl.ghost.height, pl.ghost.width / 2, x, y + pl.ghost.height / 2);
    pl.ghost.setPosition(p.x, p.y);
    pl.ok = this.fits(pl.def, p.x, p.y) && coins() >= pl.def.price;
    pl.ghost.setTint(pl.ok ? 0xa8ffa8 : 0xff8080);
  }

  private placeGhost(keepGoing: boolean) {
    const pl = this.placing;
    if (!pl) return;
    if (!pl.ok) { sound.sfx('error'); this.toast(coins() < pl.def.price ? 'Niet genoeg muntjes' : 'Past hier niet'); return; }
    this.snapshot();
    if (!spend(pl.def.price)) return;
    const l = this.spawn({ id: this.nextId++, key: pl.def.key, x: pl.ghost.x, y: pl.ghost.y, flip: pl.ghost.flipX });
    if (l) {
      l.img.input!.enabled = true;
      l.img.setScale(1.15, 0.85);
      this.scene.tweens.add({ targets: l.img, scaleX: 1, scaleY: 1, duration: 260, ease: 'Back.easeOut' });
      this.puff(l.item.x, l.item.y);
    }
    sound.sfx('coin');
    this.toast(`-${pl.def.price} ●`);
    this.commit();
    if (!keepGoing) { this.cancelPlacing(); if (l) this.select(l); }
    else this.moveGhost(pl.ghost.x, pl.ghost.y - pl.ghost.height / 2);
  }

  private puff(x: number, y: number) {
    for (let i = 0; i < 8; i++) {
      const d = this.scene.add.image(x + Phaser.Math.Between(-20, 20), y - 4, 'dot').setScale(3).setTint(0xfff4d6).setAlpha(0.8).setDepth(150001);
      this.scene.tweens.add({ targets: d, y: d.y - Phaser.Math.Between(6, 18), alpha: 0, scale: 4.5, duration: 450, onComplete: () => d.destroy() });
    }
  }

  // ---------- walls and floors ----------

  private setSurface(kind: 'wall' | 'floor', id: string) {
    const cur = this.surfaces[this.zoneId];
    if ((kind === 'wall' ? cur.wall : cur.floor) === id) return;
    const price = (kind === 'wall' ? WALLPAPERS : FLOORS).find((s) => s.id === id)?.price ?? 0;
    if (coins() < price) { sound.sfx('error'); this.toast('Niet genoeg muntjes'); return; }
    this.snapshot();
    spend(price);
    if (kind === 'wall') cur.wall = id; else cur.floor = id;
    this.paint = paintHome(this.scene, this.spec, this.surfaces, this.paint);
    sound.sfx('sparkle');
    if (price) this.toast(`-${price} ●`);
    this.commit();
    this.renderGrid();
  }

  // ---------- input ----------

  private wireInput() {
    const s = this.scene;
    s.input.mouse?.disableContextMenu();
    s.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (this.active && this.placing) this.moveGhost(p.worldX, p.worldY); });
    s.input.on('pointerdown', (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (!this.active) return;
      if (p.rightButtonDown()) { if (this.placing) this.cancelPlacing(); else this.select(null); return; }
      if (this.placing) { this.moveGhost(p.worldX, p.worldY); this.placeGhost(!!(p.event as MouseEvent).shiftKey); return; }
      const l = this.live.find((x) => over.includes(x.img));
      if (!l) this.select(null);
    });
    s.input.on('gameobjectdown', (p: Phaser.Input.Pointer, obj: Phaser.GameObjects.GameObject) => {
      if (!this.active || this.placing || p.rightButtonDown()) return;
      const l = this.live.find((x) => x.img === obj);
      if (l) { this.select(l); sound.sfx('blip'); }
    });
    s.input.on('dragstart', (_p: Phaser.Input.Pointer, obj: Phaser.GameObjects.Image) => {
      if (!this.active || this.placing) return;
      const l = this.live.find((x) => x.img === obj);
      if (l) { this.snapshot(); this.select(l); this.dragFrom = { x: l.item.x, y: l.item.y }; }
    });
    s.input.on('drag', (_p: Phaser.Input.Pointer, obj: Phaser.GameObjects.Image, dx: number, dy: number) => {
      const l = this.live.find((x) => x.img === obj);
      if (!l || !this.active || this.placing) return;
      const def = FURNITURE_BY_KEY[l.item.key];
      const p = this.clampPos(def, l.img.height, l.img.displayWidth / 2, dx, dy);
      l.item.x = p.x; l.item.y = p.y; delete l.item.z;
      this.refresh(l);
      l.img.setTint(this.fits(def, p.x, p.y, l) ? 0xffe08a : 0xff8080);
    });
    s.input.on('dragend', (_p: Phaser.Input.Pointer, obj: Phaser.GameObjects.Image) => {
      if (!this.active) return;
      const l = this.live.find((x) => x.img === obj);
      if (l && this.dragFrom && !this.fits(FURNITURE_BY_KEY[l.item.key], l.item.x, l.item.y, l)) {
        l.item.x = this.dragFrom.x; l.item.y = this.dragFrom.y;
        this.refresh(l);
        sound.sfx('error');
        this.undoStack.pop();
      } else if (l) sound.sfx('wood');
      if (l) l.img.setTint(0xffe08a);
      this.dragFrom = null;
      this.commit();
    });

    const kb = s.input.keyboard!;
    kb.on('keydown-R', () => { if (!this.active) return; if (this.placing) { this.placing.ghost.toggleFlipX(); } else this.turn(); });
    kb.on('keydown-DELETE', () => { if (this.active) this.sellSelected(); });
    kb.on('keydown-BACKSPACE', () => { if (this.active) this.sellSelected(); });
    kb.on('keydown-ESC', () => { if (!this.active) return; if (this.placing) this.cancelPlacing(); else if (this.selected) this.select(null); else this.toggle(); });
    kb.on('keydown-Z', (e: KeyboardEvent) => { if (this.active && (e.ctrlKey || e.metaKey)) this.undo(); });
  }

  private drawGrid() {
    const g = this.gridGfx, r = this.spec.room;
    g.lineStyle(1, 0xffffff, 0.14);
    for (let x = r.x; x <= r.x + r.w; x += 32) g.lineBetween(x, r.y, x, r.y + r.h);
    for (let y = r.y; y <= r.y + r.h; y += 32) g.lineBetween(r.x, y, r.x + r.w, y);
    g.fillStyle(0xff6060, 0.18);
    for (const b of this.blocked) g.fillRect(b.x, b.y, b.w, b.h);
  }

  // ---------- the menu ----------

  private toastTimer = 0;
  private toast(text: string) {
    const t = $('bb-toast');
    t.textContent = text;
    t.hidden = false;
    t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => { t.hidden = true; }, 1400);
  }

  private renderAll() {
    const on = (id: string, fn: () => void) => { const el = $(id); const c = el.cloneNode(true); el.replaceWith(c); c.addEventListener('click', fn); };
    on('build-undo', () => this.undo());
    on('build-done', () => this.toggle());
    document.querySelectorAll<HTMLButtonElement>('#build-bar .bb-tab').forEach((b) => {
      b.onclick = () => { this.mode = b.dataset.mode as 'buy' | 'build'; this.cancelPlacing(); sound.sfx('blip'); this.renderAll(); };
      b.classList.toggle('on', b.dataset.mode === this.mode);
    });
    this.renderStats();
    this.renderCats();
    this.renderGrid();
    this.renderSel();
  }

  private renderStats() {
    if (!this.active) return;
    const m = this.mood;
    $('bb-mood').innerHTML = `Sfeer <span class="stars">${'★'.repeat(m.stars)}${'☆'.repeat(5 - m.stars)}</span> ${m.word}`;
    $('bb-coins').textContent = `● ${coins().toLocaleString('nl-NL')}`;
  }

  private renderCats() {
    const el = $('bb-cats');
    el.innerHTML = '';
    if (this.mode === 'buy') {
      for (const c of CATS) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = `bb-cat${this.cat === c.id ? ' on' : ''}`;
        b.textContent = `${c.icon} ${c.name}`;
        b.onclick = () => { this.cat = c.id; sound.sfx('blip'); this.renderCats(); this.renderGrid(); };
        el.appendChild(b);
      }
    } else {
      for (const z of this.spec.zones) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = `bb-cat${this.zoneId === z.id ? ' on' : ''}`;
        b.textContent = `Kamer: ${z.name}`;
        b.onclick = () => { this.zoneId = z.id; sound.sfx('blip'); this.renderCats(); this.renderGrid(); };
        el.appendChild(b);
      }
    }
  }

  private thumb(def: FurnitureDef) {
    const cv = document.createElement('canvas');
    cv.width = 64; cv.height = 52;
    const [tex, frame] = texOf(def);
    if (!this.scene.textures.exists(tex)) return cv;
    const fr = this.scene.textures.getFrame(tex, frame);
    const c = cv.getContext('2d')!;
    c.imageSmoothingEnabled = false;
    const k = Math.min(64 / fr.cutWidth, 52 / fr.cutHeight, 2);
    const w = fr.cutWidth * k, h = fr.cutHeight * k;
    c.drawImage(fr.source.image as CanvasImageSource, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, (64 - w) / 2, (52 - h) / 2, w, h);
    return cv;
  }

  private renderGrid() {
    if (!this.active) return;
    const el = $('build-catalog');
    el.innerHTML = '';
    const money = coins();
    const card = (cv: HTMLCanvasElement, name: string, price: number, on: boolean, click: () => void) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `bb-card${on ? ' on' : ''}${price > money ? ' poor' : ''}`;
      const n = document.createElement('span'); n.className = 'name'; n.textContent = name;
      const p = document.createElement('span'); p.className = 'price'; p.textContent = price ? `● ${price}` : 'gratis';
      b.append(cv, n, p);
      b.onclick = click;
      el.appendChild(b);
    };
    if (this.mode === 'buy') {
      const m = loadMystery();
      for (const f of FURNITURE) {
        if (f.hidden || (this.cat !== 'alles' && f.cat !== this.cat)) continue;
        const bd = loadBirthday();
        const bdayOk = everCelebrated() || (f.key === 'balloons' && bd.step >= 2) || (f.key === 'gifts' && bd.step >= 3);
        const locked = (f.unlock === 'hiero' && !m.hiero) || (f.unlock === 'finale' && !m.finale) || (f.unlock === 'bday' && !bdayOk);
        if (locked) {
          const cv = this.thumb(f);
          const c = cv.getContext('2d')!; c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(40,30,30,.85)'; c.fillRect(0, 0, 64, 52);
          card(cv, '🔒 ' + (f.unlock === 'hiero' ? 'Ontcijfer de inscriptie in Hollowmere' : f.unlock === 'bday' ? 'Een verrassing voor 19 december' : 'Los het geheim van Hollowmere op'), f.price, false, () => { sound.sfx('error'); this.toast('Nog op slot'); });
          continue;
        }
        card(this.thumb(f), f.name, f.price, this.placing?.def.key === f.key, () => this.startPlacing(f));
      }
    } else {
      const cur = this.surfaces[this.zoneId];
      const head = (t: string) => { const h = document.createElement('div'); h.className = 'bb-card'; h.style.cursor = 'default'; h.style.flexBasis = '70px'; h.innerHTML = `<span class="name" style="font-family:var(--font-pixel);font-size:14px">${t}</span>`; el.appendChild(h); };
      head('Behang');
      for (const w of WALLPAPERS) card(surfacePreview(this.scene, 'wall', w.id), w.name, w.price, cur.wall === w.id, () => this.setSurface('wall', w.id));
      head('Vloer');
      for (const f of FLOORS) card(surfacePreview(this.scene, 'floor', f.id), f.name, f.price, cur.floor === f.id, () => this.setSurface('floor', f.id));
    }
  }

  private renderSel() {
    if (!this.active) return;
    const el = $('bb-sel');
    el.innerHTML = '';
    if (this.placing) {
      el.innerHTML = `<b>${this.placing.def.name}</b> <span class="hint">Klik om neer te zetten · <kbd>Shift</kbd>+klik om meer te plaatsen · <kbd>R</kbd> draaien · rechtsklik of <kbd>Esc</kbd> annuleren</span>`;
      return;
    }
    const l = this.selected;
    if (!l) {
      el.innerHTML = this.mode === 'buy'
        ? '<span class="hint">Kies iets uit de catalogus, of klik op een meubel in de kamer om het te verplaatsen, te draaien, te verven of te verkopen.</span>'
        : '<span class="hint">Kies een kamer en geef hem nieuw behang of een nieuwe vloer.</span>';
      return;
    }
    const def = FURNITURE_BY_KEY[l.item.key];
    const name = document.createElement('b'); name.textContent = def.name;
    el.appendChild(name);
    const btn = (label: string, fn: () => void) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn alt small'; b.innerHTML = label; b.onclick = fn; el.appendChild(b); };
    btn('Draaien <kbd>R</kbd>', () => this.turn());
    btn(`Verkopen +${def.price} <kbd>Del</kbd>`, () => this.sellSelected());
    const hint = document.createElement('span'); hint.className = 'hint'; hint.textContent = 'Sleep om te verplaatsen.';
    el.appendChild(hint);
    if (!def.floor) {
      const lab = document.createElement('span'); lab.className = 'hint'; lab.textContent = 'Kleur:';
      el.appendChild(lab);
      for (const c of SWATCHES) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `swatch${(l.item.tint ?? 0xffffff) === c ? ' on' : ''}`;
        b.style.background = c === 0xffffff ? 'linear-gradient(135deg,#fff 50%,#ddd 50%)' : `#${c.toString(16).padStart(6, '0')}`;
        b.title = c === 0xffffff ? 'Origineel' : 'Kleur';
        b.onclick = () => this.colour(c);
        el.appendChild(b);
      }
    }
  }
}

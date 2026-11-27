import Phaser from 'phaser';
import { VIEW_WIDTH as W, VIEW_HEIGHT as H } from '../config';
import { sound } from '../audio/sound';
import { season, daysTogether } from '../world/season';
import { Atmosphere } from '../world/atmosphere';
import { currentHour } from '../world/ambient';
import { progress } from '../content/progress';
import { isBirthday, nightsToBirthday } from '../content/birthday';

const FONT = '"Pixelify Sans", "Courier New", monospace';
const GROUND = 300;

type Item = { label: string; event: string };
type Sky = { top: number; bottom: number; far: number; mid: number; night: boolean; sun: boolean; glow: number };

/** Colours of the sky and hills for the hour of the day. */
function skyNow(h: number): Sky {
  if (h < 6 || h >= 21) return { top: 0x0b1030, bottom: 0x2a3a6a, far: 0x1c2448, mid: 0x18283a, night: true, sun: false, glow: 0x8090ff };
  if (h < 8) return { top: 0x3a4a8a, bottom: 0xf4b890, far: 0x6a6a9a, mid: 0x3a5a4a, night: false, sun: true, glow: 0xffc080 };
  if (h >= 18) return { top: 0x2a2a6a, bottom: 0xf08860, far: 0x5a4a7a, mid: 0x34463a, night: false, sun: true, glow: 0xff9060 };
  return { top: 0x5ab0e8, bottom: 0xcdeeff, far: 0x8ab0c8, mid: 0x5a8a4a, night: false, sun: true, glow: 0xffffff };
}

/** Deterministic random so the hills look the same every time. */
function rng(seed: number) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}

/**
 * The welcome screen: a little living landscape that scrolls by while your character walks along with Simba,
 * a bouncing logo, and a menu. It follows the real time of day, season and weather.
 */
export class TitleScene extends Phaser.Scene {
  private layers: Array<{ ts: Phaser.GameObjects.TileSprite; speed: number }> = [];
  private menu: Phaser.GameObjects.Text[] = [];
  private items: Item[] = [];
  private sel = 0;
  private heart!: Phaser.GameObjects.Text;
  private awake = false;
  private leaving = false;
  private player?: Phaser.GameObjects.Sprite;
  private letters: Phaser.GameObjects.Text[] = [];
  private press!: Phaser.GameObjects.Text;
  private info!: Phaser.GameObjects.Text;
  private infoBase: string | null = null;

  constructor() {
    super('title');
  }

  create() {
    this.infoBase = null;
    this.layers = []; this.menu = []; this.letters = []; this.awake = false; this.leaving = false; this.sel = 0;
    const hour = Math.floor(currentHour());
    const sky = skyNow(hour);
    const winter = season() === 'winter';
    this.cameras.main.fadeIn(900, 10, 8, 20);

    // sky
    const g = this.add.graphics();
    g.fillGradientStyle(sky.top, sky.top, sky.bottom, sky.bottom, 1);
    g.fillRect(0, 0, W, H);
    if (sky.night) {
      const r = rng(7);
      for (let i = 0; i < 110; i++) {
        const s = this.add.image(r() * W, r() * 200, 'dot').setAlpha(0.3 + r() * 0.7).setScale(r() > 0.9 ? 1.6 : 1);
        this.tweens.add({ targets: s, alpha: 0.15, duration: 800 + r() * 2400, yoyo: true, repeat: -1, delay: r() * 2000 });
      }
      // the moon, and (after the finale) their star
      const moon = this.add.graphics();
      moon.fillStyle(0xfff4d8); moon.fillCircle(520, 60, 16);
      moon.fillStyle(sky.top); moon.fillCircle(528, 54, 14);
      this.add.image(520, 60, 'glow').setScale(1.3).setTint(0xc8d8ff).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.35);
      const shoot = () => {
        if (!this.sys.isActive()) return;
        const st = this.add.image(Phaser.Math.Between(80, 560), Phaser.Math.Between(20, 90), 'dot').setScale(2, 1).setRotation(0.4);
        this.tweens.add({ targets: st, x: st.x + 120, y: st.y + 50, alpha: 0, duration: 700, onComplete: () => st.destroy() });
        this.time.delayedCall(Phaser.Math.Between(4000, 9000), shoot);
      };
      this.time.delayedCall(3000, shoot);
    } else {
      const sunY = hour < 8 || hour >= 18 ? 190 : 70;
      this.add.image(500, sunY, 'glow').setScale(2.6).setTint(sky.glow).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.5);
      const sun = this.add.graphics(); sun.fillStyle(hour < 8 || hour >= 18 ? 0xffd080 : 0xfff6c8); sun.fillCircle(500, sunY, 18);
    }

    // clouds
    for (let i = 0; i < 5; i++) {
      const c = this.cloud(i).setAlpha(sky.night ? 0.25 : 0.85);
      c.setPosition(Phaser.Math.Between(0, W), 40 + i * 26);
      this.tweens.add({ targets: c, x: c.x - W - 200, duration: 60000 + i * 9000, repeat: -1, onRepeat: () => c.setX(W + 100) });
    }

    // three layers of landscape that scroll past
    this.layers.push({ ts: this.add.tileSprite(0, GROUND - 150, W, 150, this.farHills(sky)).setOrigin(0), speed: 0.08 });
    this.layers.push({ ts: this.add.tileSprite(0, GROUND - 100, W, 110, this.midHills(sky, winter)).setOrigin(0), speed: 0.22 });
    this.layers.push({ ts: this.add.tileSprite(0, GROUND - 8, W, H - GROUND + 8, this.ground(sky, winter)).setOrigin(0), speed: 0.9 });

    // the walkers: you and Simba (and now and then a goat or Buurman Mol)
    const look = this.registry.get('lookKey') as string | undefined;
    if (look) {
      this.add.image(210, 334, 'shadow').setOrigin(0.5, 0.6);
      this.player = this.add.sprite(210, 334, `${look}-walk`, 0).setOrigin(0.5, 61 / 64).play(`${look}-walk-right`);
    }
    this.add.image(160, 336, 'shadow').setOrigin(0.5, 0.6).setScale(0.7);
    const simba = this.add.sprite(160, 336, 'cat', 0).setOrigin(0.5, 30 / 32).play('cat-walk-right');
    this.tweens.add({ targets: simba, x: 172, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.time.addEvent({ delay: 9000, loop: true, callback: () => this.visitor() });
    this.time.delayedCall(2500, () => this.visitor());

    // season and weather
    new Atmosphere(this);
    if (sky.night && !winter) this.fireflies();

    // the logo
    const word = 'PoopyWorld';
    const size = 52;
    [...word].forEach((ch, i) => {
      const t = this.add.text(0, -60, ch, { fontFamily: FONT, fontSize: `${size}px`, color: i < 5 ? '#f8e8c8' : '#9ee06a', stroke: '#3a2418', strokeThickness: 8 })
        .setOrigin(0, 0.5).setResolution(2).setShadow(0, 4, '#1a1018', 0, true, true);
      this.letters.push(t);
      this.tweens.add({ targets: t, y: 74, duration: 700, delay: 200 + i * 70, ease: 'Bounce.easeOut' });
    });
    // lay the letters out side by side (again once the pixel font has loaded)
    const layout = () => {
      if (!this.sys.isActive()) return;
      this.letters.forEach((t) => t.updateText());
      const total = this.letters.reduce((a, t) => a + t.width - 8, 8);
      let x = W / 2 - total / 2;
      for (const t of this.letters) { t.x = x; x += t.width - 8; }
    };
    layout();
    document.fonts?.load(`${size}px "Pixelify Sans"`).then(layout).catch(() => {});
    const days = daysTogether();
    const nights = nightsToBirthday();
    const pname = ((this.registry.get('titleInfo') ?? {}) as { name?: string }).name ?? '';
    const special = isBirthday() ? `Gefeliciteerd${pname ? `, ${pname}` : ''}! ♥` : nights !== null && nights <= 14 ? `nog ${nights} ${nights === 1 ? 'nachtje' : 'nachtjes'} slapen tot je verjaardag` : '';
    this.info = this.add.text(W / 2, 108, [special, days ? `dag ${days} samen ♥` : ''].filter(Boolean).join('\n'), { fontFamily: FONT, fontSize: '11px', color: '#ffc8d8', stroke: '#2a1a14', strokeThickness: 3 })
      .setOrigin(0.5, 0).setResolution(2).setAlpha(0).setAlign('center');
    this.tweens.add({ targets: this.info, alpha: 1, delay: 1700, duration: 900 });

    this.press = this.add.text(W / 2, 214, 'druk op Enter', { fontFamily: FONT, fontSize: '16px', color: '#ffffff', stroke: '#2a1a14', strokeThickness: 5 })
      .setOrigin(0.5).setResolution(2).setAlpha(0);
    this.tweens.add({ targets: this.press, alpha: { from: 0, to: 1 }, duration: 700, delay: 1600, onComplete: () => this.tweens.add({ targets: this.press, alpha: 0.35, duration: 800, yoyo: true, repeat: -1 }) });

    this.add.text(W - 6, H - 4, 'pixelart: LPC Revised (Eliza Wyatt e.a.), OGA-BY 3.0', { fontFamily: FONT, fontSize: '8px', color: '#ffffff' })
      .setOrigin(1, 1).setAlpha(0.5).setResolution(2);

    const kb = this.input.keyboard!;
    const go = () => (this.awake ? this.choose() : this.wake());
    kb.on('keydown-ENTER', go); kb.on('keydown-SPACE', go); kb.on('keydown-E', go);
    kb.on('keydown-UP', () => this.move(-1)); kb.on('keydown-W', () => this.move(-1));
    kb.on('keydown-DOWN', () => this.move(1)); kb.on('keydown-S', () => this.move(1));
    kb.on('keydown-N', () => { sound.unlock(); sound.toggle(); this.buildMenu(); });
    this.input.on('pointerdown', () => { if (!this.awake) this.wake(); });

    const onRefresh = () => { if (!this.sys.isActive()) return; if (this.awake) this.buildMenu(); this.refreshLook(); };
    this.events.on('title-refresh', onRefresh);
    this.events.once('shutdown', () => this.events.off('title-refresh', onRefresh));
    const onLook = () => this.refreshLook();
    this.registry.events.on('changedata-lookKey', onLook);
    this.events.once('shutdown', () => this.registry.events.off('changedata-lookKey', onLook));
    sound.music(isBirthday() ? 'birthday' : 'title');
    if (isBirthday()) this.time.addEvent({ delay: 700, loop: true, callback: () => {
      const b = this.add.image(Phaser.Math.Between(20, W - 20), H + 60, 'home-balloons').setScale(0.7).setDepth(8);
      this.tweens.add({ targets: b, y: -80, x: b.x + Phaser.Math.Between(-60, 60), angle: Phaser.Math.Between(-15, 15), duration: Phaser.Math.Between(7000, 11000), onComplete: () => b.destroy() });
    } });
  }

  private refreshLook() {
    const look = this.registry.get('lookKey') as string | undefined;
    if (look && this.player) this.player.play(`${look}-walk-right`);
  }

  /** The first key press: start the music and show the menu. */
  private wake() {
    if (this.awake || this.blocked()) return;
    this.awake = true;
    sound.unlock();
    sound.music(isBirthday() ? 'birthday' : 'title');
    sound.sfx('confirm');
    this.tweens.killTweensOf(this.press);
    this.tweens.add({ targets: this.press, alpha: 0, duration: 200 });
    this.letters.forEach((t, i) => this.tweens.add({ targets: t, y: 60, duration: 160, yoyo: true, delay: i * 30, ease: 'Sine.easeOut' }));
    this.buildMenu();
  }

  private blocked() {
    return this.leaving || !document.getElementById('creator')!.hidden || !!this.registry.get('overlay');
  }

  private buildMenu() {
    this.menu.forEach((m) => m.destroy());
    this.heart?.destroy();
    const info = (this.registry.get('titleInfo') ?? {}) as { hasProfile?: boolean; canContinue?: boolean; name?: string };
    this.items = info.hasProfile
      ? [
        { label: info.canContinue ? 'Verder spelen' : 'Spelen', event: 'title-play' },
        { label: 'Ons Boek', event: 'title-book' },
        { label: 'Poppetje aanpassen', event: 'title-restyle' },
        { label: 'Intro bekijken', event: 'title-intro' },
        { label: `Geluid: ${sound.muted ? 'uit' : 'aan'}`, event: 'title-sound' },
      ]
      : [{ label: 'Begin', event: 'title-play' }, { label: `Geluid: ${sound.muted ? 'uit' : 'aan'}`, event: 'title-sound' }];
    this.sel = Math.min(this.sel, this.items.length - 1);
    if (info.hasProfile) {
      const p0 = progress();
      if (this.infoBase === null) this.infoBase = this.info.text;
      this.info.setText([this.infoBase, `${info.name ?? ''} · ${p0.percent}% van de wereld ontdekt`].filter(Boolean).join('\n'));
    }
    const y0 = Math.max(150, this.info.y + this.info.height + 16);
    this.items.forEach((it, i) => {
      const t = this.add.text(W / 2, y0 + i * 22, it.label, { fontFamily: FONT, fontSize: '16px', color: '#fff4dc', stroke: '#2a1a14', strokeThickness: 5 })
        .setOrigin(0.5).setResolution(2).setAlpha(0).setInteractive({ useHandCursor: true });
      t.on('pointerover', () => { if (this.sel !== i) { this.sel = i; this.highlight(); sound.sfx('blip'); } });
      t.on('pointerdown', () => { this.sel = i; this.choose(); });
      this.tweens.add({ targets: t, alpha: 1, x: { from: W / 2 - 20, to: W / 2 }, duration: 300, delay: i * 70 });
      this.menu.push(t);
    });
    this.heart = this.add.text(0, 0, '♥', { fontFamily: FONT, fontSize: '16px', color: '#ff6a8a', stroke: '#2a1a14', strokeThickness: 4 }).setOrigin(0.5).setResolution(2);
    this.tweens.add({ targets: this.heart, scale: 1.25, duration: 400, yoyo: true, repeat: -1 });
    if (info.hasProfile) {
      const p = progress();
      if (this.infoBase === null) this.infoBase = this.info.text;
      this.info.setText([this.infoBase, `${info.name ?? ''} · ${p.percent}% van de wereld ontdekt`].filter(Boolean).join('\n'));
    }
    this.highlight();
  }

  private highlight() {
    this.menu.forEach((t, i) => t.setColor(i === this.sel ? '#ffe27a' : '#fff4dc').setScale(i === this.sel ? 1.08 : 1));
    const m = this.menu[this.sel];
    if (m) this.heart.setPosition(m.x - m.width / 2 - 16, m.y);
  }

  private move(d: number) {
    if (!this.awake || this.blocked()) return;
    this.sel = (this.sel + d + this.items.length) % this.items.length;
    sound.sfx('blip');
    this.highlight();
  }

  private choose() {
    if (this.blocked()) return;
    const it = this.items[this.sel];
    if (!it) return;
    sound.sfx('confirm');
    if (it.event === 'title-sound') { sound.toggle(); this.buildMenu(); return; }
    if (it.event === 'title-intro') { this.leaving = true; this.cameras.main.fadeOut(500, 0, 0, 0); this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('intro')); return; }
    const m = this.menu[this.sel];
    this.tweens.add({ targets: m, scale: 1.3, duration: 120, yoyo: true });
    this.game.events.emit(it.event);
  }

  /** Called by the game when it is time to walk into the world. */
  leave(then: () => void) {
    if (this.leaving) return;
    this.leaving = true;
    sound.sfx('whoosh');
    this.menu.forEach((m) => this.tweens.add({ targets: m, alpha: 0, duration: 200 }));
    this.heart?.setVisible(false);
    // the character walks off to the right, then a circle closes
    if (this.player) this.tweens.add({ targets: this.player, x: 340, duration: 700, ease: 'Sine.easeIn' });
    this.cameras.main.fadeOut(800, 10, 8, 20);
    this.cameras.main.once('camerafadeoutcomplete', then);
  }

  update(_t: number, delta: number) {
    const k = delta / 16.67;
    for (const l of this.layers) l.ts.tilePositionX += l.speed * k;
    this.letters.forEach((t, i) => { if (!this.tweens.isTweening(t)) t.y = 74 + Math.sin(this.time.now / 380 + i * 0.6) * 3; });
  }

  // ---------- drawing ----------

  private cloud(i: number) {
    const key = `title-cloud-${i % 3}`;
    if (!this.textures.exists(key)) {
      const r = rng(30 + i);
      const g = this.make.graphics({}, false);
      g.fillStyle(0xffffff);
      const n = 4 + Math.floor(r() * 3);
      for (let k = 0; k < n; k++) g.fillCircle(20 + k * 14, 22 - Math.sin(k / (n - 1) * Math.PI) * 8, 10 + r() * 6);
      g.fillRect(14, 22, n * 14, 10);
      g.generateTexture(key, 40 + n * 14, 36);
      g.destroy();
    }
    return this.add.image(0, 0, key);
  }

  private farHills(sky: Sky) {
    const key = `title-far-${sky.far}`;
    if (this.textures.exists(key)) return key;
    const g = this.make.graphics({}, false);
    const r = rng(3);
    g.fillStyle(sky.far);
    const pts: Phaser.Math.Vector2[] = [new Phaser.Math.Vector2(0, 150)];
    for (let x = 0; x <= W; x += 16) {
      const y = 60 + Math.sin(x / W * Math.PI * 4) * 22 + Math.sin(x / W * Math.PI * 10) * 8 + r() * 4;
      pts.push(new Phaser.Math.Vector2(x, y));
    }
    pts.push(new Phaser.Math.Vector2(W, 150));
    // make the ends meet so it tiles
    pts[1].y = pts[pts.length - 2].y;
    g.fillPoints(pts, true);
    g.generateTexture(key, W, 150);
    g.destroy();
    return key;
  }

  private midHills(sky: Sky, winter: boolean) {
    const key = `title-mid-${sky.mid}-${winter}`;
    if (this.textures.exists(key)) return key;
    const g = this.make.graphics({}, false);
    const r = rng(11);
    const hill = winter ? 0xdfe8f0 : sky.mid;
    const dark = Phaser.Display.Color.ValueToColor(hill).darken(18).color;
    g.fillStyle(hill);
    const pts: Phaser.Math.Vector2[] = [new Phaser.Math.Vector2(0, 110)];
    for (let x = 0; x <= W; x += 8) pts.push(new Phaser.Math.Vector2(x, 56 + Math.sin(x / W * Math.PI * 2) * 16 + Math.sin(x / W * Math.PI * 6) * 6));
    pts.push(new Phaser.Math.Vector2(W, 110));
    g.fillPoints(pts, true);
    const yAt = (x: number) => 56 + Math.sin(x / W * Math.PI * 2) * 16 + Math.sin(x / W * Math.PI * 6) * 6;
    // tree clumps
    for (let k = 0; k < 26; k++) {
      const x = r() * W, y = yAt(x) + 6;
      g.fillStyle(winter ? 0x9ab0a8 : dark);
      g.fillCircle(x, y - 6, 6 + r() * 5);
      g.fillCircle(x + 6, y - 3, 5 + r() * 3);
    }
    // the manor on the hill (Hollowmere) with one window lit
    const mx = 470, my = yAt(470) + 4;
    g.fillStyle(0x2a2030); g.fillRect(mx - 22, my - 26, 44, 26); g.fillTriangle(mx - 26, my - 26, mx + 26, my - 26, mx, my - 44);
    g.fillRect(mx + 8, my - 52, 8, 22); g.fillTriangle(mx + 6, my - 52, mx + 18, my - 52, mx + 12, my - 62);
    g.fillStyle(0xffd070); g.fillRect(mx - 10, my - 18, 4, 5); if (sky.night) g.fillRect(mx + 6, my - 18, 4, 5);
    // a Dutch windmill
    const wx = 140, wy = yAt(140) + 6;
    g.fillStyle(0x4a3a3a); g.fillTriangle(wx - 9, wy, wx + 9, wy, wx, wy - 30);
    g.lineStyle(2, 0x3a2a2a); g.lineBetween(wx - 16, wy - 44, wx + 16, wy - 16); g.lineBetween(wx - 16, wy - 16, wx + 16, wy - 44);
    // little houses with lit windows
    for (const hx of [250, 300, 590]) {
      const hy = yAt(hx) + 8;
      g.fillStyle(0x6a3a2a); g.fillRect(hx - 8, hy - 10, 16, 10); g.fillStyle(0x8a2a20); g.fillTriangle(hx - 10, hy - 10, hx + 10, hy - 10, hx, hy - 18);
      g.fillStyle(sky.night ? 0xffd070 : 0xa8c8e0); g.fillRect(hx - 3, hy - 7, 4, 3);
    }
    g.generateTexture(key, W, 110);
    g.destroy();
    return key;
  }

  private ground(sky: Sky, winter: boolean) {
    const key = `title-ground-${sky.night}-${winter}`;
    if (this.textures.exists(key)) return key;
    const h = H - GROUND + 8;
    const g = this.make.graphics({}, false);
    const r = rng(21);
    const top = winter ? 0xf4f8ff : sky.night ? 0x2e5a2a : 0x6ab04a;
    const body = winter ? 0xdce6f0 : sky.night ? 0x244a22 : 0x58983c;
    g.fillStyle(body); g.fillRect(0, 6, W, h);
    g.fillStyle(top); g.fillRect(0, 0, W, 10);
    // the sandy path the walkers follow
    g.fillStyle(winter ? 0xc8d0dc : sky.night ? 0x6a5a40 : 0xd8c090); g.fillRect(0, 28, W, 14);
    g.fillStyle(winter ? 0xb0bccc : sky.night ? 0x5a4a34 : 0xc0a878); g.fillRect(0, 40, W, 2);
    for (let k = 0; k < 140; k++) {
      const x = Math.floor(r() * W), y = Math.floor(r() * (h - 4));
      if (y > 24 && y < 44) continue;
      g.fillStyle(winter ? 0xffffff : sky.night ? 0x3a6a32 : 0x7cc458); g.fillRect(x, y, 1, 3); g.fillRect(x + 2, y + 1, 1, 2);
    }
    if (!winter) for (let k = 0; k < 30; k++) {
      const x = Math.floor(r() * W), y = r() > 0.5 ? 10 + Math.floor(r() * 12) : 48 + Math.floor(r() * 10);
      g.fillStyle([0xffe060, 0xff90b0, 0xffffff, 0xa0c0ff][k % 4]); g.fillRect(x, y, 2, 2);
    }
    g.generateTexture(key, W, h);
    g.destroy();
    return key;
  }

  private fireflies() {
    for (let i = 0; i < 14; i++) {
      const f = this.add.image(Phaser.Math.Between(0, W), Phaser.Math.Between(220, 320), 'glow').setScale(0.08).setTint(0xe8ff80).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: f, x: f.x + Phaser.Math.Between(-40, 40), y: f.y + Phaser.Math.Between(-30, 30), alpha: { from: 0.2, to: 1 }, duration: Phaser.Math.Between(1500, 3500), yoyo: true, repeat: -1 });
    }
  }

  /** Every now and then someone crosses: a goat, Buurman Mol, or a bird. */
  private visitor() {
    if (!this.sys.isActive()) return;
    const pick = Phaser.Math.Between(0, 2);
    if (pick === 0) {
      const coat = Phaser.Utils.Array.GetRandom(['white', 'brown', 'black']);
      const goat = this.add.sprite(W + 40, 344, `goat-${coat}`, 0).setScale(0.42).setOrigin(0.5, 0.9).play(`goat-${coat}-walk-left`).setDepth(5);
      this.tweens.add({ targets: goat, x: -60, duration: 14000, onComplete: () => goat.destroy() });
    } else if (pick === 1) {
      const mol = this.add.sprite(W + 30, 330, 'mole', 0).setOrigin(0.5, 46 / 48).play('mole-walk-left');
      this.tweens.add({ targets: mol, x: -40, duration: 11000, onComplete: () => mol.destroy() });
    } else {
      const bird = this.add.sprite(-20, Phaser.Math.Between(40, 120), 'br-seagull', 0).play('br-seagull-fly').setScale(0.9);
      this.tweens.add({ targets: bird, x: W + 30, y: bird.y + Phaser.Math.Between(-30, 30), duration: 9000, onComplete: () => bird.destroy() });
    }
  }
}

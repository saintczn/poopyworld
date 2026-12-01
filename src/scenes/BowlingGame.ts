import Phaser from 'phaser';
import { VIEW_WIDTH as W, VIEW_HEIGHT as H } from '../config';
import { sound } from '../audio/sound';
import { earn } from '../content/coins';
import { confetti } from '../world/festive';

const FONT = '"Pixelify Sans", "Courier New", monospace';
const LANE = { x: 320, w: 84, top: 26, foul: 318 };
const GUTTER = 11;
const BR = 7, PR = 4.6;
const KEY = 'poopyworld.bowling.v1';

export type BowlingSave = { best: number; games: number; strikes: number; perfect?: boolean };
export function loadBowling(): BowlingSave { try { return { best: 0, games: 0, strikes: 0, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return { best: 0, games: 0, strikes: 0 }; } }
function saveBowling(s: BowlingSave) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* fine */ } }

type Pin = { x: number; y: number; x0: number; y0: number; vx: number; vy: number; down: boolean; gone: boolean; img: Phaser.GameObjects.Image };

const CHEERS = {
  strike: [['Gilly', 'STRIKEEE! Dat is mijn dochter!'], ['Ben', 'Hm. Strike.'], ['Yara', 'Oké, die was goed. Zeg ik niet vaak.'], ['Daan', 'Hoe DOE je dat?!'], ['Bowlingbaas', 'Alle tien! Iedereen klappen!']],
  spare: [['Gilly', 'Spare! Kalaboka, wat goed!'], ['Ben', 'Netjes.'], ['Saar', 'Precies volgens de natuurkunde.']],
  gutter: [['Yara', 'Goot. Gewoon de goot.'], ['Gilly', 'Die bal had er gewoon geen zin in, schatje.'], ['Daan', 'Ik doe dat ook altijd. Elke keer.'], ['Ben', 'Hm.']],
  few: [['Gilly', 'Bijna! Bijna bijna!'], ['Bowlingbaas', 'Volgende keer recht door het midden.']],
};

/**
 * Bowling, ten frames with real scoring. Three presses per throw: where you stand, the angle, and the power.
 * Pins knock each other over. Pays muntjes at the end.
 */
export class BowlingGame extends Phaser.Scene {
  private pins: Pin[] = [];
  private ball!: Phaser.GameObjects.Image;
  private bx = LANE.x; private by = 0; private vx = 0; private vy = 0;
  private phase: 'aim' | 'angle' | 'power' | 'roll' | 'wait' | 'done' = 'aim';
  private t = 0;
  private angle = 0; private power = 0;
  private arrow!: Phaser.GameObjects.Graphics;
  private bar!: Phaser.GameObjects.Graphics;
  private hint!: Phaser.GameObjects.Text;
  private sheet!: Phaser.GameObjects.Text;
  private big!: Phaser.GameObjects.Text;
  private frames: number[][] = [];
  private inGutter = false;
  private standingBefore = 10;
  private strikes = 0;
  private settle = 0;

  constructor() {
    super('bowling-game');
  }

  create() {
    this.pins = []; this.frames = [[]]; this.phase = 'aim'; this.strikes = 0;
    this.cameras.main.setBackgroundColor('#140a1e').fadeIn(300);
    makeBowlTextures(this);
    const hud = document.getElementById('hud');
    if (hud) { hud.style.visibility = 'hidden'; this.events.once('shutdown', () => { hud.style.visibility = ''; }); }
    this.drawAlley();
    this.ball = this.add.image(LANE.x, LANE.foul + 18, 'bowl-ball').setDepth(20);
    this.arrow = this.add.graphics().setDepth(21);
    this.bar = this.add.graphics().setDepth(30);
    this.hint = this.add.text(W / 2, H - 10, '', { fontFamily: FONT, fontSize: '11px', color: '#fff4dc', stroke: '#140a1e', strokeThickness: 4 }).setOrigin(0.5, 1).setResolution(2).setDepth(40);
    this.sheet = this.add.text(8, 8, '', { fontFamily: '"Courier New", monospace', fontSize: '10px', color: '#fff4dc', backgroundColor: '#2a1a3acc', padding: { x: 6, y: 4 }, lineSpacing: 2 }).setResolution(2).setDepth(40);
    this.big = this.add.text(W / 2, H / 2 - 20, '', { fontFamily: FONT, fontSize: '34px', color: '#ffe27a', stroke: '#140a1e', strokeThickness: 8 }).setOrigin(0.5).setResolution(2).setDepth(50).setAlpha(0);
    this.add.text(W - 8, 8, `Record: ${loadBowling().best}`, { fontFamily: FONT, fontSize: '11px', color: '#ffb0e0' }).setOrigin(1, 0).setResolution(2).setDepth(40);
    this.setPins(true);
    this.drawSheet();
    const kb = this.input.keyboard!;
    const go = () => this.press();
    kb.on('keydown-E', go); kb.on('keydown-SPACE', go); kb.on('keydown-ENTER', go);
    this.input.on('pointerdown', go);
    kb.on('keydown-ESC', () => this.leave());
    this.setHint();
    sound.music('puck');
  }

  // ---------- drawing ----------

  private drawAlley() {
    const g = this.add.graphics();
    // neon walls
    g.fillGradientStyle(0x2a1048, 0x2a1048, 0x140a1e, 0x140a1e, 1); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { g.fillStyle(0xffffff, 0.2 + Math.random() * 0.4); g.fillRect(Math.random() * W, Math.random() * H, 1, 1); }
    // other lanes, dimmed, left and right
    for (const dx of [-150, 150]) this.lane(g, LANE.x + dx, 0.35);
    this.lane(g, LANE.x, 1);
    // neon strips along the lane
    const neon = this.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    neon.lineStyle(2, 0xff4ad8, 0.8); neon.lineBetween(LANE.x - LANE.w / 2 - GUTTER - 3, LANE.top, LANE.x - LANE.w / 2 - GUTTER - 3, H);
    neon.lineStyle(2, 0x4ad8ff, 0.8); neon.lineBetween(LANE.x + LANE.w / 2 + GUTTER + 3, LANE.top, LANE.x + LANE.w / 2 + GUTTER + 3, H);
    this.tweens.add({ targets: neon, alpha: 0.4, duration: 700, yoyo: true, repeat: -1 });
    this.add.text(LANE.x, 8, 'BOWLING', { fontFamily: FONT, fontSize: '12px', color: '#ff8ae8', stroke: '#140a1e', strokeThickness: 3 }).setOrigin(0.5, 0).setResolution(2);
  }

  private lane(g: Phaser.GameObjects.Graphics, cx: number, a: number) {
    const L = cx - LANE.w / 2;
    g.fillStyle(0x3a3a44, a); g.fillRect(L - GUTTER, LANE.top, LANE.w + GUTTER * 2, H - LANE.top);
    g.fillStyle(0x22222a, a); g.fillRect(L - GUTTER + 1, LANE.top, GUTTER - 2, H - LANE.top); g.fillRect(L + LANE.w + 1, LANE.top, GUTTER - 2, H - LANE.top);
    g.fillStyle(0xd8a860, a); g.fillRect(L, LANE.top, LANE.w, H - LANE.top);
    for (let x = L + 4; x < L + LANE.w; x += 6) { g.fillStyle(0xc89850, a); g.fillRect(x, LANE.top, 1, H - LANE.top); }
    g.fillStyle(0xe8c088, a); g.fillRect(L, LANE.top, LANE.w, 4);
    // arrows and dots
    for (let i = -2; i <= 2; i++) { g.fillStyle(0x6a3a20, a); g.fillTriangle(cx + i * 14 - 3, 236, cx + i * 14 + 3, 236, cx + i * 14, 228); }
    for (let i = -3; i <= 3; i++) { g.fillStyle(0x6a3a20, a); g.fillRect(cx + i * 10, 290, 2, 2); }
    g.fillStyle(0xe84a4a, a); g.fillRect(L, LANE.foul, LANE.w, 2);
    g.fillStyle(0x1a1a22, a); g.fillRect(L - GUTTER, LANE.top - 8, LANE.w + GUTTER * 2, 8);
  }

  private setPins(full: boolean) {
    if (full) {
      for (const p of this.pins) p.img.destroy();
      this.pins = [];
      const rows = [[0], [-1, 1], [-2, 0, 2], [-3, -1, 1, 3]];
      rows.forEach((row, r) => row.forEach((c) => {
        const x = LANE.x + c * 9, y = 96 - r * 15;
        this.pins.push({ x, y, x0: x, y0: y, vx: 0, vy: 0, down: false, gone: false, img: this.add.image(x, y, 'bowl-pin').setDepth(10) });
      }));
    } else {
      // sweep away what fell; the rest goes back on its spot
      for (const p of this.pins) {
        if (p.down) { p.gone = true; p.img.setVisible(false); }
        else { p.x = p.x0; p.y = p.y0; p.vx = p.vy = 0; p.img.setPosition(p.x, p.y).setTexture('bowl-pin').setAngle(0); }
      }
    }
    this.standingBefore = this.pins.filter((p) => !p.gone).length;
  }

  // ---------- throwing ----------

  private setHint() {
    const h = { aim: 'Druk op E om je plek te kiezen', angle: 'Druk op E voor de richting', power: 'Druk op E voor de kracht', roll: '', wait: '', done: 'E: nog een potje · Esc: stoppen' }[this.phase];
    this.hint.setText(h);
  }

  private press() {
    if (this.phase === 'aim') { this.phase = 'angle'; this.t = 0; sound.sfx('blip'); }
    else if (this.phase === 'angle') { this.phase = 'power'; this.t = 0; sound.sfx('blip'); }
    else if (this.phase === 'power') { this.throwBall(); }
    else if (this.phase === 'done') { this.scene.restart(); return; }
    this.setHint();
  }

  private throwBall() {
    this.phase = 'roll';
    this.arrow.clear(); this.bar.clear();
    const speed = 190 + this.power * 250;
    this.vy = -speed;
    this.vx = Math.sin(this.angle) * speed;
    this.inGutter = false;
    sound.sfx('whoosh');
  }

  update(_t: number, dms: number) {
    const dt = Math.min(0.033, dms / 1000);
    this.t += dt;
    if (this.phase === 'aim') {
      this.bx = LANE.x + Math.sin(this.t * 2.2) * (LANE.w / 2 - BR - 2);
      this.ball.setPosition(this.bx, LANE.foul + 18);
    } else if (this.phase === 'angle') {
      this.angle = Math.sin(this.t * 2.6) * 0.17;
      const g = this.arrow; g.clear();
      g.lineStyle(2, 0xffe27a); const len = 50;
      g.lineBetween(this.bx, LANE.foul + 10, this.bx + Math.sin(this.angle) * len, LANE.foul + 10 - Math.cos(this.angle) * len);
      g.fillStyle(0xffe27a); g.fillCircle(this.bx + Math.sin(this.angle) * len, LANE.foul + 10 - Math.cos(this.angle) * len, 3);
    } else if (this.phase === 'power') {
      this.power = (Math.sin(this.t * 3.4 - Math.PI / 2) + 1) / 2;
      const g = this.bar; g.clear();
      g.fillStyle(0x140a1e); g.fillRect(LANE.x + 80, 200, 14, 104);
      g.fillStyle(this.power > 0.8 ? 0xff4ad8 : this.power > 0.45 ? 0xffe27a : 0x4ad8ff); g.fillRect(LANE.x + 82, 302 - 100 * this.power, 10, 100 * this.power);
      g.lineStyle(2, 0xfff4dc); g.strokeRect(LANE.x + 80, 200, 14, 104);
    } else if (this.phase === 'roll') {
      this.by = this.by || LANE.foul + 18;
      this.step(dt);
    }
  }

  private step(dt: number) {
    // the ball
    const L = LANE.x - LANE.w / 2, R = LANE.x + LANE.w / 2;
    this.bx += this.vx * dt; this.by += this.vy * dt;
    if (!this.inGutter && (this.bx < L + 1 || this.bx > R - 1)) {
      this.inGutter = true;
      this.bx = this.bx < LANE.x ? L - GUTTER / 2 : R + GUTTER / 2;
      this.vx = 0;
      sound.sfx('wood');
    }
    this.ball.setPosition(this.bx, this.by).setScale(Math.max(0.6, 1 - (LANE.foul - this.by) / 900));
    // ball hits pins
    if (!this.inGutter) for (const p of this.pins) {
      if (p.gone) continue;
      const dx = p.x - this.bx, dy = p.y - this.by, d = Math.hypot(dx, dy);
      if (d < BR + PR && d > 0) {
        const nx = dx / d, ny = dy / d;
        const sp = Math.hypot(this.vx, this.vy);
        p.vx += nx * sp * 0.85; p.vy += ny * sp * 0.85;
        this.vx -= nx * sp * 0.12; this.vy *= 0.93;
        p.x = this.bx + nx * (BR + PR + 0.5); p.y = this.by + ny * (BR + PR + 0.5);
        if (!p.down) { p.down = true; sound.sfx('wood'); }
      }
    }
    // pins hit pins
    for (let i = 0; i < this.pins.length; i++) {
      const a = this.pins[i]; if (a.gone) continue;
      for (let j = i + 1; j < this.pins.length; j++) {
        const b = this.pins[j]; if (b.gone) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d < PR * 2 && d > 0) {
          const nx = dx / d, ny = dy / d;
          const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
          if (rel > 0) {
            a.vx -= rel * nx * 0.9; a.vy -= rel * ny * 0.9; b.vx += rel * nx * 0.9; b.vy += rel * ny * 0.9;
            if (Math.hypot(a.vx, a.vy) > 20) a.down = true;
            if (Math.hypot(b.vx, b.vy) > 20) b.down = true;
          }
          const push = (PR * 2 - d) / 2;
          a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
        }
      }
    }
    let moving = Math.abs(this.vy) > 5 && this.by > LANE.top - 10;
    for (const p of this.pins) {
      if (p.gone) continue;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.94; p.vy *= 0.94;
      if (Math.abs(p.vx) + Math.abs(p.vy) > 4) moving = true;
      if (Math.hypot(p.x - p.x0, p.y - p.y0) > 3) p.down = true;
      if (p.x < L - GUTTER || p.x > R + GUTTER || p.y < LANE.top - 6) { p.down = true; p.vx = p.vy = 0; p.img.setVisible(false); }
      p.img.setPosition(p.x, p.y);
      if (p.down && p.img.texture.key !== 'bowl-pin-down') p.img.setTexture('bowl-pin-down').setAngle(Math.atan2(p.vy, p.vx) * 180 / Math.PI + 90);
    }
    if (this.by < LANE.top - 12) { this.ball.setVisible(false); this.vy = 0; }
    if (!moving) {
      this.settle += dt;
      if (this.settle > 0.7) { this.settle = 0; this.phase = 'wait'; this.time.delayedCall(300, () => this.scoreThrow()); }
    } else this.settle = 0;
  }

  // ---------- scoring ----------

  private scoreThrow() {
    const standing = this.pins.filter((p) => !p.gone && !p.down).length;
    const knocked = this.standingBefore - standing;
    const fi = this.frames.length - 1;
    const f = this.frames[fi];
    f.push(knocked);
    const first = f.length === 1;
    const strike = first && knocked === 10 || (fi === 9 && knocked === 10 && this.standingBefore === 10);
    const spare = !strike && !first && this.standingBefore < 10 && standing === 0;
    if (strike) { this.strikes++; this.shout('STRIKE!', '#ffe27a'); this.cheer('strike'); confetti(this, W / 2, 0, 60); sound.sfx('fanfare'); }
    else if (spare) { this.shout('SPARE!', '#9ef0ff'); this.cheer('spare'); sound.sfx('confirm'); }
    else if (this.inGutter && knocked === 0) { this.shout('GOOT!', '#ff8080'); this.cheer('gutter'); sound.sfx('error'); }
    else if (knocked > 0) { this.shout(`${knocked}`, '#fff4dc'); if (knocked <= 3) this.cheer('few'); }
    else this.shout('Mis!', '#ff8080');

    // next throw or next frame
    let next: 'same' | 'frame' | 'end';
    if (fi < 9) next = strike || f.length === 2 ? 'frame' : 'same';
    else {
      const extra = f[0] === 10 || (f.length >= 2 && f[0] + f[1] === 10);
      next = f.length === 3 || (f.length === 2 && !extra) ? 'end' : 'same';
    }
    this.drawSheet();
    this.time.delayedCall(1300, () => {
      this.ball.setVisible(true).setScale(1);
      this.by = 0;
      if (next === 'end') { this.finish(); return; }
      const fresh = next === 'frame' || (fi === 9 && (standing === 0));
      if (next === 'frame') this.frames.push([]);
      this.setPins(fresh);
      this.phase = 'aim'; this.t = 0;
      this.setHint();
    });
  }

  /** Standard ten-pin scoring: cumulative scores for each frame (null while not known yet). */
  private totals(): Array<number | null> {
    const rolls = this.frames.flat();
    const out: Array<number | null> = [];
    let i = 0, sum = 0;
    for (let f = 0; f < 10; f++) {
      const fr = this.frames[f];
      if (!fr || !fr.length) { out.push(null); continue; }
      if (f === 9) { if ((fr[0] === 10 || fr[0] + (fr[1] ?? 0) === 10) ? fr.length === 3 : fr.length === 2) { sum += fr.reduce((a, b) => a + b, 0); out.push(sum); } else out.push(null); continue; }
      if (fr[0] === 10) {
        if (rolls[i + 1] === undefined || rolls[i + 2] === undefined) { out.push(null); i += 1; continue; }
        sum += 10 + rolls[i + 1] + rolls[i + 2]; i += 1;
      } else if (fr.length === 2 && fr[0] + fr[1] === 10) {
        if (rolls[i + 2] === undefined) { out.push(null); i += 2; continue; }
        sum += 10 + rolls[i + 2]; i += 2;
      } else if (fr.length === 2) { sum += fr[0] + fr[1]; i += 2; }
      else { out.push(null); i += fr.length; continue; }
      out.push(sum);
    }
    return out;
  }

  private drawSheet() {
    const tot = this.totals();
    const mark = (fr: number[], f: number) => fr.map((r, k) => {
      if (r === 10 && (k === 0 || f === 9 && (fr[k - 1] === 10 || (k === 2 && fr[0] + fr[1] === 10)))) return 'X';
      if (k > 0 && (f < 9 || fr[k - 1] !== 10) && fr[k - 1] + r === 10 && !(f === 9 && k === 2 && fr[0] + fr[1] === 10)) return '/';
      return r === 0 ? '-' : String(r);
    }).join(' ');
    const lines: string[] = [];
    for (let f = 0; f < 10; f++) {
      const fr = this.frames[f] ?? [];
      const cur = f === this.frames.length - 1 && this.phase !== 'done' ? '>' : ' ';
      lines.push(`${cur}${String(f + 1).padStart(2)}  ${mark(fr, f).padEnd(6)} ${tot[f] === null ? '' : String(tot[f]).padStart(3)}`);
    }
    this.sheet.setText(lines.join('\n'));
  }

  private shout(text: string, colour: string) {
    this.big.setText(text).setColor(colour).setAlpha(1).setScale(0.5);
    this.tweens.add({ targets: this.big, scale: 1, duration: 300, ease: 'Back.easeOut' });
    this.tweens.add({ targets: this.big, alpha: 0, delay: 900, duration: 400 });
  }

  private cheer(kind: keyof typeof CHEERS) {
    if (Math.random() < 0.35 && kind !== 'strike') return;
    const [who, text] = Phaser.Utils.Array.GetRandom(CHEERS[kind]);
    const t = this.add.text(W - 12, H - 40, `${who}: "${text}"`, { fontFamily: FONT, fontSize: '11px', color: '#fff4dc', backgroundColor: '#2a1a3acc', padding: { x: 6, y: 4 }, wordWrap: { width: 190 } })
      .setOrigin(1, 1).setResolution(2).setDepth(45);
    this.tweens.add({ targets: t, alpha: 0, delay: 2200, duration: 400, onComplete: () => t.destroy() });
  }

  private finish() {
    this.phase = 'done';
    const score = this.totals()[9] ?? 0;
    const s = loadBowling();
    const record = score > s.best;
    s.best = Math.max(s.best, score); s.games += 1; s.strikes += this.strikes; if (score === 300) s.perfect = true;
    saveBowling(s);
    const money = Math.min(400, score + this.strikes * 15);
    earn(money, 'bowlen');
    this.drawSheet();
    const verdict = score === 300 ? 'EEN PERFECTE GAME!' : score >= 200 ? 'Bowlingkampioen!' : score >= 120 ? 'Lekker gegooid!' : score >= 60 ? 'Niet slecht!' : 'Oefening baart kunst!';
    if (record) confetti(this, W / 2, 0, 80);
    this.add.text(W / 2, H / 2 + 20, `${verdict}\n\nScore: ${score}   Strikes: ${this.strikes}\n${record ? 'Nieuw record!' : `Record: ${s.best}`}\n+${money} muntjes`, {
      fontFamily: FONT, fontSize: '14px', color: '#fff4dc', backgroundColor: '#2a1a3aee', align: 'center', padding: { x: 18, y: 12 },
    }).setOrigin(0.5).setResolution(2).setDepth(60);
    sound.sfx('fanfare');
    this.setHint();
  }

  private leave() {
    this.cameras.main.fadeOut(300);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('bowling', { arrive: { x: 220, y: 352, facing: 'down' } }));
  }
}

/** Pins and ball, drawn once. */
export function makeBowlTextures(scene: Phaser.Scene) {
  if (scene.textures.exists('bowl-pin')) return;
    const g = scene.make.graphics({}, false);
    g.fillStyle(0x2a1a14); g.fillCircle(6, 6, 6);
    g.fillStyle(0xffffff); g.fillCircle(6, 6, 5);
    g.fillStyle(0xe84a4a); g.fillCircle(6, 6, 3);
    g.fillStyle(0xffffff); g.fillCircle(6, 6, 1.6);
    g.generateTexture('bowl-pin', 12, 12); g.clear();
    g.fillStyle(0x140a1e); g.fillCircle(8, 8, 8);
    g.fillStyle(0x6a3ac8); g.fillCircle(8, 8, 7);
    g.fillStyle(0x9a6aff); g.fillCircle(6, 6, 3);
    g.fillStyle(0x140a1e); g.fillCircle(9, 7, 1); g.fillCircle(11, 9, 1); g.fillCircle(9, 11, 1);
    g.generateTexture('bowl-ball', 16, 16); g.clear();
    g.fillStyle(0x2a1a14); g.fillEllipse(6, 8, 10, 14);
    g.fillStyle(0xd8d0c0); g.fillEllipse(6, 8, 8, 12);
    g.fillStyle(0xe84a4a); g.fillRect(2, 5, 8, 2);
    g.generateTexture('bowl-pin-down', 12, 16);
    g.destroy();
  }

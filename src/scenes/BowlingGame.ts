import Phaser from 'phaser';
import { VIEW_WIDTH as W, VIEW_HEIGHT as H } from '../config';
import { sound } from '../audio/sound';
import { earn } from '../content/coins';
import { confetti } from '../world/festive';
import { coop } from '../net/coop';
import { toast } from '../net/coopUi';

const FONT = '"Pixelify Sans", "Courier New", monospace';
const LANE = { x: 320, w: 84, top: 26, foul: 318 };
const GUTTER = 11;
const BR = 7, PR = 4.6;
const KEY = 'poopyworld.bowling.v1';

export type BowlingSave = { best: number; games: number; strikes: number; perfect?: boolean };
export function loadBowling(): BowlingSave { try { return { best: 0, games: 0, strikes: 0, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return { best: 0, games: 0, strikes: 0 }; } }
function saveBowling(s: BowlingSave) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* fine */ } }

type Duel = { id: string; me: 0 | 1; names: [string, string] };
type Bowler = { name: string; frames: number[][]; strikes: number };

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
  private phase: 'aim' | 'angle' | 'power' | 'roll' | 'wait' | 'watch' | 'done' = 'aim';
  /** Two players taking turns on one lane (with the partner on the other device), or just you. */
  private duel: Duel | null = null;
  private players: Bowler[] = [];
  private turn = 0;
  private sentAt = 0;
  private leaving = false;
  private seen = { ph: '', a: 0, p: 0 };
  private get cur() { return this.players[this.turn]; }
  private get frames() { return this.cur.frames; }
  private mine() { return !this.duel || this.turn === this.duel.me; }
  private t = 0;
  private angle = 0; private power = 0;
  private arrow!: Phaser.GameObjects.Graphics;
  private bar!: Phaser.GameObjects.Graphics;
  private hint!: Phaser.GameObjects.Text;
  private sheet!: Phaser.GameObjects.Text;
  private big!: Phaser.GameObjects.Text;
  private inGutter = false;
  private standingBefore = 10;
  private settle = 0;

  constructor() {
    super('bowling-game');
  }

  create(data: { duel?: Duel } = {}) {
    this.duel = data?.duel && coop.connected ? data.duel : null;
    this.registry.set('duel', null);
    const myName = String(this.registry.get('playerName') || 'Jij');
    this.players = this.duel ? this.duel.names.map((name) => ({ name, frames: [[]], strikes: 0 })) : [{ name: myName, frames: [[]], strikes: 0 }];
    this.turn = 0; this.leaving = false;
    this.pins = []; this.phase = this.mine() ? 'aim' : 'watch';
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
    if (this.duel) {
      const offs = [
        coop.on('bw', (m) => this.remote(m)),
        coop.on('bw-score', (m) => { if (this.mine() || this.phase === 'done') return; this.applyPins(m.pins as number[][]); this.phase = 'wait'; this.scoreThrow({ knocked: Number(m.knocked), standing: Number(m.standing), gutter: !!m.gutter }); }),
        coop.on('bw-leave', () => { if (this.phase !== 'done') toast(`${this.duel?.names[1 - this.duel.me]} is gestopt met bowlen.`); this.leave(true); }),
        coop.on('lost', () => this.leave(true)),
      ];
      this.events.once('shutdown', () => offs.forEach((f) => f()));
    }
  }

  // ---------- playing together ----------

  /** The thrower's device streams what happens; the other one just shows it. */
  private stream() {
    if (!this.duel || !this.mine()) return;
    const now = this.time.now;
    if (now - this.sentAt < 50) return;
    this.sentAt = now;
    const r = (n: number) => Math.round(n * 10) / 10;
    coop.send({ t: 'bw', ph: this.phase, bx: r(this.bx), by: r(this.by), a: r(this.angle * 100) / 100, p: r(this.power * 100) / 100, bv: this.ball.visible,
      pins: this.phase === 'roll' ? this.pinState() : undefined });
  }

  private pinState() { return this.pins.map((p) => [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, p.down ? 1 : 0, p.gone ? 1 : 0, p.img.visible ? 1 : 0]); }

  private applyPins(list?: number[][]) {
    if (!Array.isArray(list)) return;
    list.forEach((v, i) => {
      const p = this.pins[i]; if (!p || !Array.isArray(v)) return;
      p.x = v[0]; p.y = v[1];
      if (v[2] && !p.down) { p.down = true; sound.sfx('wood'); }
      p.gone = !!v[3];
      p.img.setPosition(p.x, p.y).setVisible(!!v[4] && !p.gone);
      if (p.down && p.img.texture.key !== 'bowl-pin-down') p.img.setTexture('bowl-pin-down').setAngle(Phaser.Math.Between(-80, 80));
    });
  }

  private remote(m: Record<string, unknown>) {
    if (this.mine() || this.phase !== 'watch') return;
    const ph = String(m.ph);
    this.bx = Number(m.bx); this.angle = Number(m.a); this.power = Number(m.p);
    if (ph !== this.seen.ph && ph === 'roll') sound.sfx('whoosh');
    if (ph !== this.seen.ph && (ph === 'angle' || ph === 'power')) sound.sfx('blip');
    this.seen.ph = ph;
    this.arrow.clear(); this.bar.clear();
    if (ph === 'aim') this.ball.setPosition(this.bx, LANE.foul + 18);
    else if (ph === 'angle') { this.ball.setPosition(this.bx, LANE.foul + 18); this.drawArrow(); }
    else if (ph === 'power') { this.ball.setPosition(this.bx, LANE.foul + 18); this.drawArrow(); this.drawBar(); }
    else if (ph === 'roll') {
      this.by = Number(m.by);
      this.ball.setVisible(!!m.bv).setPosition(this.bx, this.by).setScale(Math.max(0.6, 1 - (LANE.foul - this.by) / 900));
      this.applyPins(m.pins as number[][]);
    }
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
    const who = this.duel ? `${this.cur.name}: ` : '';
    const h = {
      aim: `${who}druk op E om je plek te kiezen`, angle: `${who}druk op E voor de richting`, power: `${who}druk op E voor de kracht`, roll: '', wait: '',
      watch: `${this.cur.name} is aan de beurt…`, done: this.duel ? 'E of Esc: terug naar de kelder' : 'E: nog een potje · Esc: stoppen',
    }[this.phase];
    this.hint.setText(h);
  }

  private press() {
    if (this.phase === 'done' && this.duel) { this.leave(); return; }
    if (!this.mine()) return;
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
      this.angle = Math.sin(this.t * 2.6) * 0.12;
      this.drawArrow();
    } else if (this.phase === 'power') {
      this.power = (Math.sin(this.t * 3.4 - Math.PI / 2) + 1) / 2;
      this.drawBar();
    } else if (this.phase === 'roll') {
      this.by = this.by || LANE.foul + 18;
      this.step(dt);
    }
    if (['aim', 'angle', 'power', 'roll'].includes(this.phase)) this.stream();
  }

  private drawArrow() {
    const g = this.arrow; g.clear();
    g.lineStyle(2, 0xffe27a); const len = 50;
    g.lineBetween(this.bx, LANE.foul + 10, this.bx + Math.sin(this.angle) * len, LANE.foul + 10 - Math.cos(this.angle) * len);
    g.fillStyle(0xffe27a); g.fillCircle(this.bx + Math.sin(this.angle) * len, LANE.foul + 10 - Math.cos(this.angle) * len, 3);
  }

  private drawBar() {
    const g = this.bar; g.clear();
    g.fillStyle(0x140a1e); g.fillRect(LANE.x + 80, 200, 14, 104);
    g.fillStyle(this.power > 0.8 ? 0xff4ad8 : this.power > 0.45 ? 0xffe27a : 0x4ad8ff); g.fillRect(LANE.x + 82, 302 - 100 * this.power, 10, 100 * this.power);
    g.lineStyle(2, 0xfff4dc); g.strokeRect(LANE.x + 80, 200, 14, 104);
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
      if (this.settle > 0.7) { this.settle = 0; this.phase = 'wait'; this.stream(); this.time.delayedCall(300, () => this.scoreThrow()); }
    } else this.settle = 0;
  }

  // ---------- scoring ----------

  private scoreThrow(given?: { knocked: number; standing: number; gutter: boolean }) {
    const standing = given ? given.standing : this.pins.filter((p) => !p.gone && !p.down).length;
    const knocked = given ? given.knocked : this.standingBefore - standing;
    if (given) this.inGutter = given.gutter;
    else if (this.duel) coop.send({ t: 'bw-score', knocked, standing, gutter: this.inGutter, pins: this.pinState() });
    this.arrow.clear(); this.bar.clear();
    const fi = this.frames.length - 1;
    const f = this.frames[fi];
    f.push(knocked);
    const first = f.length === 1;
    const strike = first && knocked === 10 || (fi === 9 && knocked === 10 && this.standingBefore === 10);
    const spare = !strike && !first && this.standingBefore < 10 && standing === 0;
    if (strike) { this.cur.strikes++; this.shout('STRIKE!', '#ffe27a'); this.cheer('strike'); confetti(this, W / 2, 0, 60); sound.sfx('fanfare'); }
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
      if (this.phase === 'done') return;
      if (next === 'same') this.setPins(fi === 9 && standing === 0);
      else if (!this.duel) {
        if (next === 'end') { this.finish(); return; }
        this.frames.push([]);
        this.setPins(true);
      } else {
        // that player's frame is over: the other one's turn
        if (next === 'frame') this.frames.push([]);
        if (this.turn === 1 && next === 'end') { this.finish(); return; }
        this.turn = 1 - this.turn;
        this.setPins(true);
        this.ball.setPosition(LANE.x, LANE.foul + 18);
        if (this.mine()) { sound.sfx('confirm'); this.shout('Jouw beurt!', '#9ef0ff'); }
      }
      this.phase = this.mine() ? 'aim' : 'watch'; this.t = 0; this.seen.ph = '';
      this.drawSheet();
      this.setHint();
    });
  }

  /** Standard ten-pin scoring: cumulative scores for each frame (null while not known yet). */
  private totals(frames = this.frames): Array<number | null> {
    const rolls = frames.flat();
    const out: Array<number | null> = [];
    let i = 0, sum = 0;
    for (let f = 0; f < 10; f++) {
      const fr = frames[f];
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
    const mark = (fr: number[], f: number) => fr.map((r, k) => {
      if (r === 10 && (k === 0 || f === 9 && (fr[k - 1] === 10 || (k === 2 && fr[0] + fr[1] === 10)))) return 'X';
      if (k > 0 && (f < 9 || fr[k - 1] !== 10) && fr[k - 1] + r === 10 && !(f === 9 && k === 2 && fr[0] + fr[1] === 10)) return '/';
      return r === 0 ? '-' : String(r);
    }).join(' ');
    const lines: string[] = [];
    const tots = this.players.map((pl) => this.totals(pl.frames));
    const cell = (pl: Bowler, k: number, f: number) => {
      const fr = pl.frames[f] ?? [];
      const t = tots[k][f];
      const here = k === this.turn && f === pl.frames.length - 1 && this.phase !== 'done' ? '>' : ' ';
      return `${here}${mark(fr, f).padEnd(6)}${t === null ? '   ' : String(t).padStart(3)}`;
    };
    if (this.duel) lines.push(`   ${this.players.map((pl, k) => `${k === this.turn && this.phase !== 'done' ? '>' : ' '}${pl.name.slice(0, 9).padEnd(9)}`).join(' ')}`);
    for (let f = 0; f < 10; f++) lines.push(`${String(f + 1).padStart(2)} ${this.players.map((pl, k) => cell(pl, k, f)).join(' ')}`);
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
    this.arrow.clear(); this.bar.clear();
    const mineIdx = this.duel ? this.duel.me : 0;
    const me = this.players[mineIdx];
    const score = this.totals(me.frames)[9] ?? 0;
    const s = loadBowling();
    const record = score > s.best;
    s.best = Math.max(s.best, score); s.games += 1; s.strikes += me.strikes; if (score === 300) s.perfect = true;
    saveBowling(s);
    const money = Math.min(400, score + me.strikes * 15);
    earn(money, 'bowlen');
    this.drawSheet();
    let duelLine = '';
    if (this.duel) {
      const other = this.players[1 - mineIdx];
      const theirs = this.totals(other.frames)[9] ?? 0;
      duelLine = `${score > theirs ? 'JIJ WINT HET DUEL!' : score < theirs ? `${other.name} wint het duel!` : 'Gelijkspel!'}\n${me.name} ${score}  ·  ${other.name} ${theirs}\n\n`;
    }
    const verdict = score === 300 ? 'EEN PERFECTE GAME!' : score >= 200 ? 'Bowlingkampioen!' : score >= 120 ? 'Lekker gegooid!' : score >= 60 ? 'Niet slecht!' : 'Oefening baart kunst!';
    if (record) confetti(this, W / 2, 0, 80);
    this.add.text(W / 2, H / 2 + 20, `${duelLine}${verdict}\n\nScore: ${score}   Strikes: ${me.strikes}\n${record ? 'Nieuw record!' : `Record: ${s.best}`}\n+${money} muntjes`, {
      fontFamily: FONT, fontSize: '14px', color: '#fff4dc', backgroundColor: '#2a1a3aee', align: 'center', padding: { x: 18, y: 12 },
    }).setOrigin(0.5).setResolution(2).setDepth(60);
    sound.sfx('fanfare');
    this.setHint();
  }

  private leave(fromPartner = false) {
    if (this.leaving) return;
    this.leaving = true;
    if (this.duel && !fromPartner) coop.send({ t: 'bw-leave' });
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

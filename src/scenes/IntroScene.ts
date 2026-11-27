import Phaser from 'phaser';
import { VIEW_WIDTH as W, VIEW_HEIGHT as H } from '../config';
import { sound } from '../audio/sound';

const FONT = '"Pixelify Sans", "Courier New", monospace';
const KEY = 'poopyworld.intro.v1';

export function introSeen() { try { return localStorage.getItem(KEY) === '1'; } catch { return true; } }
function markSeen() { try { localStorage.setItem(KEY, '1'); } catch { /* fine */ } }

/**
 * The opening: a storybook. Stars; a girl from Paraty and a boy from the Netherlands, two hearts on
 * two islands far apart; a little plane draws a line between them; the hearts meet; and from that
 * spark a small world grows: the villa, trees, a pond, Kroki, Simba, a goat, a turtle, Buurman Mol.
 * Plays once, the first time; it can be watched again from the title screen. Enter/Esc skips.
 */
export class IntroScene extends Phaser.Scene {
  private caption!: Phaser.GameObjects.Text;
  private typing?: Phaser.Time.TimerEvent;
  private done = false;
  private started = false;

  constructor() {
    super('intro');
  }

  create() {
    this.done = false;
    this.started = false;
    this.cameras.main.setBackgroundColor('#06040c');
    // a gate, so the music may start (browsers only play sound after a click or key)
    const gate = this.add.text(W / 2, H / 2, 'PoopyWorld\n\nklik of druk op Enter', { fontFamily: FONT, fontSize: '16px', color: '#fff4dc', align: 'center' })
      .setOrigin(0.5).setResolution(2);
    this.tweens.add({ targets: gate, alpha: 0.4, duration: 900, yoyo: true, repeat: -1 });
    const begin = () => { if (this.started) return; this.started = true; gate.destroy(); sound.unlock(); sound.music('title'); this.play(); };
    const skip = () => { if (this.started) this.finish(); else begin(); };
    const kb = this.input.keyboard!;
    kb.on('keydown-ENTER', skip); kb.on('keydown-SPACE', skip); kb.on('keydown-ESC', () => (this.started ? this.finish() : begin()));
    this.input.on('pointerdown', () => { if (!this.started) begin(); });
    this.caption = this.add.text(W / 2, H - 46, '', { fontFamily: FONT, fontSize: '15px', color: '#fff4dc', align: 'center', stroke: '#06040c', strokeThickness: 5, wordWrap: { width: W - 80 } })
      .setOrigin(0.5).setResolution(2).setDepth(1000);
  }

  /** Types a caption at the bottom. */
  private say(text: string) {
    this.typing?.remove();
    let n = 0;
    this.caption.setText('').setAlpha(1);
    this.typing = this.time.addEvent({ delay: 34, repeat: text.length - 1, callback: () => {
      n++;
      this.caption.setText(text.slice(0, n));
      if (n % 4 === 0 && /\w/.test(text[n - 1])) sound.sfx('talk');
    } });
  }

  private at(ms: number, fn: () => void) { this.time.delayedCall(ms, () => { if (!this.done) fn(); }); }

  private play() {
    const skipText = this.add.text(W - 8, 8, 'Enter = overslaan', { fontFamily: FONT, fontSize: '9px', color: '#ffffff' }).setOrigin(1, 0).setAlpha(0.4).setResolution(2).setDepth(1000);
    void skipText;
    // 1. the stars
    const stars: Phaser.GameObjects.Image[] = [];
    for (let i = 0; i < 120; i++) {
      const s = this.add.image(Math.random() * W, Math.random() * H, 'dot').setAlpha(0).setScale(Math.random() > 0.9 ? 1.6 : 1);
      stars.push(s);
      this.tweens.add({ targets: s, alpha: 0.2 + Math.random() * 0.8, duration: 800, delay: Math.random() * 2000 });
      this.tweens.add({ targets: s, alpha: 0.15, duration: 900 + Math.random() * 2000, yoyo: true, repeat: -1, delay: 2500 + Math.random() * 2000 });
    }
    this.at(800, () => this.say('Er was eens...'));

    // 2. two islands, far apart
    const sea = this.add.graphics().setAlpha(0);
    sea.fillGradientStyle(0x0c2a5a, 0x0c2a5a, 0x061430, 0x061430, 1); sea.fillRect(0, 150, W, H - 150);
    sea.fillStyle(0x1a4a8a, 0.6); for (let i = 0; i < 40; i++) sea.fillRect(Math.random() * W, 160 + Math.random() * 190, 6 + Math.random() * 10, 1);
    const left = this.island(150, 220, 'paraty').setAlpha(0);
    const right = this.island(490, 220, 'nl').setAlpha(0);
    const lLabel = this.label(150, 268, 'Paraty, Brazilië').setAlpha(0);
    const rLabel = this.label(490, 268, 'Nederland').setAlpha(0);
    const h1 = this.heart(150, 160, 0xff6a8a).setAlpha(0).setScale(0);
    const h2 = this.heart(490, 160, 0xff9a5a).setAlpha(0).setScale(0);
    this.at(3200, () => {
      this.tweens.add({ targets: [sea, left, lLabel], alpha: 1, duration: 1200 });
      this.tweens.add({ targets: h1, alpha: 1, scale: 1, duration: 700, delay: 600, ease: 'Back.easeOut', onComplete: () => this.pulse(h1) });
      this.say('...een meisje uit Paraty, met rood haar en een groot hart voor elk dier.');
    });
    this.at(8200, () => {
      this.tweens.add({ targets: [right, rLabel], alpha: 1, duration: 1200 });
      this.tweens.add({ targets: h2, alpha: 1, scale: 1, duration: 700, delay: 600, ease: 'Back.easeOut', onComplete: () => this.pulse(h2) });
      this.say('...en een jongen uit Nederland, met een hoofd vol plannen en een maag vol bitterballen.');
    });

    // 3. a little plane draws a line between them, and the hearts meet
    this.at(13200, () => {
      this.say('Ze woonden ver van elkaar. Maar sommige mensen vinden elkaar toch.');
      const path = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(150, 190), new Phaser.Math.Vector2(320, 40), new Phaser.Math.Vector2(490, 190));
      const plane = this.add.image(150, 190, 'plane').setScale(0.35).setDepth(50);
      const trail = this.add.graphics().setDepth(49).setName('trail');
      const st = { t: 0 };
      sound.sfx('whoosh');
      this.tweens.add({ targets: st, t: 1, duration: 3200, ease: 'Sine.easeInOut', onUpdate: () => {
        const p = path.getPoint(st.t), q = path.getPoint(Math.min(1, st.t + 0.01));
        plane.setPosition(p.x, p.y).setRotation(Math.atan2(q.y - p.y, q.x - p.x));
        if (Math.floor(st.t * 60) % 2 === 0) { trail.fillStyle(0xfff4dc, 0.8); trail.fillRect(p.x, p.y, 2, 2); }
      }, onComplete: () => this.tweens.add({ targets: plane, alpha: 0, duration: 400 }) });
    });
    this.at(17400, () => {
      this.tweens.killTweensOf([h1, h2]);
      this.tweens.add({ targets: h1, x: 306, y: 120, duration: 1600, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: h2, x: 334, y: 120, duration: 1600, ease: 'Sine.easeInOut', onComplete: () => {
        sound.sfx('heart');
        this.cameras.main.flash(500, 255, 230, 240);
        const big = this.heart(320, 120, 0xff5a7a).setScale(0);
        this.tweens.add({ targets: big, scale: 1.8, duration: 600, ease: 'Back.easeOut', onComplete: () => this.pulse(big, 1.8) });
        h1.destroy(); h2.destroy();
        this.say('Ze vonden elkaar.');
        this.at(2600, () => {
          const trail = this.children.getByName('trail');
          this.tweens.add({ targets: [sea, left, right, lLabel, rLabel, ...(trail ? [trail] : [])], alpha: 0, duration: 1200 });
          this.tweens.add({ targets: big, y: 240, scale: 0.6, alpha: 0, duration: 1400, ease: 'Sine.easeIn', onComplete: () => { big.destroy(); this.grow(); } });
        });
      } });
    });
  }

  /** 4. From the spark, a little world grows. */
  private grow() {
    const C = { x: 320, y: 250 };
    this.cameras.main.flash(400, 255, 255, 255);
    sound.sfx('sparkle');
    this.say('En samen maakten ze een eigen wereldje.');
    const g = this.add.graphics().setScale(0);
    g.setPosition(C.x, C.y);
    g.fillStyle(0x3a2a1a); g.fillEllipse(0, 16, 380, 120);
    g.fillStyle(0x5a9a3c); g.fillEllipse(0, 0, 380, 120);
    g.fillStyle(0x6ab04a); g.fillEllipse(0, -6, 350, 100);
    g.fillStyle(0xd8c090); g.fillRect(-10, -10, 20, 60);
    g.fillStyle(0x4aa0d0); g.fillEllipse(110, 18, 70, 30);
    g.fillStyle(0x8ad0f0); g.fillEllipse(104, 14, 30, 8);
    this.tweens.add({ targets: g, scale: 1, duration: 900, ease: 'Back.easeOut' });
    const pop = (o: Phaser.GameObjects.Components.Transform & Phaser.GameObjects.GameObject, delay: number, sc = 1) => {
      (o as unknown as Phaser.GameObjects.Image).setScale(0);
      this.time.delayedCall(delay, () => { sound.sfx('pop'); this.tweens.add({ targets: o, scale: sc, duration: 420, ease: 'Back.easeOut' }); });
      return o;
    };
    pop(this.add.image(C.x - 6, C.y - 10, 'villa').setOrigin(0.5, 1), 700, 0.42);
    const trees: Array<[string, number, number]> = [['tree-a', -150, 6], ['tree-c', -110, -24], ['tree-b', 140, -26], ['tree-d', 160, 10]];
    trees.forEach(([k, dx, dy], i) => pop(this.add.image(C.x + dx, C.y + dy, 'trees', k).setOrigin(0.5, 1), 1100 + i * 180, 0.42));
    for (let i = 0; i < 14; i++) {
      const f = this.add.image(C.x + Phaser.Math.Between(-160, 160), C.y + Phaser.Math.Between(4, 40), 'dot').setTint(Phaser.Utils.Array.GetRandom([0xffe060, 0xff90b0, 0xffffff, 0xa0c0ff])).setScale(0);
      this.time.delayedCall(1800 + i * 60, () => this.tweens.add({ targets: f, scale: 2, duration: 200 }));
    }
    this.at(2600, () => {
      this.say('Met een tuin, een vijver, een kat die in de sneeuw springt, een vogeltje op zijn stokje en heel veel bitterballen.');
      // Kroki flies in and lands on the roof
      const k = this.add.sprite(-20, 120, 'kroki').play('kroki-flap').setDepth(60);
      this.tweens.add({ targets: k, x: C.x + 40, y: C.y - 104, duration: 2200, ease: 'Sine.easeOut', onComplete: () => k.play('kroki-idle') });
      // Simba trots in
      const s = this.add.sprite(W + 20, C.y + 34, 'cat', 0).setOrigin(0.5, 30 / 32).play('cat-walk-left').setDepth(70);
      this.tweens.add({ targets: s, x: C.x + 60, duration: 2400, delay: 600, onComplete: () => s.play('cat-idle-down') });
      // a goat, the turtle and Buurman Mol
      const goat = this.add.sprite(-40, C.y + 20, 'goat-white', 0).setScale(0.34).setOrigin(0.5, 0.9).play('goat-white-walk-right').setDepth(65);
      this.tweens.add({ targets: goat, x: C.x - 90, duration: 2800, delay: 900, onComplete: () => goat.play('goat-white-idle-right') });
      const t = this.add.sprite(C.x + 120, C.y + 36, 'bali-turtle', 0).setScale(0.6).setAlpha(0).setDepth(66);
      this.tweens.add({ targets: t, alpha: 1, delay: 1600, duration: 500 });
      const mol = this.add.sprite(C.x - 40, C.y + 44, 'mole', 0).setOrigin(0.5, 46 / 48).play('mole-idle-down').setScale(1, 0).setDepth(67);
      this.tweens.add({ targets: mol, scaleY: 1, delay: 2400, duration: 300, ease: 'Back.easeOut', onStart: () => sound.sfx('pop') });
    });
    this.at(8600, () => this.say('Dit is die wereld.'));
    this.at(11000, () => {
      this.say('Hij is voor jou.');
      this.cameras.main.zoomTo(1.6, 2600, 'Sine.easeIn');
      this.cameras.main.pan(C.x, C.y - 30, 2600, 'Sine.easeIn');
    });
    this.at(13800, () => this.finish());
  }

  private finish() {
    if (this.done) return;
    this.done = true;
    markSeen();
    this.cameras.main.fadeOut(900, 255, 250, 240);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('title'));
  }

  // ---------- little drawings ----------

  private island(x: number, y: number, kind: 'paraty' | 'nl') {
    const g = this.add.graphics();
    g.fillStyle(0xd8c090); g.fillEllipse(x, y + 6, 190, 54);
    g.fillStyle(kind === 'paraty' ? 0x4a9a44 : 0x6ab04a); g.fillEllipse(x, y, 170, 44);
    if (kind === 'paraty') {
      // colourful colonial houses and a palm tree
      const cols = [0xf2e6c0, 0x5aa0e6, 0xf8c840, 0xe8686a];
      cols.forEach((c, i) => {
        const hx = x - 50 + i * 24;
        g.fillStyle(0xffffff); g.fillRect(hx, y - 24, 20, 18);
        g.fillStyle(c); g.fillRect(hx + 7, y - 16, 6, 10); g.fillRect(hx + 2, y - 22, 4, 4); g.fillRect(hx + 14, y - 22, 4, 4);
        g.fillStyle(0xb0502a); g.fillTriangle(hx - 2, y - 24, hx + 22, y - 24, hx + 10, y - 32);
      });
      g.fillStyle(0x7a5030); g.fillRect(x + 54, y - 40, 4, 34);
      g.fillStyle(0x3a8a3a); g.fillEllipse(x + 46, y - 42, 22, 8); g.fillEllipse(x + 66, y - 42, 22, 8); g.fillEllipse(x + 56, y - 46, 8, 18);
      // a little schooner
      g.fillStyle(0x8a4a2a); g.fillRect(x - 96, y + 18, 22, 5); g.fillStyle(0xffffff); g.fillTriangle(x - 86, y + 18, x - 86, y + 2, x - 76, y + 18);
    } else {
      // a windmill and rows of tulips
      g.fillStyle(0x6a4a3a); g.fillTriangle(x - 30, y - 6, x - 14, y - 6, x - 22, y - 44);
      g.lineStyle(2, 0xf4ecd8); g.lineBetween(x - 38, y - 56, x - 6, y - 30); g.lineBetween(x - 38, y - 30, x - 6, y - 56);
      for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) {
        g.fillStyle([0xe84a5a, 0xf8c840, 0xdc78dc][r]); g.fillRect(x + 4 + i * 7, y - 16 + r * 8, 4, 4);
      }
      g.fillStyle(0xa05030); g.fillRect(x - 66, y - 20, 18, 14); g.fillTriangle(x - 68, y - 20, x - 46, y - 20, x - 57, y - 30);
    }
    return g;
  }

  private heart(x: number, y: number, colour: number) {
    const g = this.add.graphics();
    g.fillStyle(colour);
    g.fillCircle(-5, -3, 6); g.fillCircle(5, -3, 6); g.fillTriangle(-11, -1, 11, -1, 0, 12);
    g.fillStyle(0xffffff, 0.6); g.fillCircle(-6, -5, 2);
    const glow = this.add.image(0, 0, 'glow').setScale(0.5).setTint(colour).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.6);
    return this.add.container(x, y, [glow, g]).setDepth(80);
  }

  private pulse(o: Phaser.GameObjects.Container, base = 1) {
    this.tweens.add({ targets: o, scale: base * 1.15, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  private label(x: number, y: number, text: string) {
    return this.add.text(x, y, text, { fontFamily: FONT, fontSize: '11px', color: '#fff4dc', stroke: '#06040c', strokeThickness: 3 }).setOrigin(0.5).setResolution(2);
  }
}

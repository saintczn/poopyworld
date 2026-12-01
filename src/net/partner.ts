/**
 * The other player, drawn in the same place when you are both there: walks smoothly to where they are,
 * shows their name, their stickers and their chat bubbles.
 */
import Phaser from 'phaser';
import { coop } from './coop';
import type { Look } from '../characters/look';
import { sound } from '../audio/sound';

const FONT = '"Pixelify Sans", "Courier New", monospace';
let painted: { id: string; key: Promise<string> } | null = null;

export class PartnerView {
  private sprite?: Phaser.GameObjects.Sprite;
  private shadow?: Phaser.GameObjects.Image;
  private tag?: Phaser.GameObjects.Text;
  private bubble?: Phaser.GameObjects.Text;
  private sticker?: Phaser.GameObjects.Image;
  private key = '';
  private target = { x: 0, y: 0, f: 'down', m: false };
  private here = false;
  private off: Array<() => void> = [];
  /** Where to stand to talk to them (follows the sprite; far away when not here). */
  readonly spot = { x: -9999, y: -9999 };

  constructor(private scene: Phaser.Scene) {
    this.off.push(
      coop.on('pos', () => this.onPos()),
      coop.on('joined', () => this.ensure()),
      coop.on('look', () => { this.key = ''; this.destroySprite(); this.ensure(); }),
      coop.on('lost', () => { this.here = false; this.destroySprite(); }),
      coop.on('sticker', (m) => this.showSticker(Number(m.i))),
      coop.on('chat', (m) => this.say(String(m.text ?? ''))),
    );
    scene.events.on('update', this.update, this);
    scene.events.once('shutdown', () => { this.off.forEach((f) => f()); scene.events.off('update', this.update, this); });
    this.ensure();
  }

  get visible() { return this.here && !!this.sprite; }
  get x() { return this.sprite?.x ?? 0; }
  get y() { return this.sprite?.y ?? 0; }

  private ensure() {
    if (!coop.partner || this.key) { this.onPos(); return; }
    const install = this.scene.registry.get('installLook') as (l: Look) => Promise<string>;
    // paint their look once and reuse it in every place
    const id = JSON.stringify(coop.partner.look);
    if (painted?.id !== id) painted = { id, key: install(coop.partner.look) };
    painted.key.then((key) => {
      if (!this.scene.sys.isActive() && !this.scene.sys.isPaused()) return;
      this.key = key;
      this.onPos();
    }).catch(() => { /* never mind */ });
  }

  private onPos() {
    const w = coop.where;
    const here = !!w && w.s === this.scene.scene.key && coop.connected;
    if (!here) { if (this.here) this.poof(); this.here = false; this.hide(); return; }
    this.target = { x: w!.x, y: w!.y, f: w!.f, m: w!.m };
    if (!this.key) return;
    if (!this.sprite) {
      this.sprite = this.scene.add.sprite(w!.x, w!.y, `${this.key}-idle`, 6).setOrigin(0.5, 61 / 64);
      this.shadow = this.scene.add.image(w!.x, w!.y, 'shadow').setOrigin(0.5, 0.6);
      this.tag = this.scene.add.text(w!.x, w!.y, coop.partner?.name ?? '', { fontFamily: FONT, fontSize: '9px', color: '#ffe7f0', stroke: '#3a1028', strokeThickness: 3 })
        .setOrigin(0.5, 1).setResolution(2);
    }
    if (!this.here) {
      // just arrived: pop in with a little sparkle
      this.sprite.setPosition(w!.x, w!.y).setAlpha(0);
      this.scene.tweens.add({ targets: this.sprite, alpha: 1, duration: 300 });
      sound.sfx('pop');
    }
    this.here = true;
    this.sprite.setVisible(true); this.shadow?.setVisible(true); this.tag?.setVisible(true);
  }

  private poof() { /* they walked off somewhere else */ }

  private hide() {
    this.sprite?.setVisible(false); this.shadow?.setVisible(false); this.tag?.setVisible(false);
    this.bubble?.destroy(); this.bubble = undefined;
    this.spot.x = this.spot.y = -9999;
  }

  private destroySprite() {
    this.sprite?.destroy(); this.shadow?.destroy(); this.tag?.destroy(); this.bubble?.destroy(); this.sticker?.destroy();
    this.sprite = this.shadow = this.tag = this.bubble = this.sticker = undefined;
    this.spot.x = this.spot.y = -9999;
  }

  private update(_t: number, dms: number) {
    const s = this.sprite;
    if (!s || !this.here) return;
    const dx = this.target.x - s.x, dy = this.target.y - s.y;
    const d = Math.hypot(dx, dy);
    if (d > 160) s.setPosition(this.target.x, this.target.y);
    else if (d > 0.5) {
      const step = Math.max(d * Math.min(1, dms / 80), Math.min(d, 2.2 * dms / 16));
      s.x += (dx / d) * Math.min(step, d); s.y += (dy / d) * Math.min(step, d);
    }
    const walking = this.target.m || d > 2;
    const anim = `${this.key}-${walking ? 'walk' : 'idle'}-${this.target.f}`;
    if (s.anims.currentAnim?.key !== anim && this.scene.anims.exists(anim)) s.play(anim, true);
    s.setDepth(s.y);
    this.shadow?.setPosition(Math.round(s.x), Math.round(s.y)).setDepth(s.y - 1);
    this.tag?.setPosition(Math.round(s.x), Math.round(s.y) - 48).setDepth(100000);
    this.bubble?.setPosition(Math.round(s.x), Math.round(s.y) - 60);
    this.sticker?.setPosition(Math.round(s.x), Math.round(s.y) - 56);
    this.spot.x = s.x; this.spot.y = s.y - 4;
  }

  private showSticker(i: number) {
    if (!this.visible || !(i >= 0 && i < 6)) return;
    this.sticker?.destroy();
    const st = this.scene.add.image(this.x, this.y - 56, 'stickers', i).setOrigin(0.5, 1).setDepth(100001).setScale(0.2);
    this.sticker = st;
    sound.sfx(i === 1 ? 'heart' : 'pop');
    this.scene.tweens.add({ targets: st, scale: 1, duration: 160, ease: 'Back.easeOut' });
    this.scene.tweens.add({ targets: st, alpha: 0, delay: 1800, duration: 300, onComplete: () => { st.destroy(); if (this.sticker === st) this.sticker = undefined; } });
  }

  private say(text: string) {
    if (!this.visible || !text) return;
    this.bubble?.destroy();
    const b = speech(this.scene, this.x, this.y - 60, text);
    this.bubble = b;
    this.scene.time.delayedCall(5000, () => { if (this.bubble === b) { this.scene.tweens.add({ targets: b, alpha: 0, duration: 300, onComplete: () => b.destroy() }); this.bubble = undefined; } });
  }
}

/** A white speech bubble above someone's head. */
export function speech(scene: Phaser.Scene, x: number, y: number, text: string) {
  return scene.add.text(x, y, text, { fontFamily: FONT, fontSize: '10px', color: '#2a1a14', backgroundColor: '#fffaf0', padding: { x: 6, y: 4 }, wordWrap: { width: 150 }, align: 'center' })
    .setOrigin(0.5, 1).setResolution(2).setDepth(100002);
}

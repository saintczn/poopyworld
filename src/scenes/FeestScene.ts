import Phaser from 'phaser';
import { GardenScene } from './GardenScene';
import type { Arrival } from './WorldScene';
import { GUESTS, PARTY_SPOT as P, PARTY_WELCOME, TOAST, CREDITS } from '../content/party';
import { GILLY_LOOK } from '../content/gilly';
import { YARA_LOOK, BEN_LOOK } from '../content/family';
import { BRAM_LOOK, loadBali } from '../content/bali';
import { loadMystery } from '../content/mystery';
import { loadCatches } from '../content/fish';
import { loadParty, saveParty } from '../content/progress';
import { loadDates, daysTogether } from '../world/season';
import { confetti } from '../world/festive';
import { sound } from '../audio/sound';
import type { Look } from '../characters/look';

const FONT = '"Pixelify Sans", "Courier New", monospace';
const ODILE: Look = { body: 'f', skin: 'Porcelain', eyes: 'Blue', hair: 'bun', hairColor: 'Platinum', beard: 'none', shirt: 'longsleeve', shirtColor: 'White', legs: 'pants', legsColor: 'White', shoes: 'shoes', shoesColor: 'White' } as Look;
const GRAUW: Look = { body: 'm', skin: 'Porcelain', eyes: 'Gray', hair: 'none', hairColor: 'Gray', beard: 'mustache', shirt: 'longsleeve', shirtColor: 'Black', legs: 'pants', legsColor: 'Charcoal', shoes: 'boots', shoesColor: 'Black' } as Look;

type Guest = { id: keyof typeof GUESTS; name: string; look?: Look; sprite?: string; feet?: number; x: number; y: number; facing: 'up' | 'down' | 'left' | 'right'; ghost?: boolean };

/** Het Grote Feest: the villa garden at night, with everyone you met. The ending of PoopyWorld. */
export class FeestScene extends GardenScene {
  private dancers: Phaser.GameObjects.Sprite[] = [];
  private toasted = false;

  constructor() {
    super('feest');
  }

  protected build(): Arrival {
    super.build();
    this.dancers = [];
    this.toasted = false;
    // no leaving the party through the door or the gate
    this.interactables = this.interactables.filter((i) => !['door', 'gate', 'mailbox'].includes(i.id));
    this.partyLights();
    this.cake();
    const guests: Guest[] = [
      { id: 'gilly', name: 'Gilly', look: GILLY_LOOK, x: P.x - 92, y: P.y + 2, facing: 'right' },
      { id: 'yara', name: 'Yara', look: YARA_LOOK, x: P.x - 56, y: P.y - 36, facing: 'down' },
      { id: 'ben', name: 'Ben', look: BEN_LOOK, x: P.x + 58, y: P.y - 36, facing: 'down' },
      { id: 'bram', name: 'Bram', look: BRAM_LOOK, x: P.x + 96, y: P.y + 2, facing: 'left' },
      { id: 'odile', name: 'Odile Hollow', look: ODILE, x: P.x + 168, y: P.y + 28, facing: 'left', ghost: true },
      { id: 'grauw', name: 'Grauw', look: GRAUW, x: P.x - 166, y: P.y + 28, facing: 'right' },
      { id: 'mol', name: 'Buurman Mol', sprite: 'mole', feet: 46 / 48, x: P.x + 44, y: P.y + 50, facing: 'up' },
      { id: 'simba', name: 'Simba', sprite: 'cat', feet: 30 / 32, x: P.x - 44, y: P.y + 48, facing: 'right' },
    ];
    const install = this.registry.get('installLook') as (l: Look) => Promise<string>;
    for (const g of guests) {
      const ready = g.look ? install(g.look) : Promise.resolve(g.sprite!);
      ready.then((key) => {
        if (!this.sys.isActive()) return;
        const spr = g.look
          ? this.add.sprite(g.x, g.y, `${key}-idle`, 6).setOrigin(0.5, 61 / 64).play(`${key}-idle-${g.facing}`)
          : this.add.sprite(g.x, g.y, key, 0).setOrigin(0.5, g.feet!).play(`${key}-idle-${g.facing}`);
        spr.setDepth(g.y).setData('key', key).setData('look', !!g.look);
        if (g.ghost) { spr.setTint(0xa8c8ff).setAlpha(0.85).setBlendMode(Phaser.BlendModes.SCREEN); this.tweens.add({ targets: spr, y: g.y - 4, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); }
        else this.add.image(g.x, g.y, 'shadow').setOrigin(0.5, 0.6).setDepth(g.y - 1);
        this.solid(g.x - 8, g.y - 6, 16, 8);
        this.dancers.push(spr);
        this.interactables.push({ id: `guest-${g.id}`, at: { x: g.x, y: g.y - 4 }, who: g.name, lines: [], action: () => this.say(g.name, GUESTS[g.id]) });
      });
    }
    // music notes drifting up from the party
    this.time.addEvent({ delay: 900, loop: true, callback: () => {
      const n = this.add.text(P.x + Phaser.Math.Between(-90, 90), P.y - 30, Phaser.Utils.Array.GetRandom(['♪', '♫', '♥']), { fontFamily: FONT, fontSize: '12px', color: Phaser.Utils.Array.GetRandom(['#ffe27a', '#ff9ab8', '#9ee06a', '#8ac8ff']) })
        .setDepth(90020).setResolution(2);
      this.tweens.add({ targets: n, y: n.y - 50, x: n.x + Phaser.Math.Between(-16, 16), alpha: 0, duration: 2600, onComplete: () => n.destroy() });
    } });
    // everyone dances a little
    this.time.addEvent({ delay: 480, loop: true, callback: () => {
      for (const d of this.dancers) if (d.active && Math.random() < 0.5 && d.blendMode !== Phaser.BlendModes.SCREEN) this.tweens.add({ targets: d, y: d.y - 3, duration: 120, yoyo: true });
    } });
    this.time.delayedCall(700, () => this.say('Het Grote Feest', PARTY_WELCOME));
    return { x: P.x, y: P.y + 64, facing: 'up' };
  }

  /** The table with the cake. Walking up to it starts the toast. */
  private cake() {
    if (!this.textures.exists('party-cake')) {
      const g = this.make.graphics({}, false);
      g.fillStyle(0x6a4428); g.fillRect(2, 30, 52, 8); g.fillRect(6, 38, 4, 12); g.fillRect(46, 38, 4, 12);
      g.fillStyle(0xf4e8cc); g.fillRect(0, 28, 56, 4);
      g.fillStyle(0xf8c8d8); g.fillRect(12, 16, 32, 13);
      g.fillStyle(0xffffff); g.fillRect(12, 16, 32, 3); g.fillRect(17, 6, 22, 11);
      g.fillStyle(0xf8a8c0); g.fillRect(17, 6, 22, 3);
      g.fillStyle(0xe84a6a); for (let i = 0; i < 5; i++) g.fillRect(14 + i * 7, 22, 3, 3);
      g.fillStyle(0x8ac8ff); g.fillRect(21, 0, 2, 6); g.fillRect(27, 0, 2, 6); g.fillRect(33, 0, 2, 6);
      g.generateTexture('party-cake', 56, 50);
      g.destroy();
    }
    this.add.image(P.x, P.y + 4, 'party-cake').setOrigin(0.5, 1).setDepth(P.y + 4);
    for (const dx of [-6, 0, 6]) {
      const f = this.add.image(P.x + dx, P.y - 46, 'glow').setScale(0.08).setTint(0xffb050).setBlendMode(Phaser.BlendModes.ADD).setDepth(90011);
      this.tweens.add({ targets: f, scale: 0.11, duration: 200 + Math.random() * 200, yoyo: true, repeat: -1 });
    }
    this.add.image(P.x, P.y - 40, 'glow').setScale(0.7).setTint(0xffc070).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.5).setDepth(90011);
    this.solid(P.x - 26, P.y - 10, 52, 14);
    this.interactables.push({ id: 'cake', at: { x: P.x, y: P.y + 10 }, who: 'De taart', lines: [], action: () => this.toast() });
  }

  private toast() {
    if (this.toasted) { this.say('De taart', ['Er is nog een heel klein stukje over. Iedereen kijkt ernaar. Niemand durft.']); return; }
    this.toasted = true;
    const name = (this.registry.get('playerName') as string) || 'jij';
    const m = loadMystery(), b = loadBali();
    const kots = Number(localStorage.getItem('poopyworld.kots.v1') ?? '0');
    const fish = Object.values(loadCatches()).reduce((a, n) => a + n, 0);
    const t = TOAST(name, { turtles: b.turtles ?? 0, fish, caught: (m.caught ?? 0) + (m.tunnelCaught ?? 0), kots, days: daysTogether() });
    // everyone turns to you
    for (const d of this.dancers) {
      const key = d.getData('key') as string;
      const dx = this.player.x - d.x, dy = this.player.y - d.y;
      const dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      if (this.anims.exists(`${key}-idle-${dir}`)) d.play(`${key}-idle-${dir}`);
    }
    sound.stopMusic(1.5);
    this.say('Gilly', t.gilly, () => this.say('Yara', t.yara, () => this.say('Ben', t.ben, () => {
      sound.sfx('fanfare');
      confetti(this, 320, 40, 90);
      this.fireworks(14);
      this.time.delayedCall(1200, () => this.say('De wereld', t.world, () => this.kroki(() => this.say('PoopyWorld', t.end, () => this.credits(name)))));
    })));
  }

  /** Kroki flies one big happy loop over the party. */
  private kroki(then: () => void) {
    const bird = this.children.list.find((o) => (o as Phaser.GameObjects.Sprite).texture?.key === 'kroki') as Phaser.GameObjects.Sprite | undefined;
    if (bird) {
      const home = { x: bird.x, y: bird.y, depth: bird.depth };
      bird.play('kroki-flap').setDepth(100000);
      const path = new Phaser.Curves.Spline([home.x, home.y, home.x + 40, home.y - 80, P.x - 100, P.y - 160, P.x + 120, P.y - 140, P.x + 40, P.y - 60, home.x + 20, home.y - 30, home.x, home.y]);
      const state = { t: 0 };
      this.cameras.main.stopFollow();
      this.cameras.main.pan(P.x, P.y - 90, 900, 'Sine.easeInOut');
      sound.sfx('sparkle');
      this.tweens.add({
        targets: state, t: 1, duration: 5200, ease: 'Sine.easeInOut',
        onUpdate: () => {
          const p = path.getPoint(state.t);
          bird.setFlipX(p.x < bird.x).setPosition(p.x, p.y);
          if (Math.random() < 0.3) {
            const s = this.add.image(p.x, p.y, 'glow').setScale(0.08).setTint(0xb8f070).setBlendMode(Phaser.BlendModes.ADD).setDepth(100001);
            this.tweens.add({ targets: s, alpha: 0, y: s.y + 10, duration: 900, onComplete: () => s.destroy() });
          }
        },
        onComplete: () => { bird.setFlipX(false).setDepth(home.depth).play('kroki-idle'); this.cameras.main.startFollow(this.player, true, 0.14, 0.14); },
      });
      this.time.delayedCall(1200, () => this.say('Kroki', TOAST('', { turtles: 0, fish: 0, caught: 0, kots: 0, days: null }).kroki, then));
    } else this.say('Kroki', TOAST('', { turtles: 0, fish: 0, caught: 0, kots: 0, days: null }).kroki, then);
  }

  /** Rockets that burst into coloured sparks over the garden. */
  private fireworks(n: number) {
    const cam = this.cameras.main;
    for (let i = 0; i < n; i++) {
      this.time.delayedCall(i * 520 + Math.random() * 300, () => {
        if (!this.sys.isActive()) return;
        const x = Phaser.Math.Between(80, cam.width - 80), top = Phaser.Math.Between(40, 130);
        const colour = Phaser.Utils.Array.GetRandom([0xff6a8a, 0xffe27a, 0x9ee06a, 0x8ac8ff, 0xd8a0ff, 0xffffff]);
        const rocket = this.add.image(x, cam.height, 'dot').setScale(2).setScrollFactor(0).setDepth(250000);
        sound.sfx('whoosh');
        this.tweens.add({
          targets: rocket, y: top, duration: 700, ease: 'Quad.easeOut', onComplete: () => {
            rocket.destroy();
            sound.sfx('pop');
            const flash = this.add.image(x, top, 'glow').setScale(1.2).setTint(colour).setBlendMode(Phaser.BlendModes.ADD).setScrollFactor(0).setDepth(250000);
            this.tweens.add({ targets: flash, alpha: 0, scale: 1.8, duration: 600, onComplete: () => flash.destroy() });
            for (let k = 0; k < 28; k++) {
              const a = (k / 28) * Math.PI * 2, sp = Phaser.Math.Between(40, 70);
              const s = this.add.image(x, top, 'dot').setScale(2).setTint(colour).setScrollFactor(0).setDepth(250001);
              this.tweens.add({ targets: s, x: x + Math.cos(a) * sp, y: top + Math.sin(a) * sp + 24, alpha: 0, scale: 1, duration: 1300, ease: 'Quad.easeOut', onComplete: () => s.destroy() });
            }
          },
        });
      });
    }
  }

  private credits(name: string) {
    this.registry.set('started', false);
    const hud = document.getElementById('hud')!;
    hud.hidden = true;
    const p = loadParty(); p.done = true; saveParty(p);
    sound.music('title');
    const names = loadDates().birthdays.map((b) => b.name).filter((n) => n && n !== name);
    const lines = CREDITS(name, names[0] || 'je lief');
    const cam = this.cameras.main;
    const bg = this.add.rectangle(0, 0, cam.width, cam.height, 0x06040c, 0).setOrigin(0).setScrollFactor(0).setDepth(300000);
    this.tweens.add({ targets: bg, fillAlpha: 0.9, duration: 1500 });
    this.fireworks(6);
    const t = this.add.text(cam.width / 2, cam.height + 20, lines.join('\n'), { fontFamily: FONT, fontSize: '14px', color: '#fff4c0', align: 'center', lineSpacing: 6 })
      .setOrigin(0.5, 0).setScrollFactor(0).setDepth(300001).setResolution(2);
    const end = () => {
      hud.hidden = false;
      this.registry.set('started', true);
      this.travel('garden', { x: P.x, y: P.y + 60, facing: 'down' });
    };
    this.tweens.add({ targets: t, y: -t.height - 20, duration: 42000, delay: 1500, onComplete: end });
    this.time.delayedCall(3000, () => this.input.keyboard!.once('keydown-ESC', () => { this.tweens.killTweensOf(t); end(); }));
  }
}

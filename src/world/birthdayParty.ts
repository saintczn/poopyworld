/**
 * The surprise party in the living room on 19 December: everyone is there, you blow out the
 * candles (press E as fast as you can), a photo is taken, and there is one last letter.
 */
import Phaser from 'phaser';
import { GILLY_LOOK } from '../content/gilly';
import { YARA_LOOK, BEN_LOOK } from '../content/family';
import { RESIDENT_LOOKS } from '../content/mystery';
import { PARTY, loadBirthday, saveBirthday, saveBirthdayPhoto } from '../content/birthday';
import { loadDates } from './season';
import { confetti } from './festive';
import { sound } from '../audio/sound';
import { earn } from '../content/coins';
import type { Look } from '../characters/look';

const FONT = '"Pixelify Sans", "Courier New", monospace';

export type PartyApi = {
  scene: Phaser.Scene;
  player: Phaser.GameObjects.Sprite;
  say: (who: string, lines: string[], then?: () => void) => void;
  addNPC: (look: Look, x: number, y: number, facing: 'up' | 'down' | 'left' | 'right') => Promise<Phaser.GameObjects.Sprite>;
  banner: (title: string, sub: string, colour: string) => void;
};

export function birthdayParty(api: PartyApi, centre: { x: number; y: number }) {
  const { scene, say } = api;
  const C = centre;
  // balloons, a garland and the cake
  for (const [x, y] of [[C.x - 150, C.y - 40], [C.x + 150, C.y - 40], [C.x - 190, C.y + 60], [C.x + 190, C.y + 60]] as Array<[number, number]>) {
    const b = scene.add.image(x, y, 'home-balloons').setOrigin(0.5, 1).setDepth(y);
    scene.tweens.add({ targets: b, angle: { from: -3, to: 3 }, duration: 1300 + x % 300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
  const g = scene.add.graphics().setDepth(70);
  const cols = [0xe84a6a, 0xf8c840, 0x5aa0e6, 0x78c86e, 0xdc78dc];
  for (let i = 0; i < 16; i++) {
    const x = C.x - 200 + i * 26;
    g.fillStyle(cols[i % cols.length]); g.fillTriangle(x, 58, x + 20, 58, x + 10, 74);
  }
  g.lineStyle(1, 0x3a2418); g.lineBetween(C.x - 200, 58, C.x + 216, 58);
  scene.add.image(C.x, C.y + 6, 'home-coffeetable').setOrigin(0.5, 1).setDepth(C.y + 6).setScale(1.6, 1.2);
  const cake = scene.add.image(C.x, C.y - 10, 'hm-cake').setOrigin(0.5, 1).setDepth(C.y + 7);
  scene.add.image(C.x + 40, C.y + 10, 'home-gifts').setOrigin(0.5, 1).setDepth(C.y + 10);

  const guests: Array<[Look, number, number, 'up' | 'down' | 'left' | 'right']> = [
    [GILLY_LOOK, C.x - 70, C.y - 10, 'right'], [YARA_LOOK, C.x - 40, C.y - 50, 'down'], [BEN_LOOK, C.x + 40, C.y - 50, 'down'],
    [RESIDENT_LOOKS.saar as unknown as Look, C.x + 80, C.y - 6, 'left'], [RESIDENT_LOOKS.daan as unknown as Look, C.x + 120, C.y + 30, 'left'],
  ];
  const sprites: Phaser.GameObjects.Sprite[] = [];
  guests.forEach(([look, x, y, f]) => void api.addNPC(look, x, y, f).then((s) => sprites.push(s)));
  const simba = scene.add.sprite(C.x - 110, C.y + 40, 'cat', 0).setOrigin(0.5, 30 / 32).play('cat-idle-right').setDepth(C.y + 40);
  const mol = scene.add.sprite(C.x - 140, C.y + 6, 'mole', 0).setOrigin(0.5, 46 / 48).play('mole-idle-right').setDepth(C.y + 6);
  void simba; void mol;

  sound.music('birthday');
  scene.time.delayedCall(500, () => {
    scene.cameras.main.flash(300, 255, 255, 255);
    confetti(scene, scene.cameras.main.width / 2, 20, 70);
    sound.sfx('fanfare');
    say('Surprise!', PARTY.surprise, () => say('Gilly', PARTY.gilly, () => candles(api, cake, () => {
      for (const s of sprites) scene.tweens.add({ targets: s, y: s.y - 6, duration: 160, yoyo: true, repeat: 3 });
      confetti(scene, scene.cameras.main.width / 2, 20, 90);
      say('Het feest', PARTY.after, () => photo(api, () => {
        const name = (scene.registry.get('playerName') as string) || '';
        const maker = loadDates().birthdays.map((b) => b.name).filter((n) => n && n !== name)[0] || 'je lief';
        say('Een brief', PARTY.letter(name, maker), () => {
          const bd = loadBirthday(); bd.done = true; saveBirthday(bd);
          earn(500, 'verjaardag');
          api.banner('Gefeliciteerd!', 'Ballonnen, cadeaus en de taart staan nu in je bouwcatalogus.', '#ffc8dc');
        });
      }));
    })));
  });
}

/** Blow out the candles: press E (or tap) as fast as you can. */
function candles(api: PartyApi, cake: Phaser.GameObjects.Image, done: () => void) {
  const { scene } = api;
  scene.registry.set('started', false);
  const cam = scene.cameras.main;
  const W = cam.width, H = cam.height;
  const dim = scene.add.rectangle(0, 0, W, H, 0x0a0610, 0.6).setOrigin(0).setScrollFactor(0).setDepth(310000);
  const big = scene.add.image(W / 2, H / 2 + 50, 'hm-cake').setScale(4).setOrigin(0.5, 1).setScrollFactor(0).setDepth(310001);
  const flames: Phaser.GameObjects.Image[] = [];
  for (let i = 0; i < 5; i++) {
    const x = W / 2 - 40 + i * 20, y = H / 2 + 50 - 34 * 4 - 6;
    const f = scene.add.image(x, y, 'glow').setScale(0.14).setTint(0xffb040).setBlendMode(Phaser.BlendModes.ADD).setScrollFactor(0).setDepth(310003);
    scene.add.rectangle(x, y + 8, 3, 12, 0x8ac8ff).setScrollFactor(0).setDepth(310002).setName('wick');
    scene.tweens.add({ targets: f, scaleY: 0.18, duration: 120 + i * 20, yoyo: true, repeat: -1 });
    flames.push(f);
  }
  const hud = document.getElementById('hud');
  if (hud) hud.hidden = true;
  const hint = scene.add.text(W / 2, 40, PARTYHINT, { fontFamily: FONT, fontSize: '14px', color: '#fff4dc', stroke: '#2a1a14', strokeThickness: 4, align: 'center' }).setOrigin(0.5).setScrollFactor(0).setDepth(310004).setResolution(2);
  const barBg = scene.add.rectangle(W / 2, H - 30, 200, 12, 0x2a1a14).setScrollFactor(0).setDepth(310004).setStrokeStyle(2, 0xfff4dc);
  const bar = scene.add.rectangle(W / 2 - 98, H - 30, 0, 8, 0xff8ab0).setOrigin(0, 0.5).setScrollFactor(0).setDepth(310005);
  let power = 0, out = 0, finished = false;
  const kb = scene.input.keyboard!;
  const blow = () => {
    if (finished) return;
    power = Math.min(1, power + 0.07);
    sound.sfx('blip');
    for (const f of flames) if (f.visible) f.x += Phaser.Math.Between(-2, 2);
  };
  kb.on('keydown-E', blow); kb.on('keydown-SPACE', blow);
  scene.input.on('pointerdown', blow);
  const ev = scene.time.addEvent({ delay: 50, loop: true, callback: () => {
    if (finished) return;
    power = Math.max(0, power - 0.012);
    bar.width = 196 * power;
    const target = Math.floor(power * 5.5);
    while (out < Math.min(5, target)) {
      const f = flames[out++];
      f.setVisible(false);
      sound.sfx('pop');
      const smoke = scene.add.image(f.x, f.y, 'glow').setScale(0.1).setTint(0xcccccc).setScrollFactor(0).setDepth(310003).setAlpha(0.7);
      scene.tweens.add({ targets: smoke, y: f.y - 30, alpha: 0, scale: 0.25, duration: 900, onComplete: () => smoke.destroy() });
    }
    if (out >= 5) {
      finished = true;
      ev.remove();
      kb.off('keydown-E', blow); kb.off('keydown-SPACE', blow); scene.input.off('pointerdown', blow);
      sound.sfx('heart');
      hint.setText('Gelukt! Doe een wens...');
      scene.time.delayedCall(1600, () => {
        [dim, big, hint, barBg, bar, ...flames].forEach((o) => o.destroy());
        scene.children.list.filter((o) => o.name === 'wick').forEach((o) => o.destroy());
        void cake;
        scene.registry.set('started', true);
        if (hud) hud.hidden = false;
        done();
      });
    }
  } });
}
const PARTYHINT = 'Blaas de kaarsjes uit!\nDruk heel snel op E (of tik op het scherm)';

/** A party photo for Ons Boek. */
function photo(api: PartyApi, done: () => void) {
  const { scene, say } = api;
  say('Gilly', PARTY.photo.slice(0, 1), () => {
    const cam = scene.cameras.main;
    const r = scene.game.renderer;
    const sx = scene.scale.displaySize.width / cam.width;
    void sx;
    r.snapshot((img) => {
      cam.flash(250, 255, 255, 255);
      sound.sfx('page');
      try {
        const c = document.createElement('canvas'); c.width = 320; c.height = 180;
        c.getContext('2d')!.drawImage(img as HTMLImageElement, 0, 0, 320, 180);
        saveBirthdayPhoto(loadBirthday().year, c.toDataURL('image/jpeg', 0.8));
      } catch { /* no room for it, never mind */ }
      say('Gilly', PARTY.photo.slice(1), done);
    });
  });
}

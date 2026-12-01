import Phaser from 'phaser';
import { WorldScene, type Arrival } from './WorldScene';
import { Ambient, type LightSpot } from '../world/ambient';
import { paintHome, type HomeSpec } from '../world/homeRoom';
import { coins, spend } from '../content/coins';
import { askChoice } from '../ui/memories';
import { loadBowling, makeBowlTextures } from './BowlingGame';
import { sound } from '../audio/sound';
import { confetti } from '../world/festive';
import type { Look } from '../characters/look';

const MAP = { w: 640, h: 448 };
const ROOM = { x: 32, y: 128, w: 576, h: 256 };
const WALL_TOP = 32;
const PRICE = 4000;
const BUILT = 'poopyworld.bowlbuilt.v1';
const LANES = [220, 380];
const FONT = '"Pixelify Sans", "Courier New", monospace';

export function bowlingBuilt() { try { return localStorage.getItem(BUILT) === '1'; } catch { return false; } }

const BERT: Look = { body: 'm', skin: 'Peach', eyes: 'Blue', hair: 'buzzcut', hairColor: 'Gray', beard: 'full', shirt: 'tee', shirtColor: 'Orange', legs: 'pants', legsColor: 'Denim', shoes: 'boots', shoesColor: 'Brown' } as Look;

/**
 * The cellar under the villa. Empty at first, with a contractor and a plan on the wall.
 * Pay for it and it becomes a private bowling alley, with neon, two lanes, a ball return and a sofa.
 */
export class BowlingScene extends WorldScene {
  private ambient!: Ambient;

  constructor() {
    super('bowling');
  }

  protected build(): Arrival {
    this.physics.world.setBounds(0, 0, MAP.w, MAP.h);
    this.cameras.main.setBackgroundColor('#100a14').setBounds(0, -10, MAP.w, MAP.h + 10);
    const built = bowlingBuilt();
    const spec: HomeSpec = { key: 'bowling', map: MAP, room: ROOM, wallTop: WALL_TOP, zones: [{ id: 'z', name: 'Kelder', x: ROOM.x, w: ROOM.w, wall: built ? 'night' : 'brick', floor: built ? 'carpet-purple' : 'tiles-dark' }] };
    paintHome(this, spec, { z: { wall: spec.zones[0].wall, floor: spec.zones[0].floor } });
    this.walls();
    // the stairs back up to the living room
    this.add.image(64, ROOM.y + ROOM.h, 'home-stairs-up').setOrigin(0.5, 1).setDepth(ROOM.y + ROOM.h - 60);
    this.solid(32, ROOM.y + ROOM.h - 90, 64, 70);
    this.interactables.push({ id: 'stairs', at: { x: 104, y: ROOM.y + ROOM.h - 30 }, who: 'Trap', lines: [], action: () => this.travel('house', { x: 440, y: 244, facing: 'down' }) });
    const lights: LightSpot[] = [{ x: 320, y: 260, size: 300, always: built ? 0.2 : 0.08 }];
    if (built) this.alley(lights); else this.emptyCellar();
    this.ambient = new Ambient(this, MAP, lights, [], undefined, true);
    return { x: 120, y: ROOM.y + ROOM.h - 40, facing: 'right' };
  }

  private walls() {
    const g = this.add.graphics().setDepth(5000);
    const band = (x: number, y: number, w: number, h: number) => { g.fillStyle(0x2a1a24); g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle(0x6a5a6a); g.fillRect(x, y, w, h); };
    const L = ROOM.x - 16, R = ROOM.x + ROOM.w, B = ROOM.y + ROOM.h;
    band(L, WALL_TOP - 16, ROOM.w + 32, 16); band(L, WALL_TOP - 16, 16, B + 16 - (WALL_TOP - 16)); band(R, WALL_TOP - 16, 16, B + 16 - (WALL_TOP - 16)); band(L, B, ROOM.w + 32, 16);
    this.solid(0, 0, MAP.w, ROOM.y + 8); this.solid(0, 0, ROOM.x + 4, MAP.h); this.solid(ROOM.x + ROOM.w - 4, 0, MAP.w, MAP.h); this.solid(0, B + 2, MAP.w, MAP.h);
  }

  // ---------- before: an empty cellar and a contractor ----------

  private emptyCellar() {
    this.place('crates', 520, 200, [60, 12]);
    this.place('barrels', 560, 360, [44, 12]);
    this.place('crate', 480, 360, [26, 10]);
    this.add.image(ROOM.x, ROOM.y, 'hm-cobweb').setOrigin(0).setDepth(70);
    // the plan on the wall
    const plan = this.add.graphics().setDepth(60);
    plan.fillStyle(0x2a4a8a); plan.fillRect(250, 50, 140, 70);
    plan.lineStyle(1, 0xc8e0ff); plan.strokeRect(254, 54, 132, 62);
    for (const x of [286, 354]) { plan.strokeRect(x - 12, 60, 24, 50); plan.strokeCircle(x, 66, 3); }
    this.add.text(320, 112, 'PLAN: BOWLINGBAAN', { fontFamily: FONT, fontSize: '8px', color: '#c8e0ff' }).setOrigin(0.5).setResolution(2).setDepth(61);
    this.interactables.push({ id: 'plan', at: { x: 320, y: 140 }, who: 'Bouwtekening', lines: ['Een bouwtekening, met de hand gemaakt. Twee banen, neonlicht, een bank, een ballenmachine.', 'In de hoek staat geschreven: "Ik zei toch dat ik ooit een bowlingbaan zou bouwen."'] });
    const bx = 330, by = 300;
    void this.addNPC(BERT, bx, by, 'left');
    this.solid(bx - 8, by - 6, 16, 8);
    this.interactables.push({ id: 'bert', at: { x: bx - 4, y: by + 6 }, who: 'Aannemer Bert', lines: [], action: () => this.offer() });
    this.time.delayedCall(600, () => this.say('De kelder', ['Een koude, lege kelder onder de villa. Het ruikt naar stof en oude aardappels.', 'Er staat een man met een helm die naar de muur staart.']));
  }

  private offer() {
    this.say('Aannemer Bert', [
      '"Hé! Ik ben Bert. Ik kreeg een opdracht van iemand die zei: \'Ik ga een bowlingbaan bouwen. In mijn eigen huis.\'"',
      '"Iedereen lachte hem uit. Ik ook, eerlijk gezegd. Maar hier staan we dan."',
      `"Twee banen, neonlicht, een ballenmachine en een bank. Voor ${PRICE.toLocaleString('nl-NL')} muntjes zet ik het voor je neer."`,
    ], () => askChoice('Bowlingbaan bouwen?', `Je hebt ● ${coins().toLocaleString('nl-NL')} muntjes. De bowlingbaan kost ● ${PRICE.toLocaleString('nl-NL')}.`, [`Bouwen! (● ${PRICE.toLocaleString('nl-NL')})`, 'Nog even sparen'], (i) => {
      if (i !== 0) { this.say('Aannemer Bert', ['"Geen haast. Ik wacht hier wel. Ik heb boterhammen bij me."', '"Muntjes verdien je met spelletjes in PUCK, vissen, surfen, penalty\'s, of een bijbaantje in het café."']); return; }
      if (!spend(PRICE)) { sound.sfx('error'); this.say('Aannemer Bert', [`"Je komt nog ${(PRICE - coins()).toLocaleString('nl-NL')} muntjes tekort. Spelletjes spelen, vissen, of helpen in het café!"`]); return; }
      this.construct();
    }));
  }

  private construct() {
    this.registry.set('started', false);
    const cam = this.cameras.main;
    sound.sfx('confirm');
    const bangs = ['BONK', 'KLANG', 'BZZZZ', 'TOK TOK', 'KRRR', 'BAM'];
    for (let i = 0; i < 12; i++) {
      this.time.delayedCall(i * 260, () => {
        cam.shake(150, 0.006);
        sound.sfx(i % 2 ? 'wood' : 'pop');
        const t = this.add.text(Phaser.Math.Between(120, 520), Phaser.Math.Between(160, 340), bangs[i % bangs.length], { fontFamily: FONT, fontSize: '16px', color: '#ffe27a', stroke: '#2a1a14', strokeThickness: 4 }).setOrigin(0.5).setResolution(2).setDepth(300000);
        this.tweens.add({ targets: t, y: t.y - 20, alpha: 0, duration: 700, onComplete: () => t.destroy() });
        for (let k = 0; k < 6; k++) {
          const d = this.add.image(t.x + Phaser.Math.Between(-30, 30), t.y + 20, 'dot').setScale(4).setTint(0xc8b8a8).setDepth(299999);
          this.tweens.add({ targets: d, y: d.y - 20, alpha: 0, scale: 6, duration: 600, onComplete: () => d.destroy() });
        }
      });
    }
    this.time.delayedCall(3400, () => {
      try { localStorage.setItem(BUILT, '1'); } catch { /* fine */ }
      cam.fadeOut(500, 255, 255, 255);
      cam.once('camerafadeoutcomplete', () => {
        this.registry.set('started', true);
        this.scene.restart({ arrive: { x: 120, y: ROOM.y + ROOM.h - 40, facing: 'right' }, justBuilt: true });
      });
    });
  }

  // ---------- after: the bowling alley ----------

  private alley(lights: LightSpot[]) {
    makeBowlTextures(this);
    const g = this.add.graphics().setDepth(-400);
    for (const cx of LANES) {
      const L = cx - 30;
      g.fillStyle(0x24242c); g.fillRect(L - 8, ROOM.y, 76, 200);
      g.fillStyle(0xd8a860); g.fillRect(L, ROOM.y, 60, 200);
      for (let x = L + 4; x < L + 60; x += 6) { g.fillStyle(0xc89850); g.fillRect(x, ROOM.y, 1, 200); }
      for (let i = -2; i <= 2; i++) { g.fillStyle(0x6a3a20); g.fillTriangle(cx + i * 10 - 3, ROOM.y + 140, cx + i * 10 + 3, ROOM.y + 140, cx + i * 10, ROOM.y + 132); }
      g.fillStyle(0xe84a4a); g.fillRect(L, ROOM.y + 198, 60, 2);
      // pins at the far end, against the wall
      const rows = [[0], [-1, 1], [-2, 0, 2], [-3, -1, 1, 3]];
      rows.forEach((row, r) => row.forEach((c) => this.add.image(cx + c * 6, ROOM.y + 34 - r * 7, 'bowl-pin').setScale(0.7).setDepth(-300)));
      this.solid(L - 8, ROOM.y, 76, 196);
      // scoreboard on the wall
      const sb = this.add.graphics().setDepth(60);
      sb.fillStyle(0x140a1e); sb.fillRect(cx - 34, 46, 68, 34);
      sb.lineStyle(2, 0x4ad8ff); sb.strokeRect(cx - 34, 46, 68, 34);
      this.add.text(cx, 63, cx === LANES[0] ? `RECORD\n${loadBowling().best}` : `STRIKES\n${loadBowling().strikes}`, { fontFamily: FONT, fontSize: '9px', color: '#9ef0ff', align: 'center' }).setOrigin(0.5).setResolution(2).setDepth(61);
      this.interactables.push({ id: `lane-${cx}`, at: { x: cx, y: ROOM.y + 214 }, who: 'Bowlingbaan', lines: [], action: () => this.bowl() });
      lights.push({ x: cx, y: ROOM.y + 100, size: 120, colour: 0xffe0b0, always: 0.4 });
    }
    // ball return between the lanes
    const br = this.add.graphics().setDepth(ROOM.y + 214);
    br.fillStyle(0x2a2a34); br.fillRoundedRect(282, ROOM.y + 180, 36, 34, 6);
    br.fillStyle(0x6a3ac8); br.fillCircle(292, ROOM.y + 192, 5); br.fillStyle(0xe84a8a); br.fillCircle(304, ROOM.y + 194, 5); br.fillStyle(0x3ab0e8); br.fillCircle(298, ROOM.y + 204, 5);
    this.solid(282, ROOM.y + 196, 36, 18);
    // neon sign
    const sign = this.add.text(320, 22 + WALL_TOP, 'BOWLING', { fontFamily: FONT, fontSize: '22px', color: '#ff8ae8', stroke: '#ff2ac8', strokeThickness: 2 }).setOrigin(0.5).setResolution(2).setDepth(62);
    this.add.image(320, 22 + WALL_TOP, 'glow').setScale(2.2, 0.8).setTint(0xff4ad8).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.5).setDepth(63);
    this.tweens.add({ targets: sign, alpha: 0.75, duration: 140, yoyo: true, repeat: -1, repeatDelay: 2600 });
    // sweeping disco lights
    for (const [x, c] of [[120, 0xff4ad8], [520, 0x4ad8ff]] as Array<[number, number]>) {
      const spot = this.add.image(x, 260, 'glow').setScale(1.4).setTint(c).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.25).setDepth(90010);
      this.tweens.add({ targets: spot, x: 640 - x, duration: 3800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    // a sofa, a little table, plants, shoe rental
    this.place('home-love-red', 520, 330, [60, 14]);
    this.place('home-coffeetable', 520, 360, [28, 10]);
    this.place('potted-plant', 580, 380, [22, 8]);
    this.place('home-shopcounter', 110, 230).setScale(0.6, 1);
    this.solid(60, 212, 100, 18);
    this.interactables.push(
      { id: 'sofa', at: { x: 520, y: 346 }, who: 'Bank', lines: [], action: () => { this.player.setPosition(520, 332); this.player.face('down'); this.say('Bank', ['Je ploft neer op de bank en kijkt naar de neon. Dit is de mooiste kamer van het huis. Officieel.']); } },
      { id: 'shoes', at: { x: 110, y: 244 }, who: 'Schoenenverhuur', lines: ['Een rekje met bowlingschoenen in alle maten. Rood-blauw. Afschuwelijk. Perfect.', 'Op een bordje: "Schoenen verplicht. Ook voor Simba."'] },
      { id: 'plaque', at: { x: 320, y: 140 }, who: 'Plaquette', lines: ['Een gouden plaquette aan de muur:', '"Iedereen lachte toen hij zei dat hij een bowlingbaan in huis zou bouwen. Nu lacht niemand meer. Behalve als ze een strike gooien."'] },
    );
    const plaque = this.add.graphics().setDepth(61);
    plaque.fillStyle(0xc89a30); plaque.fillRect(304, 96, 32, 18); plaque.fillStyle(0xf8d870); plaque.fillRect(306, 98, 28, 14);
    if ((this.scene.settings.data as { justBuilt?: boolean } | undefined)?.justBuilt) {
      this.time.delayedCall(500, () => {
        confetti(this, 320, 20, 90);
        sound.sfx('fanfare');
        this.say('Aannemer Bert', ['"Klaar! Je eigen bowlingbaan. In je eigen huis."', '"Ik had nooit gedacht dat ik dit zou zeggen, maar: hij had gelijk."'], () => this.banner('De bowlingbaan is af!', 'Loop naar een baan en druk op E om te bowlen.', '#ff8ae8'));
      });
    }
  }

  private bowl() {
    this.player.halt();
    this.cameras.main.fadeOut(300, 20, 10, 30);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('bowling-game'));
  }

  protected tick(time: number) {
    this.ambient.update(time);
  }
}

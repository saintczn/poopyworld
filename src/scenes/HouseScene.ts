import { PHOTO_KEY } from '../content/brasil';
import { PRIZES, CABINETS, loadPuck } from '../content/puck';
import { askChoice } from '../ui/memories';
import { decorateHouse } from '../world/festive';
import { type Arrival } from './WorldScene';
import { HomeScene } from './HomeScene';
import { Ambient, type LightSpot } from '../world/ambient';
import { DEFAULT_HOUSE } from '../content/furniture';
import type { HomeSpec } from '../world/homeRoom';
import { isBirthday, loadBirthday } from '../content/birthday';
import { birthdayParty } from '../world/birthdayParty';
import { bowlingBuilt } from './BowlingScene';
import type { Look } from '../characters/look';

/**
 * Inside the house: one open living room with a kitchen corner.
 * Room is 14 x 8 floor tiles with a 3-tile-high back wall; coordinates are pixels.
 */
const ROOM = { x: 32, y: 128, w: 448, h: 256 };
const WALL_TOP = 32;
const MAP = { w: 512, h: 448 };
const DOOR = { x: 256, w: 64 };
const STAIRS = { x: 64, y: ROOM.y + ROOM.h };
export const HOUSE_SPEC: HomeSpec = {
  key: 'house', map: MAP, room: ROOM, wallTop: WALL_TOP, door: DOOR,
  zones: [{ id: 'woonkamer', name: 'Woonkamer', x: ROOM.x, w: ROOM.w, wall: 'cream', floor: 'wood' }],
};

export class HouseScene extends HomeScene {
  private ambient!: Ambient;

  constructor() {
    super('house');
  }

  protected build(): Arrival {
    this.physics.world.setBounds(0, 0, MAP.w, MAP.h);
    const cam = this.cameras.main;
    cam.setBackgroundColor('#1c120d');
    // The room is narrower than the screen: let the camera show it centred.
    cam.setBounds((MAP.w - 640) / 2, -20, 640, MAP.h + 20);

    this.paintDoormat();
    this.furnish();
    this.walls();

    const lights: LightSpot[] = [
      { x: 160, y: 120, size: 230, flicker: true, colour: 0xff9a40, always: 0.28 },
      { x: 96, y: 258, size: 160, always: 0.1 },
      { x: 64, y: 80, size: 90, colour: 0xfff1c8 },
      { x: 380, y: 80, size: 90, colour: 0xfff1c8 },
    ];
    this.ambient = new Ambient(this, MAP, lights, [], undefined, true);

    this.interactables.push(
      {
        id: 'snowglobe', at: { x: 216, y: 158 }, who: 'Sneeuwbol', lines: [],
        action: () => this.say('Sneeuwbol', ['Een sneeuwbol met een klein zwart katje erin.', 'Je schudt hem... de sneeuw dwarrelt... en alles om je heen wordt wit.'], () => this.travel('snow', { x: 480, y: 506, facing: 'up' })),
      },
      { id: 'fireplace', at: { x: 160, y: 160 }, who: 'Open haard', lines: ['Het vuur knettert gezellig.', 'Perfect voor een koude avond samen op de bank.'] },
      {
        id: 'clock', at: { x: 104, y: 156 }, who: 'Staande klok', lines: [],
        action: () => {
          const t = new Date();
          const hh = String(t.getHours()).padStart(2, '0'), mm = String(t.getMinutes()).padStart(2, '0');
          this.say('Staande klok', [`Tik, tak. Het is ${hh}:${mm}.`, 'In PoopyWorld loopt de tijd gelijk met de echte tijd. Kijk maar eens buiten als het donker is.']);
        },
      },
      { id: 'books', at: { x: 216, y: 158 }, who: 'Boekenkast', lines: ['Boeken, spelletjes en een fotoalbum vol herinneringen.'] },
      { id: 'kitchen', at: { x: 356, y: 172 }, who: 'Keuken', lines: ['Een aanrecht met een fornuis en kastjes.', 'Het ruikt hier altijd een beetje naar bitterballen.'] },
      { id: 'stairs', at: { x: STAIRS.x + 40, y: STAIRS.y - 30 }, who: 'Trap', lines: [], action: () => this.travel('upstairs', { x: 120, y: 330, facing: 'right' }) },
      { id: 'fridge', at: { x: 460, y: 172 }, who: 'Koelkast', lines: ['Je opent de koelkast.', 'Bitterballen. Nog meer bitterballen. En helemaal achterin... een bakje aardbeien. Snel weer dicht.'] },
      { id: 'window', at: { x: 64, y: 156 }, who: 'Raam', lines: ['Buiten zie je de tuin, de vijver en de geitenwei.'] },
    );
    const bd = loadBirthday();
    if (isBirthday() && bd.step >= 4 && !bd.done) {
      this.time.delayedCall(0, () => birthdayParty({
        scene: this, player: this.player, say: (w, l, t) => this.say(w, l, t), banner: (a, b, c) => this.banner(a, b, c),
        addNPC: (look: Look, x, y, f) => this.addNPC(look, x, y, f),
      }, { x: 256, y: 280 }));
    }
    return { x: DOOR.x, y: 370, facing: 'up' };
  }

  protected tick(time: number) {
    this.ambient.update(time);
    const p = this.player;
    if (p && this.registry.get('started') && !this.decorator?.isActive && p.y > ROOM.y + ROOM.h + 8) {
      this.travel('garden', { x: 512, y: 252, facing: 'down' });
    }
  }

  private paintDoormat() {
    const g = this.add.graphics().setDepth(-499);
    g.fillStyle(0x3a2418); g.fillRect(DOOR.x - 26, ROOM.y + ROOM.h - 22, 52, 20);
    g.fillStyle(0x9a4a32); g.fillRect(DOOR.x - 24, ROOM.y + ROOM.h - 20, 48, 16);
    g.fillStyle(0xc86a44); g.fillRect(DOOR.x - 20, ROOM.y + ROOM.h - 17, 40, 10);
    g.fillStyle(0xe9b27a);
    for (let i = 0; i < 5; i++) g.fillRect(DOOR.x - 16 + i * 8, ROOM.y + ROOM.h - 13, 4, 2);
  }

  /** The thick wall tops around the room (drawn over everything at the edges). */
  private walls() {
    const g = this.add.graphics().setDepth(5000);
    const band = (x: number, y: number, w: number, h: number) => {
      g.fillStyle(0x3a2a24); g.fillRect(x - 2, y - 2, w + 4, h + 4);
      g.fillStyle(0xe9e2cc); g.fillRect(x, y, w, h);
      g.fillStyle(0xfdf8ea); g.fillRect(x, y, w, 2);
      g.fillStyle(0xc9bfa6); g.fillRect(x, y + h - 2, w, 2);
    };
    const L = ROOM.x - 16, R = ROOM.x + ROOM.w, B = ROOM.y + ROOM.h;
    band(L, WALL_TOP - 16, ROOM.w + 32, 16);
    band(L, WALL_TOP - 16, 16, B + 16 - (WALL_TOP - 16));
    band(R, WALL_TOP - 16, 16, B + 16 - (WALL_TOP - 16));
    band(L, B, DOOR.x - DOOR.w / 2 - L, 16);
    band(DOOR.x + DOOR.w / 2, B, R + 16 - (DOOR.x + DOOR.w / 2), 16);

    // collisions
    this.solid(0, 0, MAP.w, ROOM.y + 8);
    this.solid(0, 0, ROOM.x + 4, MAP.h);
    this.solid(ROOM.x + ROOM.w - 4, 0, MAP.w, MAP.h);
    this.solid(0, B + 2, DOOR.x - DOOR.w / 2 + 6, MAP.h);
    this.solid(DOOR.x + DOOR.w / 2 - 6, B + 2, MAP.w, MAP.h);
  }

  private wallItem(name: string, x: number, bottom: number) {
    this.place(name, x, bottom).setDepth(50);
  }

  /** Prizes won at PUCK. */
  private prizes() {
    const owned = loadPuck().prizes ?? [];
    for (const p of PRIZES) {
      if (!owned.includes(p.id)) continue;
      const img = p.solid ? this.place(p.tex, p.home.x, p.home.y, p.solid) : this.add.image(p.home.x, p.home.y, p.tex).setOrigin(0.5, p.wall ? 0.5 : 1).setDepth(p.depth ?? (p.wall ? 60 : p.home.y + 2));
      if (p.id === 'arcade') {
        this.interactables.push({
          id: 'home-arcade', at: { x: p.home.x, y: p.home.y + 16 }, who: 'Eigen PUCK-kast', lines: [],
          action: () => askChoice('Eigen PUCK-kast', 'Welk spel?', CABINETS.map((c) => c.title), (i) => {
            const game = CABINETS[i]?.game;
            if (!game) return;
            this.registry.set('partyReturn', { scene: 'house', arrive: { x: p.home.x, y: p.home.y + 24, facing: 'up' } });
            this.player.halt();
            this.cameras.main.fadeOut(250);
            this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(game));
          }),
        });
      } else {
        this.interactables.push({ id: `prize-${p.id}`, at: { x: p.home.x, y: p.wall ? 150 : p.home.y + 12 }, who: p.name, lines: p.lines });
      }
      void img;
    }
  }

  /** The family photo from Copacabana, once it has been taken. */
  private familyPhoto(x: number, y: number) {
    let data: string | null = null;
    try { data = localStorage.getItem(PHOTO_KEY); } catch { /* fine */ }
    if (!data) return;
    const show = () => {
      if (!this.sys.isActive()) return;
      const g = this.add.graphics().setDepth(60);
      g.fillStyle(0x4a2c18); g.fillRect(x - 26, y - 20, 52, 42);
      g.fillStyle(0xfffaf0); g.fillRect(x - 23, y - 17, 46, 36);
      this.add.image(x, y - 2, 'family-photo').setDisplaySize(40, 30).setDepth(61);
      this.interactables.push({ id: 'family-photo', at: { x, y: 150 }, who: 'Familiefoto', lines: ['De familiefoto van Copacabana: Ben, Gilly, jij en Yara voor Posto 5.', 'Yara staat in het midden. Natuurlijk.'] });
    };
    if (this.textures.exists('family-photo')) this.textures.remove('family-photo');
    this.textures.once('addtexture-family-photo', show);
    this.textures.addBase64('family-photo', data);
  }

  private furnish() {
    // on the back wall
    this.wallItem('window', 64, 110);
    this.wallItem('window', 380, 104);
    this.wallItem('painting-wide', 160, 62);
    this.familyPhoto(440, 64);
    this.prizes();
    decorateHouse(this as never, { tree: { x: 60, y: 222 }, shoe: { x: 184, y: 174 }, table: { x: 370, y: 262 } }, (this.registry.get('playerName') as string) || 'Poopy');
    // against the back wall
    this.place('clock', 104, 142, [18, 10]);
    this.place('fireplace', 160, 144, [70, 16]);
    this.place('bookshelf', 216, 142, [30, 10]);
    this.add.image(216, 84, 'snowglobe').setOrigin(0.5, 1).setDepth(150);
    this.place('potted-plant', 250, 146, [24, 8]);
    this.place('counter-run', 357, 156, [168, 26]);
    this.place('fridge', 460, 150, [30, 18]);
    // fire in the hearth
    this.add.sprite(160, 134, 'campfire').setOrigin(0.5, 1).setScale(0.75).setDepth(145).play('fire');
    // the hatch down to the cellar (and, one day, the bowling alley)
    this.add.image(440, 208, 'hm-trapdoor', 0).setDepth(-460);
    this.interactables.push({ id: 'cellar', at: { x: 440, y: 214 }, who: 'Kelderluik', lines: [], action: () => this.say('Kelderluik', bowlingBuilt() ? ['Uit de kelder klinkt het geluid van rollende ballen en vallende kegels.'] : ['Een luik naar de kelder. Er komt een koude tocht onderdoor, en... is dat iemand die fluit?'], () => this.travel('bowling', { x: 120, y: 344, facing: 'right' })) });
    // the stairs up to the bedroom and bathroom
    this.add.image(STAIRS.x, STAIRS.y, 'home-stairs-up').setOrigin(0.5, 1).setDepth(STAIRS.y - 60);
    this.solid(STAIRS.x - 32, STAIRS.y - 90, 64, 70);
    this.setupBuild(HOUSE_SPEC, 'poopyworld.house.v1', DEFAULT_HOUSE, [
      { x: ROOM.x, y: ROOM.y, w: ROOM.w, h: 34 },
      { x: DOOR.x - 34, y: ROOM.y + ROOM.h - 44, w: 68, h: 44 },
      { x: STAIRS.x - 34, y: STAIRS.y - 104, w: 68, h: 104 },
      { x: 416, y: 190, w: 48, h: 36 },
    ]);
  }
}

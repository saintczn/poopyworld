import { type Arrival } from './WorldScene';
import { HomeScene } from './HomeScene';
import { Ambient, type LightSpot } from '../world/ambient';
import { DEFAULT_UPSTAIRS } from '../content/furniture';
import type { HomeSpec } from '../world/homeRoom';

/**
 * Upstairs in the villa: the bedroom (left) and the bathroom (right), split by a wall with a doorway.
 * Both rooms are fully yours to furnish in build mode.
 */
const MAP = { w: 640, h: 448 };
const ROOM = { x: 32, y: 128, w: 576, h: 256 };
const WALL_TOP = 32;
const SPLIT = 360; // the wall between bedroom and bathroom
const GAP = { y0: 236, y1: 312 }; // the doorway in that wall
const STAIRS = { x: 72, y: ROOM.y + ROOM.h };

export const UPSTAIRS_SPEC: HomeSpec = {
  key: 'upstairs', map: MAP, room: ROOM, wallTop: WALL_TOP,
  zones: [
    { id: 'slaapkamer', name: 'Slaapkamer', x: ROOM.x, w: SPLIT - ROOM.x, wall: 'flowers', floor: 'wood' },
    { id: 'badkamer', name: 'Badkamer', x: SPLIT, w: ROOM.x + ROOM.w - SPLIT, wall: 'tiles', floor: 'tiles-white' },
  ],
};

export class UpstairsScene extends HomeScene {
  private ambient!: Ambient;

  constructor() {
    super('upstairs');
  }

  protected build(): Arrival {
    this.physics.world.setBounds(0, 0, MAP.w, MAP.h);
    this.cameras.main.setBackgroundColor('#1c120d').setBounds(0, -20, MAP.w, MAP.h + 20);
    this.walls();
    this.add.image(STAIRS.x, STAIRS.y + 12, 'home-stairs-down').setOrigin(0.5, 1).setDepth(-400);
    this.solid(STAIRS.x - 30, STAIRS.y - 70, 60, 58);
    this.interactables.push({ id: 'stairs', at: { x: STAIRS.x + 44, y: STAIRS.y - 40 }, who: 'Trap', lines: [], action: () => this.travel('house', { x: 112, y: 340, facing: 'right' }) });
    // windows
    this.place('window', 300, 112).setDepth(50);
    this.place('window', 540, 112).setDepth(50);
    this.setupBuild(UPSTAIRS_SPEC, 'poopyworld.upstairs.v1', DEFAULT_UPSTAIRS, [
      { x: SPLIT - 12, y: ROOM.y, w: 24, h: ROOM.h },
      { x: SPLIT - 40, y: GAP.y0, w: 80, h: GAP.y1 - GAP.y0 + 8 },
      { x: STAIRS.x - 36, y: STAIRS.y - 84, w: 72, h: 84 },
    ]);
    const lights: LightSpot[] = [
      { x: 300, y: 80, size: 110, colour: 0xfff1c8 },
      { x: 540, y: 80, size: 110, colour: 0xfff1c8 },
      { x: 200, y: 260, size: 220, always: 0.12 },
      { x: 480, y: 260, size: 180, always: 0.12 },
    ];
    this.ambient = new Ambient(this, MAP, lights, [], undefined, true);
    return { x: STAIRS.x + 48, y: STAIRS.y - 50, facing: 'right' };
  }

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
    band(L, B, ROOM.w + 32, 16);
    // the wall between the rooms, with a doorway: the part above the gap is drawn behind people, the part below in front
    const back = this.add.graphics().setDepth(GAP.y0 - 2);
    back.fillStyle(0x3a2a24); back.fillRect(SPLIT - 8, WALL_TOP - 2, 16, GAP.y0 - WALL_TOP + 2);
    back.fillStyle(0xe9e2cc); back.fillRect(SPLIT - 6, WALL_TOP, 12, GAP.y0 - WALL_TOP - 2);
    back.fillStyle(0xfdf8ea); back.fillRect(SPLIT - 6, WALL_TOP, 2, GAP.y0 - WALL_TOP - 2);
    const front = this.add.graphics().setDepth(B + 20);
    front.fillStyle(0x3a2a24); front.fillRect(SPLIT - 8, GAP.y1, 16, B - GAP.y1 + 2);
    front.fillStyle(0xe9e2cc); front.fillRect(SPLIT - 6, GAP.y1 + 2, 12, B - GAP.y1 - 2);
    front.fillStyle(0xfdf8ea); front.fillRect(SPLIT - 6, GAP.y1 + 2, 2, B - GAP.y1 - 2);
    // collisions
    this.solid(0, 0, MAP.w, ROOM.y + 8);
    this.solid(0, 0, ROOM.x + 4, MAP.h);
    this.solid(ROOM.x + ROOM.w - 4, 0, MAP.w, MAP.h);
    this.solid(0, B + 2, MAP.w, MAP.h);
    this.solid(SPLIT - 8, ROOM.y, 16, GAP.y0 - ROOM.y - 8);
    this.solid(SPLIT - 8, GAP.y1 + 4, 16, B - GAP.y1);
  }

  protected tick(time: number) {
    this.ambient.update(time);
  }
}

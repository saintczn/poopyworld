import Phaser from 'phaser';
import { WorldScene } from './WorldScene';
import { Decorator, moodOf } from '../world/decorator';
import { useFurniture } from '../world/homeUse';
import { FURNITURE_BY_KEY, type PlacedItem } from '../content/furniture';
import { loadSurfaces, type HomeSpec, type Rect } from '../world/homeRoom';

/** Shared by the rooms of the villa: build mode on B, using furniture, the mood toast when you come in. */
export abstract class HomeScene extends WorldScene {
  protected decorator!: Decorator;

  protected setupBuild(spec: HomeSpec, storageKey: string, defaults: PlacedItem[], blocked: Rect[]) {
    this.decorator = new Decorator(this, spec, storageKey, defaults, blocked,
      (x, y, w, h) => this.solid(x, y, w, h), (items) => this.syncUse(items, spec));
    this.input.keyboard!.on('keydown-B', () => {
      if (this.decorator.isActive) { this.decorator.toggle(); return; }
      if (this.registry.get('started') && !this.dialog.isOpen) { this.player.halt(); this.decorator.toggle(); }
    });
    // how cosy is it in here?
    const m = moodOf(this.decorator.items(), loadSurfaces(spec));
    this.time.delayedCall(900, () => {
      if (!this.sys.isActive()) return;
      const cam = this.cameras.main;
      const t = this.add.text(cam.width - 10, cam.height - 10, `Sfeer ${'★'.repeat(m.stars)}${'☆'.repeat(5 - m.stars)}  ·  B = inrichten`, { fontFamily: '"Pixelify Sans", monospace', fontSize: '11px', color: '#ffe7a8', stroke: '#2a1a14', strokeThickness: 4 })
        .setOrigin(1, 1).setScrollFactor(0).setDepth(200000).setResolution(2).setAlpha(0);
      this.tweens.add({ targets: t, alpha: 1, duration: 400, hold: 3500, yoyo: true, onComplete: () => t.destroy() });
    });
  }

  /** Every placed piece with a use gets an interaction point in front of it. */
  private syncUse(items: PlacedItem[], spec: HomeSpec) {
    this.interactables = this.interactables.filter((i) => !i.id.startsWith('item-'));
    for (const it of items) {
      const def = FURNITURE_BY_KEY[it.key];
      if (!def?.use) continue;
      const at = def.wall ? { x: it.x, y: spec.room.y + 10 } : { x: it.x, y: it.y + 10 };
      this.interactables.push({
        id: `item-${it.id}`, at, who: def.name, lines: [],
        action: () => useFurniture({ scene: this, player: this.player as never, say: (w, l, t) => this.say(w, l, t), sticker: (i) => this.showSticker(i) }, def, it),
      });
    }
  }
}

export type { Rect };
export { Phaser };

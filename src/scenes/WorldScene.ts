import Phaser from 'phaser';
import { festiveGreeting } from '../world/festive';
import { INTERACT_RANGE } from '../config';
import { sprites } from '../assets';
import { Player } from '../entities/Player';
import { Dialog } from '../ui/dialog';
import { Fishing } from '../ui/fishing';
import type { Look } from '../characters/look';
import { sound } from '../audio/sound';
import { earn } from '../content/coins';
import { isBirthday, loadBirthday } from '../content/birthday';
import { SCENE_NAMES, rememberWhere } from '../world/where';
import { coop } from '../net/coop';
import { PartnerView, speech } from '../net/partner';
import { chat, openCoopMenu, partnerMenu } from '../net/coopUi';

/** Which saved things (shared with the partner) a place is built from, so it can refresh when they change. */
const SHARED_BY: Record<string, string[]> = {
  house: ['poopyworld.house.v1', 'poopyworld.surfaces.'],
  upstairs: ['poopyworld.upstairs.v1', 'poopyworld.surfaces.'],
  bowling: ['poopyworld.bowlbuilt.v1'],
};

const INDOOR = new Set(['house', 'upstairs', 'bowling', 'casa', 'manor', 'cellar', 'attic', 'clocktower', 'puck', 'starchamber']);

type Keys = Record<'W' | 'A' | 'S' | 'D' | 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'SHIFT', Phaser.Input.Keyboard.Key>;

/** Something you can look at or use. `at` is in pixels (where you stand / look). */
export type Interactable = {
  id: string;
  at: { x: number; y: number };
  who: string;
  lines: string[];
  /** Instead of (or after) the text, do something, like entering a building. */
  action?: () => void;
};

export type Arrival = { x: number; y: number; facing?: 'up' | 'down' | 'left' | 'right' };

/**
 * Everything a walkable place shares: the player, walls, the E-to-look system,
 * keyboard input, the camera and moving between places with a fade.
 */
export abstract class WorldScene extends Phaser.Scene {
  protected player!: Player;
  protected solids!: Phaser.Physics.Arcade.StaticGroup;
  protected interactables: Interactable[] = [];
  private keys!: Keys;
  private hint!: Phaser.GameObjects.Image;
  protected dialog = new Dialog();
  private greeted = new Set<string>();
  private nearby: Interactable | null = null;
  private interactPressed = false;
  private escapePressed = false;
  private travelling = false;

  /** Build the place; return where the player starts if no arrival point was given. */
  protected abstract build(): Arrival;
  protected tick(_time: number) {}

  create(data: { arrive?: Arrival }) {
    this.travelling = false;
    this.interactables = [];
    this.solids = this.physics.add.staticGroup();
    const start = this.build();
    const arrive = data?.arrive ?? start;
    this.partner = new PartnerView(this);
    this.interactables.push({ id: 'partner', at: this.partner.spot, who: '', lines: [], action: () => partnerMenu() });
    const watch = SHARED_BY[this.scene.key];
    if (watch) {
      let timer = 0;
      const off = coop.on('shared', ({ k }) => {
        if (!watch.some((w) => String(k).startsWith(w))) return;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          if (!this.sys.isActive() || this.travelling || !this.registry.get('started') || this.dialog.isOpen) return;
          this.scene.restart({ arrive: { x: this.player.x, y: this.player.y, facing: this.player.facing } });
        }, 400);
      });
      this.events.once('shutdown', () => { off(); window.clearTimeout(timer); });
    }

    this.player = new Player(this, arrive.x, arrive.y, this.registry.get('lookKey'));
    if (arrive.facing) this.player.face(arrive.facing);
    this.physics.add.collider(this.player, this.solids);

    this.hint = this.add.image(0, 0, 'key-e').setOrigin(0.5, 1).setDepth(100000).setVisible(false);

    const cam = this.cameras.main;
    cam.startFollow(this.player, true, 0.14, 0.14);
    cam.setRoundPixels(true);
    this.iris(true);
    // on her birthday, after the first present: a golden crown
    this.crown = isBirthday() && loadBirthday().step >= 1 ? this.add.image(0, 0, 'home-crown').setOrigin(0.5, 1) : undefined;
    this.nameCard();
    rememberWhere(this.scene.key, this.player.x, this.player.y);
    this.time.addEvent({ delay: 4000, loop: true, callback: () => { if (this.registry.get('started') && !this.travelling) rememberWhere(this.scene.key, this.player.x, this.player.y); } });

    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SHIFT') as Keys;
    const kb = this.input.keyboard!;
    const press = () => {
      if (this.pause) { this.pauseChoose(); return; }
      if (this.fishing.isOpen) { this.fishing.press(); return; }
      this.interactPressed = true;
    };
    kb.on('keydown-E', press);
    kb.on('keydown-SPACE', press);
    kb.on('keydown-ENTER', press);
    kb.on('keydown-ESC', () => {
      if (this.pause) { this.closePause(); return; }
      if (this.fishing.isOpen) this.fishing.close(); else this.escapePressed = true;
    });
    // Sticker emotes on keys 1-6.
    ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX'].forEach((k, i) => kb.on(`keydown-${k}`, () => this.showSticker(i)));
    kb.on('keydown-J', () => {
      if (this.registry.get('started') && !this.dialog.isOpen) { this.player.halt(); this.game.events.emit('open-book'); }
    });
    kb.on('keydown-H', () => {
      if (this.registry.get('started') && !this.dialog.isOpen) { this.player.halt(); this.game.events.emit('open-hub'); }
    });
    kb.on('keydown-M', () => { if (!this.pause) this.openMap(); });
    kb.on('keydown-N', () => this.toggleSound());
    kb.on('keydown-T', () => { if (coop.connected && this.registry.get('started') && !this.dialog.isOpen) { this.player.halt(); chat(); } });
    const onMap = () => this.openMap();
    this.game.events.on('open-map', onMap);
    this.events.once('shutdown', () => this.game.events.off('open-map', onMap));
    const onPause = () => { if (this.registry.get('started') && !this.dialog.isOpen && !this.travelling) this.openPause(); };
    this.game.events.on('open-pause', onPause);
    this.events.once('shutdown', () => this.game.events.off('open-pause', onPause));
    this.pause = null;
    kb.on('keydown-UP', () => this.pauseMove(-1)); kb.on('keydown-W', () => this.pauseMove(-1));
    kb.on('keydown-DOWN', () => this.pauseMove(1)); kb.on('keydown-S', () => this.pauseMove(1));
    kb.on('keydown-C', () => {
      if (this.registry.get('started') && !this.dialog.isOpen) { this.player.halt(); this.game.events.emit('open-creator'); }
    });

    const onLook = (_p: unknown, key: string) => this.player.setLook(key);
    this.registry.events.on('changedata-lookKey', onLook);
    this.events.once('shutdown', () => this.registry.events.off('changedata-lookKey', onLook));

    // Debug helper for screenshots: ?at=x,y puts the player there.
    const at = new URLSearchParams(location.search).get('at');
    if (at && !data?.arrive) {
      const [x, y] = at.split(',').map(Number);
      this.player.setPosition(x, y);
      cam.centerOn(x, y);
    }
  }

  // ---------- the pause menu (Esc) ----------

  private pause: { box: Phaser.GameObjects.Container; items: Phaser.GameObjects.Text[]; sel: number; actions: Array<() => void> } | null = null;

  private toggleSound() {
    sound.unlock();
    const on = sound.toggle();
    document.getElementById('sound-btn')?.classList.toggle('off', !on);
    const cam = this.cameras.main;
    const t = this.add.text(cam.width - 12, cam.height - 12, on ? '♫ geluid aan' : '♫ geluid uit', { fontFamily: '"Pixelify Sans", monospace', fontSize: '12px', color: '#fff4dc', stroke: '#1a1018', strokeThickness: 4 })
      .setOrigin(1, 1).setScrollFactor(0).setDepth(300000).setResolution(2);
    this.tweens.add({ targets: t, alpha: 0, delay: 1200, duration: 400, onComplete: () => t.destroy() });
    if (this.pause) this.closePause();
  }

  private openPause() {
    if (this.pause) return;
    this.player.halt();
    this.registry.set('started', false);
    sound.sfx('select');
    const cam = this.cameras.main;
    const font = '"Pixelify Sans", "Courier New", monospace';
    const dim = this.add.rectangle(0, 0, cam.width, cam.height, 0x0a0610, 0.55).setOrigin(0);
    const panel = this.add.rectangle(cam.width / 2, cam.height / 2 + 14, 236, 246, 0xf4e8cc).setStrokeStyle(4, 0x6a4428);
    const title = this.add.text(cam.width / 2, cam.height / 2 - 78, 'Pauze', { fontFamily: font, fontSize: '18px', color: '#6a4428' }).setOrigin(0.5).setResolution(2);
    const entries: Array<[string, () => void]> = [
      ['Verder spelen', () => this.closePause()],
      ['Kaart', () => { this.closePause(); this.openMap(); }],
      ['Ons Boek', () => { this.closePause(); this.player.halt(); this.game.events.emit('open-book'); }],
      ['Hub', () => { this.closePause(); this.player.halt(); this.game.events.emit('open-hub'); }],
      [coop.connected ? `Samen met ${coop.partner?.name ?? ''}` : 'Samen spelen', () => { this.closePause(); this.player.halt(); openCoopMenu(); }],
      [`Geluid: ${sound.muted ? 'uit' : 'aan'}`, () => this.toggleSound()],
      ['Naar het titelscherm', () => {
        this.closePause();
        rememberWhere(this.scene.key, this.player.x, this.player.y);
        this.registry.set('started', false);
        this.game.events.emit('to-title');
        this.cameras.main.fadeOut(400, 10, 8, 20);
        this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('title'));
      }],
    ];
    const items = entries.map(([label], i) => {
      const t = this.add.text(cam.width / 2, cam.height / 2 - 46 + i * 24, label, { fontFamily: font, fontSize: '14px', color: '#3a2418' }).setOrigin(0.5).setResolution(2).setInteractive({ useHandCursor: true });
      t.on('pointerover', () => { if (this.pause) { this.pause.sel = i; this.pauseHighlight(); } });
      t.on('pointerdown', () => { if (this.pause) { this.pause.sel = i; this.pauseChoose(); } });
      return t;
    });
    const keys = this.add.text(cam.width / 2, cam.height / 2 + 120, 'WASD lopen · Shift rennen · E bekijken · M kaart · J boek\nH hub · C poppetje · 1-6 stickers · N geluid · T bericht (samen)', { fontFamily: font, fontSize: '8px', color: '#8a6a48', align: 'center' }).setOrigin(0.5).setResolution(2);
    const box = this.add.container(0, 0, [dim, panel, title, keys, ...items]).setScrollFactor(0).setDepth(400000);
    box.setAlpha(0);
    this.tweens.add({ targets: box, alpha: 1, duration: 140 });
    panel.setScale(0.9); this.tweens.add({ targets: panel, scale: 1, duration: 180, ease: 'Back.easeOut' });
    this.pause = { box, items, sel: 0, actions: entries.map((e) => e[1]) };
    this.pauseHighlight();
  }

  private pauseHighlight() {
    if (!this.pause) return;
    this.pause.items.forEach((t, i) => t.setColor(i === this.pause!.sel ? '#c0392b' : '#3a2418').setText((i === this.pause!.sel ? '♥ ' : '') + t.text.replace(/^♥ /, '')));
  }

  private pauseMove(d: number) {
    if (!this.pause) return;
    this.pause.sel = (this.pause.sel + d + this.pause.items.length) % this.pause.items.length;
    sound.sfx('blip');
    this.pauseHighlight();
  }

  private pauseChoose() {
    if (!this.pause) return;
    sound.sfx('confirm');
    this.pause.actions[this.pause.sel]();
  }

  private closePause() {
    if (!this.pause) return;
    const box = this.pause.box;
    this.pause = null;
    box.destroy();
    this.registry.set('started', true);
  }

  /** Opens the world map on top of this place. */
  openMap() {
    if (!this.registry.get('started') || this.dialog.isOpen || this.travelling) return;
    this.player.halt();
    this.scene.pause();
    this.scene.launch('worldmap', { from: this.scene.key });
  }

  /** Starts a mini-game from here (used for duels with the partner). */
  startGame(key: string, data: object = {}) {
    if (this.travelling) return;
    this.travelling = true;
    this.player.halt();
    sound.sfx('whoosh');
    this.iris(false, () => this.scene.start(key, data));
  }

  /** Where the player stands right now. */
  playerSpot() { return { x: Math.round(this.player.x), y: Math.round(this.player.y), facing: this.player.facing }; }

  /** A speech bubble above your own head (your chat message, also seen by your partner). */
  sayFromOutside(text: string) {
    this.myBubble?.destroy();
    const b = speech(this, this.player.x, this.player.y - 60, text);
    this.myBubble = b;
    const follow = () => { if (b.active) b.setPosition(Math.round(this.player.x), Math.round(this.player.y) - 60); };
    this.events.on('update', follow);
    b.once('destroy', () => this.events.off('update', follow));
    this.time.delayedCall(5000, () => { if (b.active) this.tweens.add({ targets: b, alpha: 0, duration: 300, onComplete: () => b.destroy() }); });
  }

  private myBubble?: Phaser.GameObjects.Text;
  protected partner!: PartnerView;

  /** Travel from outside (the world map uses this). */
  goTo(scene: string, arrive: Arrival) {
    this.travel(scene, arrive);
  }

  // ---------- helpers for building ----------

  /** An invisible wall. x, y, w, h in pixels (top-left). */
  protected solid(x: number, y: number, w: number, h: number) {
    const z = this.add.zone(x + w / 2, y + h / 2, w, h);
    this.physics.add.existing(z, true);
    this.solids.add(z);
    return z;
  }

  /** A named sprite with its feet at (x, y) pixels, sorted by depth, with an optional solid base. */
  protected place(name: string, x: number, y: number, solid?: [number, number], flip = false) {
    const def = sprites[name];
    const img = def ? this.add.image(x, y, def[0], name) : this.add.image(x, y, name);
    img.setOrigin(0.5, 1).setDepth(y).setFlipX(flip);
    if (solid) this.solid(x - solid[0] / 2, y - solid[1], solid[0], solid[1]);
    return img;
  }

  protected fishing = new Fishing();
  private sticker?: Phaser.GameObjects.Image;

  /** Opens the fishing mini-game; the player stands still until it closes. */
  protected startFishing() {
    this.player.halt();
    this.registry.set('started', false);
    this.fishing.open(() => this.registry.set('started', true));
  }


  /** Pops a sticker above the player's head for a moment. */
  protected showSticker(i: number) {
    if (!this.registry.get('started') || this.dialog.isOpen) return;
    this.sticker?.destroy();
    const s = this.add.image(this.player.x, this.player.y - 56, 'stickers', i).setOrigin(0.5, 1).setDepth(100001).setScale(0.2);
    this.sticker = s;
    coop.send({ t: 'sticker', i });
    sound.sfx(i === 1 ? 'heart' : 'pop');
    this.tweens.add({ targets: s, scale: 1, duration: 160, ease: 'Back.easeOut' });
    this.tweens.add({ targets: s, alpha: 0, delay: 1800, duration: 300, onComplete: () => s.destroy() });
    const follow = () => { if (s.active) s.setPosition(Math.round(this.player.x), Math.round(this.player.y) - 56); };
    this.events.on('update', follow);
    s.once('destroy', () => this.events.off('update', follow));
  }

  /** Shows a text box. */
  protected say(who: string, lines: string[], then?: () => void) {
    this.player.halt();
    this.dialog.open(who, lines, then);
  }

  /** Fades out and opens another place. */
  protected travel(scene: string, arrive: Arrival) {
    if (this.travelling) return;
    this.travelling = true;
    this.player.halt();
    sound.sfx(INDOOR.has(scene) || INDOOR.has(this.scene.key) || scene.startsWith('shop-') || this.scene.key.startsWith('shop-') ? 'door' : 'whoosh');
    this.iris(false, () => this.scene.start(scene, { arrive }));
  }

  private crown?: Phaser.GameObjects.Image;

  /** A circle that closes around the player (leaving) or opens from them (arriving). */
  private iris(opening: boolean, done?: () => void) {
    const cam = this.cameras.main;
    const g = this.add.graphics().setScrollFactor(0).setDepth(9999999);
    const max = Math.hypot(cam.width, cam.height);
    const T = 2400;
    const state = { r: opening ? 0 : max };
    const draw = () => {
      if (!g.active) return;
      const p = this.player;
      const cx = p ? p.x - cam.worldView.x : cam.width / 2;
      const cy = p ? p.y - 24 - cam.worldView.y : cam.height / 2;
      g.clear();
      g.lineStyle(T, 0x140e0a, 1);
      g.strokeCircle(cx, cy, state.r + T / 2);
    };
    if (opening) { const p = this.player; cam.centerOn(p.x, p.y); }
    draw();
    this.tweens.add({
      targets: state, r: opening ? max : 0, duration: opening ? 460 : 340, ease: opening ? 'Sine.easeIn' : 'Sine.easeInOut',
      onUpdate: draw,
      onComplete: () => { if (opening) g.destroy(); else { draw(); done?.(); } },
    });
  }

  /** A little card with the name of the place, when you arrive somewhere new. */
  private nameCard() {
    const name = SCENE_NAMES[this.scene.key];
    if (!name || this.registry.get('lastScene') === this.scene.key) return;
    this.registry.set('lastScene', this.scene.key);
    const cam = this.cameras.main;
    const font = '"Pixelify Sans", "Courier New", monospace';
    const t = this.add.text(cam.width / 2, 0, name[0], { fontFamily: font, fontSize: '16px', color: '#fff4c0', stroke: '#1a1018', strokeThickness: 4 })
      .setOrigin(0.5, 0).setScrollFactor(0).setDepth(200001).setResolution(2);
    const sub = name[1] ? this.add.text(cam.width / 2, 0, name[1], { fontFamily: font, fontSize: '10px', color: '#e8dcc0', stroke: '#1a1018', strokeThickness: 3 })
      .setOrigin(0.5, 0).setScrollFactor(0).setDepth(200001).setResolution(2) : null;
    const line = this.add.rectangle(cam.width / 2, 0, Math.max(60, t.width + 20), 1, 0xfff4c0).setScrollFactor(0).setDepth(200001).setScale(0, 1);
    const items = [t, line, ...(sub ? [sub] : [])];
    items.forEach((o) => o.setAlpha(0));
    const y0 = 62;
    t.y = y0 - 8; line.y = y0 + 22; if (sub) sub.y = y0 + 26;
    this.tweens.add({ targets: items, alpha: 1, duration: 500, delay: 350 });
    this.tweens.add({ targets: t, y: y0, duration: 500, delay: 350, ease: 'Back.easeOut' });
    this.tweens.add({ targets: line, scaleX: 1, duration: 600, delay: 450, ease: 'Sine.easeOut' });
    this.tweens.add({ targets: items, alpha: 0, delay: 3000, duration: 700, onComplete: () => items.forEach((o) => o.destroy()) });
  }

  /** A family member visiting: wanders between a few spots and stops to talk when you press E. */
  /**
   * `look` is either a character look (painted from LPC layers) or a ready-made sprite key whose
   * animations are `<key>-walk-<dir>` and `<key>-idle-<dir>` (like Buurman Mol).
   */
  protected addVisitor(name: string, look: Look | { sprite: string; feet: number }, spots: Array<{ x: number; y: number }>, talk: () => string[], pace = 16) {
    const install = this.registry.get('installLook') as (l: Look) => Promise<string>;
    const it = { id: name, at: { x: -999, y: -999 }, who: name, lines: [] as string[], action: () => {} };
    this.interactables.push(it);
    const ready = 'sprite' in look ? Promise.resolve(look.sprite) : install(look);
    ready.then((key) => {
      if (!this.sys.isActive()) return;
      const npc = 'sprite' in look
        ? this.add.sprite(spots[0].x, spots[0].y, key, 0).setOrigin(0.5, look.feet).play(`${key}-idle-down`)
        : this.add.sprite(spots[0].x, spots[0].y, `${key}-idle`, 6).setOrigin(0.5, 61 / 64).play(`${key}-idle-down`);
      this.add.image(0, 0, 'shadow').setOrigin(0.5, 0.6).setName(`${name}-shadow`);
      const shadow = this.children.getByName(`${name}-shadow`) as Phaser.GameObjects.Image;
      let talking = false;
      const dirTo = (dx: number, dy: number) => (Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down');
      const walk = () => {
        if (talking || !this.sys.isActive()) return;
        const to = Phaser.Math.RND.pick(spots);
        const dx = to.x - npc.x, dy = to.y - npc.y;
        npc.play(`${key}-walk-${dirTo(dx, dy)}`);
        this.tweens.add({
          targets: npc, x: to.x, y: to.y, duration: Math.max(200, Math.hypot(dx, dy) * pace),
          onComplete: () => { npc.play(`${key}-idle-down`); this.time.delayedCall(Phaser.Math.Between(2500, 7000), walk); },
        });
      };
      it.action = () => {
        talking = true;
        this.tweens.killTweensOf(npc);
        npc.play(`${key}-idle-${dirTo(this.player.x - npc.x, this.player.y - npc.y)}`);
        const lines = talk();
        const hello = festiveGreeting();
        if (hello && !this.greeted.has(name)) { this.greeted.add(name); lines.unshift(hello); }
        this.say(name, lines);
        this.time.delayedCall(6000, () => { talking = false; walk(); });
      };
      this.time.delayedCall(Phaser.Math.Between(1000, 3000), walk);
      this.events.on('update', () => {
        npc.setDepth(npc.y);
        shadow.setPosition(Math.round(npc.x), Math.round(npc.y)).setDepth(npc.y - 1);
        it.at.x = npc.x; it.at.y = npc.y - 6;
      });
    });
  }

  /** Someone who stays in one spot (like a shopkeeper). Resolves with the sprite once their look is painted. */
  protected addNPC(look: Look, x: number, y: number, facing: 'up' | 'down' | 'left' | 'right' = 'down') {
    const install = this.registry.get('installLook') as (l: Look) => Promise<string>;
    return install(look).then((key) => {
      const npc = this.add.sprite(x, y, `${key}-idle`, 6).setOrigin(0.5, 61 / 64).play(`${key}-idle-${facing}`).setDepth(y);
      this.add.image(x, y, 'shadow').setOrigin(0.5, 0.6).setDepth(y - 1);
      return npc;
    });
  }

  /** A big title across the screen for a moment (chapter done, quest done). */
  protected banner(title: string, sub: string, colour = '#ffe27a') {
    const cam = this.cameras.main;
    const font = '"Pixelify Sans", "Courier New", monospace';
    const t = this.add.text(cam.width / 2, 70, title, { fontFamily: font, fontSize: '20px', color: colour, align: 'center', stroke: '#1a1018', strokeThickness: 5 })
      .setOrigin(0.5).setScrollFactor(0).setDepth(200000).setResolution(2).setAlpha(0);
    const t2 = this.add.text(cam.width / 2, 70 + t.height / 2 + 16, sub, { fontFamily: font, fontSize: '12px', color: '#f4ecd8', align: 'center', stroke: '#1a1018', strokeThickness: 4 })
      .setOrigin(0.5).setScrollFactor(0).setDepth(200000).setResolution(2).setAlpha(0);
    sound.sfx('fanfare');
    if (!/Briefje|briefjes/.test(title)) earn(100, title.split('\n')[0].toLowerCase());
    t.setScale(0.6);
    this.tweens.add({ targets: t, scale: 1, duration: 600, ease: 'Back.easeOut' });
    this.tweens.add({ targets: [t, t2], alpha: 1, duration: 800, hold: 4500, yoyo: true, onComplete: () => { t.destroy(); t2.destroy(); } });
    for (let i = 0; i < 18; i++) {
      const star = this.add.image(cam.width / 2 + Phaser.Math.Between(-t.width / 2 - 20, t.width / 2 + 20), 70 + Phaser.Math.Between(-16, 16), 'glow')
        .setScrollFactor(0).setDepth(199999).setScale(0.12).setTint(0xfff2a0).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
      this.tweens.add({ targets: star, alpha: { from: 1, to: 0 }, scale: 0.3, y: star.y - Phaser.Math.Between(6, 26), delay: i * 60, duration: 900, onComplete: () => star.destroy() });
    }
  }

  /** A twinkle that says "something here". Returns a function that removes it. */
  protected sparkle(x: number, y: number) {
    const s = this.add.image(x, y, 'glow').setScale(0.28).setTint(0xfff2a0).setBlendMode(Phaser.BlendModes.ADD).setDepth(y + 2);
    const d = this.add.image(x, y - 2, 'dot').setScale(2).setDepth(y + 3);
    const tw = this.tweens.add({ targets: [s, d], alpha: { from: 0.25, to: 1 }, duration: 600, yoyo: true, repeat: -1 });
    return () => { tw.remove(); s.destroy(); d.destroy(); };
  }

  /** Keeps an interactable on top of a moving sprite. */
  protected follow(sprite: Phaser.GameObjects.Sprite, it: { id: string; who: string; lines: string[]; action: () => void }) {
    const entry = { ...it, at: { x: sprite.x, y: sprite.y } };
    this.interactables.push(entry);
    this.events.on('update', () => { entry.at.x = sprite.x; entry.at.y = sprite.y - 4; });
  }

  // ---------- every frame ----------

  update(time: number) {
    if (this.crown && this.player) this.crown.setPosition(Math.round(this.player.x), Math.round(this.player.y - 37)).setDepth(this.player.depth + 1);
    else if (!this.crown && this.player && isBirthday() && this.registry.get('crown')) this.crown = this.add.image(0, 0, 'home-crown').setOrigin(0.5, 1);
    this.tick(time);
    if (this.player && !this.travelling) {
      const v = (this.player.body as Phaser.Physics.Arcade.Body).velocity;
      coop.pos(this.scene.key, this.player.x, this.player.y, this.player.facing, v.lengthSq() > 1);
    }
    if (!this.registry.get('started') || this.travelling) { this.interactPressed = false; this.escapePressed = false; this.hint?.setVisible(false); return; }
    const k = this.keys;
    const interact = this.interactPressed;
    const escape = this.escapePressed;
    this.interactPressed = false;
    this.escapePressed = false;

    if (this.dialog.isOpen) {
      this.player.halt();
      this.hint.setVisible(false);
      if (escape) this.dialog.close();
      else if (interact) this.dialog.advance();
      return;
    }
    if (escape) { this.openPause(); return; }

    const dx = (k.LEFT.isDown || k.A.isDown ? -1 : 0) + (k.RIGHT.isDown || k.D.isDown ? 1 : 0);
    const dy = (k.UP.isDown || k.W.isDown ? -1 : 0) + (k.DOWN.isDown || k.S.isDown ? 1 : 0);
    this.player.move(dx, dy, k.SHIFT.isDown);

    const was = this.nearby;
    this.nearby = this.findNearby();
    if (this.nearby && this.nearby !== was) { this.hint.setScale(0.4); this.tweens.add({ targets: this.hint, scale: 1, duration: 220, ease: 'Back.easeOut' }); }
    const bob = Math.sin(time / 180) > 0 ? -1 : 0;
    this.hint
      .setVisible(this.nearby !== null)
      .setPosition(Math.round(this.player.x), Math.round(this.player.y) - 52 + bob);

    if (interact && this.nearby) {
      this.player.halt();
      if (this.nearby.action && this.nearby.lines.length === 0) { sound.sfx('select'); this.nearby.action(); }
      else this.dialog.open(this.nearby.who, this.nearby.lines);
    }
  }

  private findNearby(): Interactable | null {
    const look = this.player.lookPoint();
    let best: Interactable | null = null;
    let bestD = INTERACT_RANGE;
    for (const it of this.interactables) {
      const d = Math.min(
        Phaser.Math.Distance.Between(look.x, look.y, it.at.x, it.at.y),
        Phaser.Math.Distance.Between(this.player.x, this.player.y - 4, it.at.x, it.at.y) + 6,
      );
      if (d < bestD) { bestD = d; best = it; }
    }
    return best;
  }
}

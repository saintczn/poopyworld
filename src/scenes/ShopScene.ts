import Phaser from 'phaser';
import { WorldScene, type Arrival } from './WorldScene';
import { Ambient, type LightSpot } from '../world/ambient';
import { paintHome, type HomeSpec } from '../world/homeRoom';
import { FURNITURE_BY_KEY } from '../content/furniture';
import { texOf } from '../world/decorator';
import { sprites } from '../assets';
import { SHOPS, PEN_PALS, loadPost, savePost, type ShopDef } from '../content/shops';
import { buildings } from '../content/heartwood';
import { coins, spend, earn } from '../content/coins';
import { askChoice, askText } from '../ui/memories';
import { loadCatches, POND_FISH } from '../content/fish';
import { loadMystery } from '../content/mystery';
import { loadBali } from '../content/bali';
import { loadBrasil } from '../content/brasil';
import { isBirthday, loadBirthday, saveBirthday, STEPS } from '../content/birthday';
import { dayKey } from '../content/letters';
import { sound } from '../audio/sound';
import { cafeJob } from '../world/cafeJob';
import type { Look } from '../characters/look';

const MAP = { w: 512, h: 416 };
const ROOM = { x: 32, y: 128, w: 448, h: 240 };
const WALL_TOP = 32;
const DOOR = { x: 256, w: 64 };

/** The inside of a shop in Heartwood: a counter, a shopkeeper and something to do. */
export class ShopScene extends WorldScene {
  private shop: ShopDef;
  private ambient!: Ambient;

  constructor(id: string) {
    super(SHOPS[id].scene);
    this.shop = SHOPS[id];
  }

  protected build(): Arrival {
    const s = this.shop;
    this.physics.world.setBounds(0, 0, MAP.w, MAP.h);
    this.cameras.main.setBackgroundColor('#1c120d').setBounds(0, -10, MAP.w, MAP.h + 10);
    const spec: HomeSpec = { key: `shop-${s.id}`, map: MAP, room: ROOM, wallTop: WALL_TOP, door: DOOR, zones: [{ id: 'z', name: s.name, x: ROOM.x, w: ROOM.w, wall: s.wall, floor: s.floor }] };
    paintHome(this, spec, { z: { wall: s.wall, floor: s.floor } });
    this.walls();

    for (const d of [...s.decor, ...s.wallDecor]) this.decor(d, s.wallDecor.includes(d));
    const lights: LightSpot[] = [{ x: 256, y: 240, size: 260, always: 0.15 }, { x: 140, y: 90, size: 120, colour: 0xfff1c8 }, { x: 380, y: 90, size: 120, colour: 0xfff1c8 }];

    // the shopkeeper
    const k = s.keeper;
    void this.addNPC(k.look as unknown as Look, k.x, k.y, 'down');
    this.solid(k.x - 8, k.y - 6, 16, 8);
    const keeperAt = k.y < 200 ? { x: k.x, y: 214 } : { x: k.x, y: k.y + 8 };
    this.interactables.push({ id: 'keeper', at: keeperAt, who: k.name, lines: [], action: () => this.talkToKeeper() });

    if (s.id === 'museum') this.museum();
    if (s.id === 'cafe') this.cafeSeats();
    this.birthdayPresent();

    this.ambient = new Ambient(this, MAP, lights, [], undefined, true);
    return { x: DOOR.x, y: ROOM.y + ROOM.h - 18, facing: 'up' };
  }

  private decor(d: { key: string; x: number; y: number; solid?: [number, number]; flip?: boolean; z?: number }, wall: boolean) {
    const def = FURNITURE_BY_KEY[d.key];
    let img: Phaser.GameObjects.Image;
    if (def) { const [tex, frame] = texOf(def); img = this.add.image(d.x, d.y, tex, frame).setOrigin(0.5, 1); }
    else if (sprites[d.key]) img = this.add.image(d.x, d.y, sprites[d.key][0], d.key).setOrigin(0.5, 1);
    else img = this.add.image(d.x, d.y, d.key).setOrigin(0.5, 1);
    img.setFlipX(!!d.flip);
    const floor = def?.floor || d.key.startsWith('rug') || d.key === 'bathmat';
    img.setDepth(wall ? 60 : floor ? -500 + d.y / 1000 : d.z ?? d.y);
    if (d.solid) this.solid(d.x - d.solid[0] / 2, d.y - d.solid[1], d.solid[0], d.solid[1]);
    return img;
  }

  private walls() {
    const g = this.add.graphics().setDepth(5000);
    const band = (x: number, y: number, w: number, h: number) => {
      g.fillStyle(0x3a2a24); g.fillRect(x - 2, y - 2, w + 4, h + 4);
      g.fillStyle(0xe9e2cc); g.fillRect(x, y, w, h);
      g.fillStyle(0xfdf8ea); g.fillRect(x, y, w, 2);
    };
    const L = ROOM.x - 16, R = ROOM.x + ROOM.w, B = ROOM.y + ROOM.h;
    band(L, WALL_TOP - 16, ROOM.w + 32, 16);
    band(L, WALL_TOP - 16, 16, B + 16 - (WALL_TOP - 16));
    band(R, WALL_TOP - 16, 16, B + 16 - (WALL_TOP - 16));
    band(L, B, DOOR.x - DOOR.w / 2 - L, 16);
    band(DOOR.x + DOOR.w / 2, B, R + 16 - (DOOR.x + DOOR.w / 2), 16);
    this.solid(0, 0, MAP.w, ROOM.y + 8);
    this.solid(0, 0, ROOM.x + 4, MAP.h);
    this.solid(ROOM.x + ROOM.w - 4, 0, MAP.w, MAP.h);
    this.solid(0, B + 2, DOOR.x - DOOR.w / 2, MAP.h);
    this.solid(DOOR.x + DOOR.w / 2, B + 2, MAP.w, MAP.h);
  }

  // ---------- talking and buying ----------

  private talkToKeeper() {
    const s = this.shop;
    if (this.presentHere()) { this.givePresent(); return; }
    if (s.id === 'post') { this.say(s.keeper.name, s.keeper.hello, () => this.postcard()); return; }
    if (s.id === 'fishshop') { this.say(s.keeper.name, s.keeper.hello, () => this.showCatches()); return; }
    if (s.id === 'shop') { this.say(s.keeper.name, s.keeper.hello, () => this.buyMenu(true)); return; }
    if (s.id === 'cafe') {
      this.say(s.keeper.name, s.keeper.hello, () => askChoice('Café Heartwood', 'Wat wil je doen?', ['Iets bestellen', 'Bijbaantje: meehelpen achter de bar (muntjes verdienen)'], (i) => {
        if (i === 0) this.buyMenu(false);
        if (i === 1) this.say('Barista Noor', ['"Echt? Je redt me! Het is druk vandaag."', '"De bestellingen komen bovenaan. Druk 1 voor koffie, 2 voor taart, 3 voor bitterballen. Hoe sneller, hoe meer fooi!"'], () => cafeJob(this, (total, served) => {
          earn(total, 'bijbaantje');
          this.say('Barista Noor', served >= 12 ? ['"Wauw. Jij bent sneller dan ik. Wil je hier niet komen werken?"', '"Kom morgen gerust weer helpen!"'] : ['"Dank je wel! Kom gerust nog eens helpen, er is altijd werk."']);
        }));
      }));
      return;
    }
    if (s.menu) { this.say(s.keeper.name, s.keeper.hello, () => this.buyMenu(false)); return; }
    this.say(s.keeper.name, s.keeper.hello);
  }

  private buyMenu(scratch: boolean) {
    const m = this.shop.menu!;
    const items = m.items.map((i) => `${i.name}  (● ${i.price})`);
    if (scratch) items.push('Kraslot  (● 25)');
    askChoice(m.title, `Je hebt ● ${coins()} muntjes.`, items, (i) => {
      if (i < 0) return;
      if (scratch && i === m.items.length) { this.scratchCard(); return; }
      const it = m.items[i];
      if (!spend(it.price)) { sound.sfx('error'); this.say(this.shop.keeper.name, ['"Oei, daar heb je net niet genoeg muntjes voor."']); return; }
      sound.sfx('coin');
      this.say(this.shop.name, it.lines);
    });
  }

  /** A scratch card: most are a small win or nothing, now and then a big one. */
  private scratchCard() {
    if (!spend(25)) { sound.sfx('error'); this.say('Meneer Kok', ['"Een kraslot kost 25 muntjes, hoor."']); return; }
    const r = Math.random();
    const win = r < 0.04 ? 500 : r < 0.15 ? 100 : r < 0.4 ? 40 : r < 0.6 ? 25 : 0;
    sound.sfx('page');
    this.time.delayedCall(400, () => {
      if (win) { earn(win, 'kraslot'); sound.sfx(win >= 100 ? 'fanfare' : 'coin'); }
      this.say('Kraslot', win >= 500 ? ['Je krast... en krast... DRIE GOUDEN BITTERBALLEN! 500 muntjes!', 'Meneer Kok laat van schrik zijn snor bijna vallen.']
        : win ? [`Je krast drie dezelfde plaatjes. ${win} muntjes!`] : [pick(['Niks. Alleen een plaatje van een aardbei. Hoe toepasselijk.', 'Helaas. Een kokosnoot, een schildpad en een bitterbal. Net niet.', 'Niets. Meneer Kok: "Volgende keer beter!"'])]);
    });
  }

  /** Write a postcard to someone; their reply arrives in the villa mailbox the next day. */
  private postcard() {
    askChoice('Een kaartje sturen', 'Naar wie stuur je een kaartje? (10 muntjes voor de postzegel)', PEN_PALS.map((p) => p.name), (i) => {
      if (i < 0) return;
      askText({ title: `Kaartje aan ${PEN_PALS[i].name}`, text: 'Wat schrijf je?', placeholder: 'Lieve ...', ok: 'Versturen', max: 300 }, (t) => {
        if (!t.trim()) return;
        if (!spend(10)) { sound.sfx('error'); this.say('Postbode Wim', ['"Je hebt 10 muntjes nodig voor de postzegel."']); return; }
        const all = loadPost(); all.push({ to: i, text: t.trim(), sent: dayKey() }); savePost(all);
        sound.sfx('page');
        this.say('Postbode Wim', [`"Komt goed! Je kaartje aan ${PEN_PALS[i].name} gaat vandaag nog weg."`, '"Morgen ligt het antwoord in jullie brievenbus. Iedereen schrijft altijd terug."']);
      });
    });
  }

  /** Henk pays for every new kind of fish you have caught. */
  private showCatches() {
    const key = 'poopyworld.fishpaid.v1';
    let paid: string[] = [];
    try { paid = JSON.parse(localStorage.getItem(key) ?? '[]'); } catch { /* none */ }
    const caught = Object.keys(loadCatches()).filter((n) => !paid.includes(n));
    if (!caught.length) {
      const total = Object.keys(loadCatches()).length;
      this.say('Visboer Henk', total ? [`"Je hebt ${total} van de ${POND_FISH.length} soorten laten zien. Vang er nog meer in jullie vijver!"`, pick(['"Tip: de regenboogkoi bijt het liefst als je heel geduldig bent."', '"Tip: Gerrit is een soort op zich. Vraag me niet hoe."', '"Tip: een oude laars telt ook. Dat zijn de regels."'])]
        : ['"Nog niks gevangen? Er staat een hengel bij jullie vijver. Kom terug als je iets hebt!"']);
      return;
    }
    const reward = caught.length * 50;
    earn(reward, 'vangsten');
    try { localStorage.setItem(key, JSON.stringify([...paid, ...caught])); } catch { /* fine */ }
    sound.sfx('coin');
    this.say('Visboer Henk', [`"Kijk eens aan! ${caught.join(', ')}. Prachtig."`, `"Hier, ${reward} muntjes. Voor elke nieuwe soort 50."`]);
  }

  private cafeSeats() {
    for (const [x, y] of [[92, 280], [148, 280], [212, 320], [268, 320], [352, 290], [408, 290]] as Array<[number, number]>) {
      this.interactables.push({ id: `seat-${x}`, at: { x, y: y + 12 }, who: 'Stoel', lines: [], action: () => {
        this.player.setPosition(x, y + 2); this.player.face('down');
        this.say('Café Heartwood', [pick(['Je gaat lekker zitten. Het ruikt naar koffie en appeltaart.', 'Aan het tafeltje naast je zit iemand een boek te lezen over een oud internaat.', 'Je kijkt naar buiten. Heartwood is mooi vandaag.'])]);
      } });
    }
  }

  // ---------- the museum shows what you found ----------

  private museum() {
    const m = loadMystery(), b = loadBali(), br = loadBrasil();
    const fish = loadCatches();
    const nFish = Object.keys(fish).length;
    const cases: Array<{ x: number; y: number; title: string; show: () => string[]; img?: string; has: boolean }> = [
      { x: 104, y: 210, title: 'De vijvervissen', img: 'fish-icon', has: nFish > 0, show: () => nFish ? [`${nFish} van de ${POND_FISH.length} soorten uit de vijver bij de villa.`, `Op de bordjes: ${Object.keys(fish).join(', ')}.`] : ['Leeg. "Hier komen de vissen uit jullie vijver."'] },
      { x: 200, y: 210, title: 'De amuletten van Hollowmere', img: 'eg-seal-scarab', has: !!m.seal1, show: () => {
        const n = [m.seal1, m.seal2, m.seal3, m.seal4].filter(Boolean).length;
        return n ? [`${n} van de 4 gouden amuletten, uitgeleend door Internaat Hollowmere.`, m.finale ? 'Op het bordje: "Ze brachten een ster terug naar de hemel."' : 'Er zijn nog lege plekjes.'] : ['Een lege vitrine met vier kleine kussentjes. "Gereserveerd voor Odile Hollow."'];
      } },
      { x: 312, y: 210, title: 'Bali', img: 'bali-turtle', has: !!b.visited, show: () => b.visited ? [`Een schelp, een surfplankje en een foto van ${b.turtles ?? 0} babyschildpadjes op weg naar zee.`, 'En een klein bordje: "Monument voor een stoep. Niet vragen."'] : ['Leeg. "Binnenkort: iets van een tropisch eiland."'] },
      { x: 408, y: 210, title: 'Brazilië', img: 'br-flag', has: !!br.visited, show: () => br.photo ? ['Een ingelijste familiefoto van Copacabana. Gilly staat er twee keer op. Niemand weet hoe.'] : br.visited ? ['Een voetbal, een kokosnoot en een lege fotolijst.'] : ['Leeg. "Binnenkort: iets uit Brazilië."'] },
    ];
    for (const c of cases) {
      const g = this.add.graphics().setDepth(c.y);
      g.fillStyle(0x3a2418); g.fillRect(c.x - 24, c.y - 40, 48, 40);
      g.fillStyle(0x6a4428); g.fillRect(c.x - 22, c.y - 16, 44, 14);
      g.fillStyle(0xbfe0f0, 0.45); g.fillRect(c.x - 22, c.y - 38, 44, 22);
      g.fillStyle(0xffffff, 0.6); g.fillRect(c.x - 20, c.y - 36, 3, 18);
      if (c.has && c.img && this.textures.exists(c.img)) {
        const im = this.add.image(c.x, c.y - 26, c.img, this.textures.get(c.img).frameTotal > 2 ? 0 : undefined).setDepth(c.y + 1);
        im.setScale(Math.min(1, 26 / im.width, 20 / im.height));
      }
      this.solid(c.x - 24, c.y - 12, 48, 12);
      this.interactables.push({ id: `case-${c.x}`, at: { x: c.x, y: c.y + 12 }, who: c.title, lines: [], action: () => this.say(c.title, c.show()) });
    }
  }

  // ---------- 19 December ----------

  private presentHere() {
    if (!isBirthday()) return false;
    const bd = loadBirthday();
    return !!bd.letter && STEPS[bd.step]?.scene === this.scene.key;
  }

  private birthdayPresent() {
    if (!this.presentHere()) return;
    const k = this.shop.keeper;
    const box = this.add.image(k.x + 30, k.y + 30, 'home-gifts').setScale(0.6).setDepth(k.y + 40);
    this.tweens.add({ targets: box, y: box.y - 4, duration: 500, yoyo: true, repeat: -1 });
    const glow = this.add.image(box.x, box.y - 6, 'glow').setScale(0.5).setTint(0xffd0e0).setBlendMode(Phaser.BlendModes.ADD).setDepth(90010);
    this.tweens.add({ targets: glow, alpha: 0.3, duration: 600, yoyo: true, repeat: -1 });
    box.setName('bday-box'); glow.setName('bday-glow');
  }

  private givePresent() {
    const bd = loadBirthday();
    const step = STEPS[bd.step];
    this.say(step.who, step.find, () => {
      bd.step++;
      saveBirthday(bd);
      const gifts = [() => earn(250, 'cadeautje'), () => undefined, () => earn(500, 'cadeautje'), () => earn(300, 'cadeautje')];
      gifts[bd.step - 1]?.();
      this.registry.set('crown', true);
      (this.children.getByName('bday-box') as Phaser.GameObjects.Image | null)?.destroy();
      (this.children.getByName('bday-glow') as Phaser.GameObjects.Image | null)?.destroy();
      sound.sfx('heart');
      this.banner(`Cadeautje ${bd.step} van 4`, step.gift, '#ffc8dc');
    });
  }

  protected tick(time: number) {
    this.ambient.update(time);
    const p = this.player;
    if (this.registry.get('started') && p && p.y > ROOM.y + ROOM.h + 10) {
      const b = buildings.find((x) => x.id === this.shop.id)!;
      this.travel('village', { x: b.door.x, y: b.door.y + 26, facing: 'down' });
    }
  }
}

function pick<T>(a: T[]) { return a[Math.floor(Math.random() * a.length)]; }

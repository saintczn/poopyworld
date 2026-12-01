/**
 * Bijbaantje in Café Heartwood: orders pop up, serve them with 1 (koffie), 2 (taart) or 3 (bitterballen)
 * before the guest runs out of patience. Earnings and tips are paid out at the end.
 */
import Phaser from 'phaser';
import { sound } from '../audio/sound';

const FONT = '"Pixelify Sans", "Courier New", monospace';
const ITEMS = ['koffie', 'taart', 'bitterballen'] as const;
const GUESTS = ['Gilly', 'Daan', 'Lotte', 'Henk', 'Bram', 'Meneer Kok', 'Saar', 'Buurman Mol', 'Yara', 'Mies', 'Ravi', 'Wim'];
const LENGTH = 45000;

function icons(scene: Phaser.Scene) {
  if (scene.textures.exists('job-koffie')) return;
  const make = (key: string, draw: (g: Phaser.GameObjects.Graphics) => void) => { const g = scene.make.graphics({}, false); draw(g); g.generateTexture(key, 24, 24); g.destroy(); };
  make('job-koffie', (g) => {
    g.fillStyle(0x3a2418); g.fillRect(4, 8, 14, 13); g.fillRect(17, 11, 5, 6);
    g.fillStyle(0xffffff); g.fillRect(5, 9, 12, 11); g.fillStyle(0x3a2418); g.fillRect(18, 12, 3, 4);
    g.fillStyle(0x8a5a30); g.fillRect(6, 10, 10, 3); g.fillStyle(0xf4e8cc); g.fillRect(9, 10, 4, 2);
    g.fillStyle(0xd8d8d8); g.fillRect(2, 21, 18, 2);
    g.fillStyle(0xffffff, 0.7); g.fillRect(8, 2, 1, 4); g.fillRect(12, 1, 1, 5);
  });
  make('job-taart', (g) => {
    g.fillStyle(0x3a2418); g.fillTriangle(2, 20, 22, 20, 22, 6);
    g.fillStyle(0xf8d8a0); g.fillTriangle(4, 19, 21, 19, 21, 8);
    g.fillStyle(0xffffff); g.fillRect(14, 5, 8, 4);
    g.fillStyle(0xe84a6a); g.fillRect(18, 2, 3, 3);
    g.fillStyle(0xc88850); g.fillRect(8, 15, 13, 2);
  });
  make('job-bitterballen', (g) => {
    for (const [x, y] of [[7, 14], [15, 14], [11, 8]] as Array<[number, number]>) { g.fillStyle(0x3a2418); g.fillCircle(x, y, 5); g.fillStyle(0xb06a2a); g.fillCircle(x, y, 4); g.fillStyle(0xe0a050); g.fillCircle(x - 1, y - 1, 1.5); }
    g.fillStyle(0xf8d040); g.fillRect(18, 4, 4, 4);
    g.fillStyle(0xffffff); g.fillRect(1, 19, 22, 3);
  });
}

type Order = { item: number; guest: string; card: Phaser.GameObjects.Container; bar: Phaser.GameObjects.Rectangle; left: number; max: number };

export function cafeJob(scene: Phaser.Scene, done: (earned: number, served: number, missed: number) => void) {
  icons(scene);
  const cam = scene.cameras.main;
  const W = cam.width, H = cam.height;
  const layer: Phaser.GameObjects.GameObject[] = [];
  const add = <T extends Phaser.GameObjects.GameObject>(o: T) => { layer.push(o); (o as unknown as Phaser.GameObjects.Components.ScrollFactor).setScrollFactor?.(0); (o as unknown as Phaser.GameObjects.Components.Depth).setDepth?.(320000); return o; };
  const hud = document.getElementById('hud');
  if (hud) hud.hidden = true;
  scene.registry.set('started', false);

  add(scene.add.rectangle(0, 0, W, H, 0x1a0e08, 0.55).setOrigin(0));
  add(scene.add.text(W / 2, 20, 'Bijbaantje in het café', { fontFamily: FONT, fontSize: '16px', color: '#ffe7a8', stroke: '#2a1a14', strokeThickness: 4 }).setOrigin(0.5).setResolution(2));
  const info = add(scene.add.text(W / 2, 42, '', { fontFamily: FONT, fontSize: '11px', color: '#fff4dc' }).setOrigin(0.5).setResolution(2));
  const money = add(scene.add.text(W - 14, 20, '● 0', { fontFamily: FONT, fontSize: '14px', color: '#ffd23a', stroke: '#2a1a14', strokeThickness: 4 }).setOrigin(1, 0.5).setResolution(2));
  const clock = add(scene.add.text(14, 20, '45', { fontFamily: FONT, fontSize: '14px', color: '#fff4dc', stroke: '#2a1a14', strokeThickness: 4 }).setOrigin(0, 0.5).setResolution(2));

  // the three buttons at the bottom (also clickable / tappable)
  ITEMS.forEach((it, i) => {
    const x = W / 2 + (i - 1) * 128, y = H - 46;
    const bg = add(scene.add.rectangle(x, y, 116, 52, 0xf4e8cc).setStrokeStyle(3, 0x6a4428).setInteractive({ useHandCursor: true }));
    add(scene.add.image(x - 30, y, `job-${it}`).setScale(1.4));
    add(scene.add.text(x + 18, y - 8, String(i + 1), { fontFamily: FONT, fontSize: '16px', color: '#6a4428' }).setOrigin(0.5).setResolution(2));
    add(scene.add.text(x + 18, y + 10, it, { fontFamily: FONT, fontSize: '9px', color: '#3a2418' }).setOrigin(0.5).setResolution(2));
    bg.on('pointerdown', () => serve(i));
  });

  const orders: Order[] = [];
  let earned = 0, served = 0, missed = 0, elapsed = 0, spawnIn = 600, over = false;
  const slots = 4;
  const slotX = (k: number) => W / 2 + (k - (slots - 1) / 2) * 140;

  const layout = () => orders.forEach((o, k) => scene.tweens.add({ targets: o.card, x: slotX(k), duration: 200 }));

  const spawn = () => {
    if (orders.length >= slots) return;
    const item = Phaser.Math.Between(0, 2);
    const guest = Phaser.Utils.Array.GetRandom(GUESTS);
    const max = Math.max(3200, 7000 - elapsed / 12);
    const box = scene.add.rectangle(0, 0, 122, 96, 0xfffaf0).setStrokeStyle(3, 0x6a4428);
    const name = scene.add.text(0, -36, guest, { fontFamily: FONT, fontSize: '11px', color: '#6a4428' }).setOrigin(0.5).setResolution(2);
    const icon = scene.add.image(0, -4, `job-${ITEMS[item]}`).setScale(2);
    const key = scene.add.text(0, 24, `toets ${item + 1}`, { fontFamily: FONT, fontSize: '10px', color: '#3a2418' }).setOrigin(0.5).setResolution(2);
    const barBg = scene.add.rectangle(0, 38, 100, 6, 0xd8c8a8);
    const bar = scene.add.rectangle(-50, 38, 100, 6, 0x5ab05a).setOrigin(0, 0.5);
    const card = scene.add.container(slotX(orders.length), 130, [box, name, icon, key, barBg, bar]).setScrollFactor(0).setDepth(320001).setScale(0);
    scene.tweens.add({ targets: card, scale: 1, duration: 220, ease: 'Back.easeOut' });
    orders.push({ item, guest, card, bar, left: max, max });
    layer.push(card);
    sound.sfx('blip');
  };

  const pop = (o: Order, good: boolean, text: string) => {
    const t = scene.add.text(o.card.x, o.card.y - 60, text, { fontFamily: FONT, fontSize: '13px', color: good ? '#9ee06a' : '#ff8080', stroke: '#2a1a14', strokeThickness: 4 }).setOrigin(0.5).setScrollFactor(0).setDepth(320002).setResolution(2);
    scene.tweens.add({ targets: t, y: t.y - 20, alpha: 0, duration: 900, onComplete: () => t.destroy() });
    scene.tweens.add({ targets: o.card, scale: 0, alpha: 0, duration: 200, onComplete: () => o.card.destroy() });
  };

  function serve(i: number) {
    if (over || !orders.length) return;
    // serve the guest who has waited the longest for this item; else it is a mistake
    const o = orders.filter((x) => x.item === i).sort((a, b) => a.left - b.left)[0];
    if (!o) { sound.sfx('error'); info.setText(`Niemand heeft ${ITEMS[i]} besteld!`); earned = Math.max(0, earned - 2); money.setText(`● ${earned}`); return; }
    orders.splice(orders.indexOf(o), 1);
    const tip = Math.round(6 * (o.left / o.max));
    earned += 8 + tip; served++;
    money.setText(`● ${earned}`);
    sound.sfx('coin');
    pop(o, true, tip >= 4 ? `+${8 + tip} fooi!` : `+${8 + tip}`);
    layout();
  }

  const kb = scene.input.keyboard!;
  const k1 = () => serve(0), k2 = () => serve(1), k3 = () => serve(2);
  kb.on('keydown-ONE', k1); kb.on('keydown-TWO', k2); kb.on('keydown-THREE', k3);
  kb.on('keydown-NUMPAD_ONE', k1); kb.on('keydown-NUMPAD_TWO', k2); kb.on('keydown-NUMPAD_THREE', k3);
  info.setText('Serveer de bestellingen voordat het geduld op is. Snel = fooi!');

  const tick = scene.time.addEvent({ delay: 50, loop: true, callback: () => {
    if (over) return;
    elapsed += 50;
    clock.setText(String(Math.max(0, Math.ceil((LENGTH - elapsed) / 1000))));
    spawnIn -= 50;
    if (spawnIn <= 0) { spawn(); spawnIn = Phaser.Math.Between(900, Math.max(1100, 2200 - elapsed / 30)); }
    for (const o of [...orders]) {
      o.left -= 50;
      o.bar.width = 100 * Math.max(0, o.left / o.max);
      o.bar.setFillStyle(o.left / o.max > 0.5 ? 0x5ab05a : o.left / o.max > 0.25 ? 0xf8c840 : 0xe84a4a);
      if (o.left <= 0) {
        orders.splice(orders.indexOf(o), 1); missed++;
        sound.sfx('error');
        pop(o, false, `${o.guest} loopt boos weg!`);
        layout();
      }
    }
    if (elapsed >= LENGTH) end();
  } });

  function end() {
    over = true;
    tick.remove();
    kb.off('keydown-ONE', k1); kb.off('keydown-TWO', k2); kb.off('keydown-THREE', k3);
    kb.off('keydown-NUMPAD_ONE', k1); kb.off('keydown-NUMPAD_TWO', k2); kb.off('keydown-NUMPAD_THREE', k3);
    for (const o of orders) o.card.destroy();
    const bonus = missed === 0 && served >= 10 ? 50 : 0;
    const total = earned + bonus;
    sound.sfx('fanfare');
    const card = add(scene.add.text(W / 2, H / 2, `Dienst erop!\n\n${served} bestellingen geserveerd, ${missed} boze klanten\n${bonus ? 'Perfecte dienst: +50 bonus!\n' : ''}\nVerdiend: ● ${total}`, {
      fontFamily: FONT, fontSize: '14px', color: '#3a2418', backgroundColor: '#f4e8cc', align: 'center', padding: { x: 18, y: 12 },
    }).setOrigin(0.5).setResolution(2));
    void card;
    scene.time.delayedCall(2600, () => {
      layer.forEach((o) => o.destroy());
      if (hud) hud.hidden = false;
      scene.registry.set('started', true);
      done(total, served, missed);
    });
  }
}

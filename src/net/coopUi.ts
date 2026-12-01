/**
 * The "Samen spelen" menu, the little badge in the corner, messages, and challenges (duels).
 */
import type Phaser from 'phaser';
import { coop } from './coop';
import { askChoice, askText } from '../ui/memories';
import { sound } from '../audio/sound';

export const DUELS: Array<{ key: string; title: string; ok?: () => boolean }> = [
  { key: 'bowling-game', title: 'Bowlen (samen op één baan)', ok: () => { try { return localStorage.getItem('poopyworld.bowlbuilt.v1') === '1'; } catch { return false; } } },
  { key: 'bitterbal-rush', title: 'Bitterbal Rush' },
  { key: 'goat-mayhem', title: 'Geitenchaos' },
  { key: 'slippery-panic', title: 'Gladde Paniek' },
  { key: 'strawberry-escape', title: 'Aardbeien Ontsnapping' },
  { key: 'surf', title: 'Surfen' },
  { key: 'penalty', title: "Penalty's" },
];
const titleOf = (k: string) => DUELS.find((d) => d.key === k)?.title ?? k;

type WorldLike = Phaser.Scene & {
  startGame(key: string, data?: object): void;
  goTo(scene: string, arrive: { x: number; y: number; facing?: 'up' | 'down' | 'left' | 'right' }): void;
  sayFromOutside(text: string): void;
  playerSpot(): { x: number; y: number; facing: string };
};

let game: Phaser.Game;

/** The walkable place you are in right now (not a mini-game, not the title). */
function world(): WorldLike | null {
  const s = game.scene.getScenes(true).find((sc) => typeof (sc as Partial<WorldLike>).startGame === 'function');
  return (s as WorldLike) ?? null;
}
const free = () => !!world() && game.registry.get('started') && !document.getElementById('choice') && !document.getElementById('memo');

// ---------- toast + badge ----------

export function toast(text: string, ms = 3200) {
  let t = document.getElementById('coop-toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'coop-toast';
    t.className = 'panel';
    document.body.appendChild(t);
  }
  t.textContent = text;
  t.hidden = false;
  t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
  window.clearTimeout(Number(t.dataset.timer));
  t.dataset.timer = String(window.setTimeout(() => { t!.hidden = true; }, ms));
}

function badge() {
  const b = document.getElementById('coop-btn');
  if (!b) return;
  const dot = '<span class="coop-dot"></span>';
  if (coop.state === 'connected') b.innerHTML = `${dot}Samen met ${esc(coop.partner?.name ?? '')}`;
  else if (coop.state === 'hosting') b.innerHTML = `Code: <b>${esc(coop.code)}</b>`;
  else if (coop.state === 'joining') b.textContent = 'Verbinden…';
  else b.textContent = 'Samen spelen';
  b.classList.toggle('on', coop.state === 'connected');
}
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

// ---------- the menu ----------

export function openCoopMenu() {
  if (!game.registry.get('started') && coop.state !== 'connected') {
    // also allowed from the pause menu, which has just closed
  }
  sound.sfx('select');
  if (coop.state === 'off') {
    askChoice('Samen spelen', 'Speel samen, elk op je eigen apparaat. Eén van jullie maakt een code, de ander typt die in. Jullie delen dan ook de muntjes, het huis en de bowlingbaan.',
      ['Code maken', 'Code invoeren'], (i) => {
        if (i === 0) { coop.host(); waitCard(); }
        if (i === 1) enterCode();
      });
  } else if (coop.state === 'hosting') {
    waitCard();
  } else if (coop.state === 'joining') {
    askChoice('Verbinden…', `Bezig met verbinden met ${coop.code}.`, ['Stoppen'], (i) => { if (i === 0) coop.leave(); });
  } else partnerMenu();
}

function waitCard() {
  askChoice('Jouw code', `Geef deze code aan je partner: ${coop.code}\n\nOp het andere apparaat: Samen spelen → Code invoeren. Je kunt gewoon verder spelen terwijl je wacht.`,
    ['Verder spelen', 'Stoppen met wachten'], (i) => { off(); if (i === 1) coop.leave(); });
  // closes by itself once the partner is in
  const off = coop.on('state', () => {
    if (coop.state === 'hosting') return;
    off();
    const box = document.getElementById('choice');
    if (box?.querySelector('h3')?.textContent === 'Jouw code') box.querySelector<HTMLButtonElement>('button')?.click();
  });
}

function enterCode() {
  askText({ title: 'Code invoeren', text: 'Typ de code die op het andere apparaat staat (bijvoorbeeld KROKI-42).', placeholder: coop.lastCode() || 'KROKI-42', ok: 'Verbinden', max: 14 }, (code) => {
    if (code) { coop.join(code); toast(`Verbinden met ${code.toUpperCase()}…`); }
  });
}

/** What you can do with your partner (also when you walk up to them and press E). */
export function partnerMenu() {
  const name = coop.partner?.name ?? 'je partner';
  const w = coop.where;
  const there = !!w && !!game.scene.getScene(w.s) && typeof (game.scene.getScene(w.s) as Partial<WorldLike>).startGame === 'function';
  const opts: Array<[string, () => void]> = [];
  if (there && world()?.scene.key !== w!.s) opts.push([`Naar ${name} toe`, () => world()?.goTo(w!.s, { x: w!.x, y: w!.y + 22, facing: 'up' })]);
  opts.push(['Bericht sturen', () => chat()]);
  opts.push(['Uitdagen voor een spelletje', () => challenge()]);
  opts.push(['Verbinding verbreken', () => coop.leave()]);
  const where = w ? (there ? 'is in de wereld.' : 'is een spelletje aan het spelen.') : 'is verbonden.';
  askChoice(`Samen met ${name}`, `${name} ${where} Jullie delen de muntjes, het huis en de bowlingbaan.`, opts.map((o) => o[0]), (i) => { if (i >= 0) opts[i][1](); });
}

export function chat() {
  if (!coop.connected) return;
  askText({ title: `Bericht aan ${coop.partner?.name ?? ''}`, text: 'Verschijnt in een tekstwolkje boven je hoofd.', placeholder: 'Hoi schat!', ok: 'Sturen', max: 80 }, (text) => {
    if (!text) return;
    coop.send({ t: 'chat', text });
    world()?.sayFromOutside(text);
  });
}

// ---------- duels ----------

let pending = '';
const scores = new Map<string, number>();

function challenge() {
  const list = DUELS.filter((d) => !d.ok || d.ok());
  askChoice('Uitdagen', `Kies een spelletje. ${coop.partner?.name ?? ''} krijgt een uitnodiging. Bij het bowlen gooien jullie om de beurt op dezelfde baan; bij de andere spellen spelen jullie tegelijk en wint de hoogste score.`,
    list.map((d) => d.title), (i) => {
      if (i < 0) return;
      const id = Math.random().toString(36).slice(2, 8);
      pending = id;
      coop.send({ t: 'invite', id, game: list[i].key });
      toast(`Uitnodiging voor ${list[i].title} verstuurd…`, 8000);
      setTimeout(() => { if (pending === id) { pending = ''; toast('Geen antwoord gekregen.'); } }, 30000);
    });
}

function startDuel(id: string, key: string, me: 0 | 1) {
  const w = world();
  if (!w) return;
  const vs = coop.partner?.name ?? 'Partner';
  game.registry.set('duel', { id, game: key, vs });
  const spot = w.playerSpot();
  game.registry.set('partyReturn', { scene: w.scene.key, arrive: { x: spot.x, y: spot.y, facing: spot.facing } });
  const myName = String(game.registry.get('playerName') || 'Ik');
  w.startGame(key, key === 'bowling-game' ? { duel: { id, me, names: me === 0 ? [myName, vs] : [vs, myName] } } : {});
}

/**
 * Called at the end of a mini-game. If it was a duel, sends the score and shows who won once both are in.
 * Returns true when it was a duel.
 */
export function duelScore(scene: Phaser.Scene, key: string, score: number, x = 320, y = 40) {
  const d = game.registry.get('duel') as { id: string; game: string; vs: string } | null;
  if (!d || d.game !== key) return false;
  game.registry.set('duel', null);
  coop.send({ t: 'duel-score', id: d.id, score });
  const text = scene.add.text(x, y, '', { fontFamily: '"Pixelify Sans", "Courier New", monospace', fontSize: '13px', color: '#fff4dc', backgroundColor: '#5a1a48ee', align: 'center', padding: { x: 12, y: 6 } })
    .setOrigin(0.5, 0).setResolution(2).setDepth(1000).setScrollFactor(0);
  const show = () => {
    const theirs = scores.get(d.id);
    if (theirs === undefined) { text.setText(`Duel tegen ${d.vs}: jij ${score}  ·  ${d.vs} speelt nog…`); return false; }
    const res = score > theirs ? 'JIJ WINT HET DUEL!' : score < theirs ? `${d.vs} wint het duel!` : 'Gelijkspel!';
    text.setText(`${res}\njij ${score}  ·  ${d.vs} ${theirs}`);
    tally(score > theirs ? 'won' : score < theirs ? 'lost' : 'draw');
    sound.sfx(score >= theirs ? 'fanfare' : 'pop');
    return true;
  };
  if (!show()) {
    const off = coop.on('duel-score', (m) => { if (m.id === d.id) { off(); if (text.active) show(); } });
    scene.events.once('shutdown', off);
  }
  return true;
}

function tally(k: 'won' | 'lost' | 'draw') {
  try {
    const s = JSON.parse(localStorage.getItem('poopyworld.duels.v1') ?? '{}');
    s[k] = (s[k] ?? 0) + 1;
    localStorage.setItem('poopyworld.duels.v1', JSON.stringify(s));
  } catch { /* fine */ }
}

// ---------- wiring ----------

export function setupCoop(g: Phaser.Game, me: () => { name: string; look: import('../characters/look').Look }) {
  game = g;
  coop.me = me;
  (window as unknown as { __coop: typeof coop }).__coop = coop;
  document.getElementById('coop-btn')?.addEventListener('click', () => { if (game.registry.get('started')) openCoopMenu(); });
  coop.on('state', badge);
  badge();

  coop.on('joined', ({ name }) => { sound.sfx('fanfare'); toast(`${name} speelt nu met je mee! ♥`, 4500); });
  coop.on('lost', ({ name }) => { sound.sfx('error'); toast(name ? `De verbinding met ${name} is verbroken.${coop.state === 'hosting' ? ` Code ${coop.code} staat nog open.` : ''}` : 'Verbinding verbroken.', 5000); });
  coop.on('error', ({ message }) => { sound.sfx('error'); toast(String(message), 6000); });
  coop.on('chat', (m) => { if (!world() || coop.where?.s !== world()!.scene.key) toast(`${coop.partner?.name ?? ''}: ${String(m.text ?? '')}`, 6000); else sound.sfx('blip'); });
  coop.on('partner-coins', ({ d }) => { if (Number(d) > 0) toast(`+${d} ● van ${coop.partner?.name ?? ''}`, 1800); });
  coop.on('duel-score', (m) => scores.set(String(m.id), Number(m.score)));

  coop.on('invite', (m) => {
    const id = String(m.id), key = String(m.game);
    const known = DUELS.find((d) => d.key === key);
    if (!known || !free()) { coop.send({ t: 'invite-no', id, busy: true }); return; }
    sound.sfx('heart');
    askChoice(`${coop.partner?.name ?? ''} daagt je uit!`, `Zin in een potje ${titleOf(key)}?`, ['Doe mee!', 'Nu even niet'], (i) => {
      if (i === 0 && coop.connected) { coop.send({ t: 'invite-yes', id, game: key }); startDuel(id, key, 1); }
      else coop.send({ t: 'invite-no', id });
    });
  });
  coop.on('invite-yes', (m) => {
    if (m.id !== pending) return;
    pending = '';
    if (!free()) { coop.send({ t: 'duel-cancel', id: m.id }); toast('Het spel begint zodra je klaar bent… probeer het nog eens.'); return; }
    startDuel(String(m.id), String(m.game), 0);
  });
  coop.on('invite-no', (m) => {
    if (m.id !== pending) return;
    pending = '';
    toast(m.busy ? `${coop.partner?.name ?? ''} is even ergens mee bezig.` : `${coop.partner?.name ?? ''} wil nu even niet.`);
  });
  coop.on('duel-cancel', () => { /* the other side could not start; the game simply plays solo */ game.registry.set('duel', null); toast('Duel afgebroken.'); });

  // where am I, when I am not in a walkable place (mini-games): so the partner's view knows I left
  window.setInterval(() => {
    if (!coop.connected) return;
    const active = game.scene.getScenes(true)[0];
    if (active && !world()) coop.pos(active.scene.key, 0, 0, 'down', false);
  }, 1000);
}

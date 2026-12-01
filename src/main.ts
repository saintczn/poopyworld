import Phaser from 'phaser';
import { VIEW_WIDTH, VIEW_HEIGHT } from './config';
import { BootScene } from './scenes/BootScene';
import { GardenScene } from './scenes/GardenScene';
import { HouseScene } from './scenes/HouseScene';
import { VillageScene } from './scenes/VillageScene';
import { PuckScene } from './scenes/PuckScene';
import { BitterbalRush } from './scenes/BitterbalRush';
import { ManorGrounds } from './scenes/ManorGrounds';
import { ManorScene } from './scenes/ManorScene';
import { CellarScene } from './scenes/CellarScene';
import { AtticScene } from './scenes/AtticScene';
import { ClockTowerScene } from './scenes/ClockTowerScene';
import { TunnelScene } from './scenes/TunnelScene';
import { StarChamberScene } from './scenes/StarChamberScene';
import { BaliScene } from './scenes/BaliScene';
import { CasaScene } from './scenes/CasaScene';
import { SurfScene } from './scenes/SurfScene';
import { SnowScene } from './scenes/SnowScene';
import { BrasilScene } from './scenes/BrasilScene';
import { PenaltyScene } from './scenes/PenaltyScene';
import { ParatyScene } from './scenes/ParatyScene';
import { GoatMayhem } from './scenes/party/GoatMayhem';
import { SlipperyPanic } from './scenes/party/SlipperyPanic';
import { StrawberryEscape } from './scenes/party/StrawberryEscape';
import { FlightScene } from './scenes/FlightScene';
import { MapScene } from './scenes/MapScene';
import { setupCoop } from './net/coopUi';
import { coop } from './net/coop';
import { DEFAULT_LOOK, paintLook, splitSheet, type Look } from './characters/look';
import { loadProfile, saveProfile, type Profile } from './characters/profile';
import { createCharacterAnims } from './entities/Player';
import { Creator } from './ui/creator';
import { Hub } from './ui/hub';
import { Book, markPlayedToday } from './ui/book';
import { TitleScene } from './scenes/TitleScene';
import { FeestScene } from './scenes/FeestScene';
import { UpstairsScene } from './scenes/UpstairsScene';
import { ShopScene } from './scenes/ShopScene';
import { IntroScene } from './scenes/IntroScene';
import { BowlingScene } from './scenes/BowlingScene';
import { BowlingGame } from './scenes/BowlingGame';
import { dailyAllowance, coins } from './content/coins';
import { dayKey } from './content/letters';
import { sound, songFor } from './audio/sound';
import { loadWhere } from './world/where';
import { Touch } from './ui/touch';

const $ = (id: string) => document.getElementById(id)!;
let profile: Profile | null = loadProfile();
let lookCount = 0;

/** Paints a look and registers it with the game as `look<N>`; returns the key. */
async function installLook(game: Phaser.Game, look: Look) {
  const { walk, idle } = splitSheet(await paintLook(look));
  const key = `look${lookCount++}`;
  game.textures.addSpriteSheet(`${key}-walk`, walk as unknown as HTMLImageElement, { frameWidth: 64, frameHeight: 64 });
  game.textures.addSpriteSheet(`${key}-idle`, idle as unknown as HTMLImageElement, { frameWidth: 64, frameHeight: 64 });
  createCharacterAnims(game.scene.getScene('boot'), key);
  return key;
}

async function startGame() {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: VIEW_WIDTH,
    height: VIEW_HEIGHT,
    pixelArt: true,
    roundPixels: true,
    backgroundColor: '#2d4a2b',
    physics: { default: 'arcade', arcade: { debug: false } },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [BootScene, IntroScene, TitleScene, GardenScene, FeestScene, UpstairsScene, BowlingScene, BowlingGame, ...['cafe', 'shop', 'post', 'museum', 'fishshop'].map((id) => new ShopScene(id)), HouseScene, VillageScene, PuckScene, BitterbalRush, ManorGrounds, ManorScene, CellarScene, AtticScene, ClockTowerScene, TunnelScene, StarChamberScene, BaliScene, CasaScene, SurfScene, SnowScene, BrasilScene, PenaltyScene, ParatyScene, GoatMayhem, SlipperyPanic, StrawberryEscape, FlightScene, MapScene],
  });
  (window as unknown as { __game: Phaser.Game; __sound: typeof sound }).__game = game; // handy for testing
  (window as unknown as { __sound: typeof sound }).__sound = sound;
  // The boot scene waits for the first look before opening the garden.
  // one look at a time: painting shares canvases, so two at once could mix up who looks like whom
  let painting: Promise<unknown> = Promise.resolve();
  game.registry.set('installLook', (look: Look) => { const p = painting.then(() => installLook(game, look)); painting = p.catch(() => undefined); return p; });
  game.registry.set('firstLook', profile?.look ?? DEFAULT_LOOK);

  // Music follows the scene that starts.
  game.events.once('ready', () => {
    for (const sc of game.scene.scenes) {
      sc.events.on('create', () => { const song = songFor(sc.scene.key); if (song) sound.music(song); });
    }
  });

  const creator = new Creator();
  const start = $('start'), hud = $('hud'), startBtn = $('start-btn'), restyle = $('restyle-btn');
  if (window.matchMedia('(pointer: coarse)').matches) $('mobile-note').hidden = false;

  const showName = () => {
    const tag = $('hud-name');
    tag.textContent = profile?.name ?? '';
    tag.hidden = !profile;
  };

  start.hidden = true;
  void startBtn; void restyle;
  const refreshStart = () => {
    game.registry.set('titleInfo', { hasProfile: !!profile, canContinue: !!loadWhere(), name: profile?.name ?? '' });
    game.scene.getScene('title')?.events.emit('title-refresh');
  };
  refreshStart();

  setupCoop(game, () => ({ name: profile?.name ?? 'Ik', look: profile?.look ?? DEFAULT_LOOK }));

  const touch = new Touch();
  let quietTimer = 0;
  // the purse in the corner
  const showCoins = () => { $('hud-coins').textContent = `● ${coins().toLocaleString('nl-NL')}`; };
  window.addEventListener('coins', showCoins);
  showCoins();

  // a little toast whenever muntjes come in
  let coinTimer = 0;
  window.addEventListener('coins-earned', (e) => {
    const { n, why } = (e as CustomEvent<{ n: number; why: string }>).detail;
    if (!n || n < 0 || why === '') return;
    const t = $('bb-toast');
    t.textContent = `+${n} ● muntjes${why ? ` (${why})` : ''}`;
    t.hidden = false;
    t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
    window.clearTimeout(coinTimer);
    coinTimer = window.setTimeout(() => { t.hidden = true; }, 2200);
    sound.sfx('coin');
  });

  const play = () => {
    sound.unlock();
    dailyAllowance(dayKey());
    start.hidden = true;
    hud.hidden = false;
    touch.show(true);
    window.clearTimeout(quietTimer);
    if (!hud.classList.contains('quiet')) quietTimer = window.setTimeout(() => hud.classList.add('quiet'), 25000);
    showName();
    game.registry.set('started', true);
    game.registry.set('playerName', profile?.name ?? '');
    markPlayedToday();
    window.focus();
    game.canvas?.focus();
  };

  const inTitle = () => game.scene.isActive('title');
  /** From the title screen into the world: where you were last time, or the garden. */
  const enterWorld = () => {
    const title = game.scene.getScene('title') as TitleScene;
    if (!inTitle()) { play(); return; }
    title.leave(() => {
      const w = loadWhere();
      title.scene.start(w?.scene ?? 'garden', w ? { arrive: { x: w.x, y: w.y, facing: 'down' } } : undefined);
      play();
    });
  };
  (window as unknown as { __enter: () => void }).__enter = () => { if (profile) enterWorld(); };

  const openCreator = (fromGame: boolean, thenEnter = !fromGame) => {
    start.hidden = true;
    game.registry.set('started', false);
    touch.show(false);
    creator.open(profile, async (p) => {
      profile = p;
      saveProfile(p);
      game.registry.set('lookKey', await (game.registry.get('installLook') as (l: Look) => Promise<string>)(p.look));
      coop.sendLook();
      refreshStart();
      if (inTitle() && !thenEnter) return;
      if (inTitle()) enterWorld(); else play();
    });
    if (fromGame) hud.hidden = true;
  };
  game.events.on('title-play', () => (profile ? enterWorld() : openCreator(false, true)));
  game.events.on('title-restyle', () => openCreator(false, false));
  game.events.on('title-book', () => {
    if (!profile || book.isOpen) return;
    game.registry.set('overlay', true);
    game.input.keyboard!.enabled = false;
    sound.sfx('page');
    book.open(profile.name, () => { game.input.keyboard!.enabled = true; window.setTimeout(() => game.registry.set('overlay', false), 150); });
  });
  game.events.on('sound-toggle', () => sound.toggle());
  game.events.on('to-title', () => {
    hud.hidden = true;
    touch.show(false);
    game.registry.set('started', false);
    refreshStart();
  });

  // While typing in a text field, the game must not swallow keys like W, A, S, D, E or space.
  const isField = (t: EventTarget | null) => t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement;
  document.addEventListener('focusin', (e) => { if (isField(e.target)) game.input.keyboard!.enabled = false; });
  document.addEventListener('focusout', (e) => { if (isField(e.target) && !hub.isOpen) game.input.keyboard!.enabled = true; });

  const hub = new Hub();
  const openHub = () => {
    if (!profile || hub.isOpen || !game.registry.get('started')) return;
    game.registry.set('started', false);
    game.input.keyboard!.enabled = false;
    sound.sfx('page');
    touch.show(false);
    hub.open(profile.name, () => { game.input.keyboard!.enabled = true; play(); });
  };
  $('hub-open').addEventListener('click', openHub);
  const book = new Book();
  const openBook = () => {
    if (!profile || book.isOpen || hub.isOpen || !game.registry.get('started')) return;
    game.registry.set('started', false);
    game.input.keyboard!.enabled = false;
    sound.sfx('page');
    touch.show(false);
    book.open(profile.name, () => { game.input.keyboard!.enabled = true; play(); });
  };
  $('book-open').addEventListener('click', openBook);
  game.events.on('open-book', openBook);
  game.events.on('open-hub', openHub);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && hub.isOpen) hub.close();
  });

  game.events.on('open-creator', () => openCreator(true));
  $('sound-btn').addEventListener('click', () => { sound.unlock(); const on = sound.toggle(); $('sound-btn').classList.toggle('off', !on); });
  $('sound-btn').classList.toggle('off', sound.muted);
  $('map-open').addEventListener('click', () => game.events.emit('open-map'));
}

startGame();

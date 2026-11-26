/**
 * What happens when you use a piece of furniture: sit on the sofa, sleep in the bed, watch tv,
 * take a bath, look in the mirror (change your look), and so on.
 */
import Phaser from 'phaser';
import type { FurnitureDef, PlacedItem } from '../content/furniture';
import { sound } from '../audio/sound';
import { earn } from '../content/coins';
import { dayKey } from '../content/letters';

export type UseApi = {
  scene: Phaser.Scene;
  player: Phaser.Physics.Arcade.Sprite & { face: (d: 'up' | 'down' | 'left' | 'right') => void; halt: () => void };
  say: (who: string, lines: string[], then?: () => void) => void;
  sticker: (i: number) => void;
};

const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];

const TV = [
  'Kanaal 1: een spannende serie over een oud internaat vol geheimen, een strenge conciërge en een geheime club. Je kijkt per ongeluk vier afleveringen achter elkaar.',
  'Kanaal 2: een natuurdocumentaire over zeeschildpadden. Je moet een klein beetje huilen.',
  'Kanaal 3: een kookprogramma. Vandaag: de perfecte bitterbal. Je krijgt enorme honger.',
  'Kanaal 4: voetbal. Brazilië wint. Natuurlijk wint Brazilië.',
  'Kanaal 5: het weerbericht. Morgen: kans op aardbeien. Brrr.',
  'Kanaal 6: een realityshow over een vrouw die heel veel vissen heeft. Hé... is dat Gilly?',
  'Kanaal 7: een quiz. Vraag: "Wat betekent kalaboka?" Jij weet het antwoord meteen.',
];
const BOOKS = [
  '"Het geheim van het oude huis". Je leest één hoofdstuk en dan nog één, en dan nog één.',
  '"Schildpadden van de wereld". Er staat een foto in van een schildpad die op jouw pet lijkt.',
  '"1001 manieren om bitterballen te eten". Nummer 734 is gewaagd.',
  '"Portugees voor beginners". Les 1: cala a boca.',
  '"Reisgids Bali". Op pagina 12 is een aapje met een pijl erbij getekend: "PAS OP".',
  'Een fotoalbum vol strandfoto\'s. Je bladert er glimlachend doorheen.',
];

export function useFurniture(api: UseApi, def: FurnitureDef, item: PlacedItem) {
  const { scene, player, say } = api;
  const name = def.name.toLowerCase();
  switch (def.use) {
    case 'sit': {
      player.halt();
      player.setPosition(item.x, item.y - 2);
      player.face('down');
      sound.sfx('wood');
      say(def.name, [pick([`Je ploft neer op de ${name}. Heerlijk.`, 'Even zitten. Even helemaal niks.', `Je zakt weg in de ${name}. Hier kom je voorlopig niet meer uit.`])]);
      break;
    }
    case 'sleep': {
      player.halt();
      const cam = scene.cameras.main;
      cam.fadeOut(900, 10, 8, 20);
      sound.sfx('heart');
      cam.once('camerafadeoutcomplete', () => {
        const z = scene.add.text(cam.width / 2, cam.height / 2, 'Z z z . . .', { fontFamily: '"Pixelify Sans", monospace', fontSize: '24px', color: '#c8d8ff' }).setOrigin(0.5).setScrollFactor(0).setDepth(999999).setResolution(2);
        scene.time.delayedCall(1600, () => {
          z.destroy();
          cam.fadeIn(900, 10, 8, 20);
          const h = new Date().getHours();
          say(def.name, h >= 21 || h < 6
            ? ['Je slaapt heerlijk, onder een warm dekbed.', 'Je droomt van zee, van schildpadjes en van bitterballen.']
            : ['Een middagdutje. Precies wat je nodig had.', 'Je voelt je weer helemaal fris.']);
        });
      });
      break;
    }
    case 'tv': {
      const glow = scene.add.image(item.x, item.y - 30, 'glow').setTint(0x9ad0ff).setBlendMode(Phaser.BlendModes.ADD).setScale(1.4).setDepth(90006);
      scene.tweens.add({ targets: glow, alpha: { from: 0.3, to: 0.8 }, duration: 160, yoyo: true, repeat: 12, onComplete: () => glow.destroy() });
      say('Televisie', [pick(TV)]);
      break;
    }
    case 'bath': {
      sound.sfx('splash');
      for (let i = 0; i < 22; i++) {
        const b = scene.add.image(item.x + Phaser.Math.Between(-30, 30), item.y - 24, 'glow').setScale(0.06 + Math.random() * 0.06).setTint(0xe8f6ff).setDepth(item.y + 1).setBlendMode(Phaser.BlendModes.ADD);
        scene.tweens.add({ targets: b, y: b.y - Phaser.Math.Between(20, 60), x: b.x + Phaser.Math.Between(-10, 10), alpha: 0, duration: 1400 + i * 60, delay: i * 70, onComplete: () => b.destroy() });
      }
      say('Bad', ['Een warm bad met een berg schuim.', 'De badeend kijkt je streng aan. Hij was hier eerst.']);
      break;
    }
    case 'toilet': sound.sfx('splash'); say('Toilet', [pick(['Je trekt door. WOESJ.', 'Altijd beter dan een stoep in Bali.', 'Er ligt een tijdschrift naast. Het is van Gilly. Het gaat over vissen.'])]); break;
    case 'mirror': case 'dress':
      say(def.use === 'dress' ? 'Kledingkast' : 'Spiegel', [def.use === 'dress' ? 'Je opent de kast. Tijd voor iets nieuws?' : 'Je kijkt in de spiegel. Wat zie je er goed uit vandaag.'], () => scene.game.events.emit('open-creator'));
      break;
    case 'read': say(def.name, [`Je pakt een boek: ${pick(BOOKS)}`]); break;
    case 'cook': sound.sfx('splash'); say('Fornuis', [pick(['Je bakt een portie bitterballen. Ze zijn perfect goudbruin.', 'Je maakt pão de queijo, zoals in Brazilië. Het hele huis ruikt heerlijk.', 'Je kookt pasta. Een beetje te veel. Gilly zou trots zijn.'])]); break;
    case 'music':
      sound.music('stars');
      say('Grammofoon', ['Je zet de naald op de plaat. Een zacht oud liedje vult de kamer.']);
      break;
    case 'aquarium': {
      let pet = 'Kleintje';
      try { pet = JSON.parse(localStorage.getItem('poopyworld.pet.v1') ?? '{}').name || pet; } catch { /* fine */ }
      sound.sfx('sparkle');
      say('Aquarium', ['Het schildpadje zwemt een rondje en tikt met zijn neusje tegen het glas.', `Hij lijkt een beetje op ${pet}.`]);
      break;
    }
    case 'plush': api.sticker(1); say('Knuffelschildpad', ['Je knuffelt de schildpad. Zacht!']); break;
    case 'clock': {
      const t = new Date();
      say(def.name, [`Tik, tak. Het is ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}.`]);
      break;
    }
    case 'wash': sound.sfx('splash'); say(def.name, ['Je wast je handen. Netjes!']); break;
    case 'fridge': say('Koelkast', ['Bitterballen. Nog meer bitterballen. En helemaal achterin... aardbeien. Snel weer dicht.']); break;
    case 'tree': sound.sfx('sparkle'); say('Kerstboom', ['De lichtjes twinkelen. Onder de boom ligt een cadeautje met jouw naam erop.']); break;
    case 'chest': {
      const key = 'poopyworld.chest.v1';
      let last = '';
      try { last = localStorage.getItem(key) ?? ''; } catch { /* fine */ }
      if (last === dayKey()) { say('Schatkist', ['Leeg. Morgen misschien weer?']); break; }
      try { localStorage.setItem(key, dayKey()); } catch { /* fine */ }
      earn(50, 'schatkist');
      sound.sfx('coin');
      say('Schatkist', ['Je opent de kist... er liggen 50 muntjes in!', 'Elke dag zit er iets nieuws in.']);
      break;
    }
    case 'scarab': sound.sfx('sparkle'); say('Gouden scarabee', ['De gouden scarabee uit Hollowmere. Op de sokkel staat: "SAMEN".', 'Saar zou trots op je zijn.']); break;
    case 'sarcophagus': say('Sarcofaag', ['Je klopt op de sarcofaag. Er wordt teruggeklopt.', '...Waarschijnlijk was dat Daan. Waarschijnlijk.']); break;
    default: say(def.name, [`Een mooie ${name}.`]);
  }
}

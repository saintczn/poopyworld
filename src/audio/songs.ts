/**
 * The songs. Every token is an eighth note: a note (E5), '-' to hold, '.' for rest. Bars are split by '|'.
 * Chords: one or two per bar. Drums: one 8-character pattern per bar, cycling
 * (k kick, s snare, h hat, x kick+hat, r rim, c shaker, g gong, t clock tick).
 */
export type Song = {
  bpm: number;
  lead: 'square' | 'triangle' | 'sine' | 'bell' | 'box' | 'flute' | 'pluck';
  leadVol?: number;
  melody: string;
  counter?: string;
  counterVoice?: 'square' | 'triangle' | 'sine' | 'bell' | 'box' | 'flute' | 'pluck';
  chords: string;
  bass?: 'roots' | 'walk' | 'pump' | 'bossa' | 'drone' | 'alberti';
  pad?: boolean;
  arp?: 'box' | 'bell' | 'pluck' | 'triangle';
  drums?: string[];
  swing?: number;
  volume?: number;
};

export const SONGS: Record<string, Song> = {
  // Title: a tender little theme in G.
  title: {
    bpm: 84, lead: 'flute', leadVol: 0.16, bass: 'alberti', pad: true,
    chords: 'G | Em | C | D | G | Em | C D | G | Em | C | G | D | Em | C | Am D | G',
    melody: 'B4 - D5 - G5 - F#5 G5 | E5 - - - B4 - . . | C5 - E5 - G5 - A5 G5 | F#5 - - - D5 - . . | B4 - D5 - G5 - B5 A5 | G5 - E5 - B4 - E5 G5 | A5 - G5 - E5 - F#5 - | G5 - - - - - . . '
      + '| B5 - - A5 G5 - E5 - | G5 - - F#5 E5 - C5 - | D5 - G5 - B5 - D6 - | C6 - B5 - A5 - . . | B5 - A5 - G5 - E5 - | E5 - G5 - C6 - B5 A5 | A5 - - - F#5 - D5 - | G5 - - - - - . .',
  },
  // Home: cozy, warm, the villa and Heartwood.
  home: {
    bpm: 96, lead: 'square', leadVol: 0.16, bass: 'walk', pad: true, counterVoice: 'pluck',
    chords: 'C | Am | F | G | C | Am | F G | C | F | C | Dm | G | Em | Am | F G | C',
    melody: 'E5 - G5 - C6 - B5 A5 | A5 - - - E5 - . . | F5 - A5 - C6 - A5 G5 | G5 - - - D5 - . . | E5 - G5 - C6 - D6 E6 | C6 - A5 - E5 - . A5 | G5 - F5 - E5 - D5 - | C5 - - - - - . . '
      + '| A5 - G5 A5 C6 - A5 - | G5 - E5 - C5 - E5 G5 | F5 - E5 F5 A5 - F5 - | D5 - - - G5 - . . | E5 - G5 - B5 - G5 - | A5 - - - C6 - B5 A5 | G5 - A5 - F5 - D5 - | C5 - - - - - . .',
    counter: 'C4 . . . E4 . . . | C4 . . . E4 . . . | A3 . . . C4 . . . | B3 . . . D4 . . . | C4 . . . E4 . . . | C4 . . . E4 . . . | A3 . . . B3 . . . | C4 . . . G3 . . .',
    drums: ['k.h.s.h.', 'k.h.s.hh'],
  },
  // PUCK and the party games: arcade energy.
  puck: {
    bpm: 136, lead: 'square', leadVol: 0.17, bass: 'pump', arp: 'triangle',
    chords: 'Am | F | C | G | Am | F | C | G',
    melody: 'A4 C5 E5 A5 G5 E5 C5 E5 | F5 - A5 - C6 A5 F5 A5 | E5 G5 C6 G5 E5 G5 C6 D6 | B5 - G5 - D5 - B4 D5 | A5 - E5 - A5 B5 C6 B5 | A5 - F5 - C5 F5 A5 C6 | G5 - E5 - C5 E5 G5 C6 | B5 - D6 - B5 G5 D5 .',
    drums: ['x.hsx.hs', 'x.hsxxhs'],
  },
  party: {
    bpm: 150, lead: 'square', leadVol: 0.16, bass: 'pump',
    chords: 'C | G | Am | F | C | G | F G | C',
    melody: 'G5 - E5 G5 C6 - G5 - | B5 - G5 B5 D6 - B5 - | C6 - A5 C6 E6 - C6 - | A5 - F5 A5 C6 - A5 - | G5 E5 G5 C6 E6 C6 G5 E5 | D5 G5 B5 D6 B5 G5 D5 B4 | C5 F5 A5 C6 B5 G5 D5 B4 | C5 - C6 - C5 - . .',
    drums: ['x.hsx.hs'],
  },
  // Hollowmere outside and in the manor: a music box in D minor.
  mystery: {
    bpm: 70, lead: 'box', leadVol: 0.2, bass: 'drone', pad: true,
    chords: 'Dm | Bb | Gm | A | Dm | Bb | Gm A | Dm',
    melody: 'D5 F5 A5 D6 . A5 F5 . | D5 F5 Bb5 D6 . Bb5 F5 . | D5 G5 Bb5 D6 . C6 Bb5 . | C#5 E5 A5 C#6 E6 - . . | F6 - E6 - D6 - A5 - | Bb5 - A5 - G5 - F5 - | G5 - Bb5 - A5 - C#6 - | D6 - - - - - . .',
    volume: 0.9,
  },
  // Cellar, attic, tunnels: almost nothing. A heartbeat and a few cold notes.
  dark: {
    bpm: 60, lead: 'bell', leadVol: 0.09, bass: 'drone', pad: true,
    chords: 'Am | Am | F | E | Am | Am | Dm | E',
    melody: 'E6 . . . . . . . | . . . . F6 . . . | . . . . . . . . | G#5 . . . . . . . | A5 . . . . . C6 . | . . . . . . . . | D6 . . . C6 . . . | B5 . . . . . . .',
    drums: ['k..k....'],
    volume: 0.8,
  },
  clock: {
    bpm: 80, lead: 'box', leadVol: 0.16, bass: 'drone', pad: true,
    chords: 'Am | E | Am | E | F | C | Dm | E',
    melody: 'A5 . E5 . A5 . C6 . | B5 . G#5 . E5 . . . | A5 . C6 . E6 . D6 . | B5 . . . . . . . | A5 . F5 . C6 . A5 . | G5 . E5 . C5 . . . | D5 . F5 . A5 . D6 . | E6 . . . B5 . . .',
    drums: ['t.t.t.t.'],
  },
  // The Star Chamber: wide, slow and hopeful.
  stars: {
    bpm: 66, lead: 'bell', leadVol: 0.14, bass: 'roots', pad: true, arp: 'box',
    chords: 'C | G | Am | F | C | G | F | C',
    melody: 'E5 - - - G5 - - - | D5 - - - B4 - - - | C5 - - - E5 - A5 - | F5 - - - - - . . | E5 - G5 - C6 - - - | B5 - - - G5 - . . | A5 - C6 - F5 - A5 - | G5 - - - - - . .',
  },
  // Bali: gamelan-ish bells in a pentatonic scale, gong at the start.
  bali: {
    bpm: 104, lead: 'bell', leadVol: 0.15, bass: 'roots', counterVoice: 'pluck',
    chords: 'C | C | Am | G | C | C | Am | G',
    melody: 'C6 E6 D6 G5 A5 G5 E5 D5 | E5 G5 A5 C6 D6 C6 A5 G5 | A5 C6 A5 G5 E5 G5 E5 D5 | C5 D5 E5 G5 A5 - - - | E6 - D6 C6 A5 - C6 - | G5 A5 C6 D6 E6 - D6 - | C6 A5 G5 E5 G5 A5 G5 E5 | D5 - E5 - G5 - - -',
    counter: 'G4 . C5 . G4 . C5 . | E4 . G4 . E4 . G4 . | A4 . E4 . A4 . E4 . | G4 . D4 . G4 . D4 .',
    drums: ['g.c.c.c.', '..c.c.cc', 'k.c.c.c.', '..c.ckc.'],
  },
  // Brazil and Paraty: bossa nova.
  brasil: {
    bpm: 128, lead: 'flute', leadVol: 0.15, bass: 'bossa', pad: true, swing: 0.12,
    chords: 'Fmaj7 | Em7 A7 | Dm7 | G7 | Fmaj7 | Bb7 | Cmaj7 | Cmaj7',
    melody: 'A5 - - G5 A5 - C6 - | B5 - A5 - G5 - E5 - | F5 - A5 - D6 - C6 A5 | B5 - - - G5 - . . | A5 - C6 - E6 - D6 C6 | D6 - - C6 Bb5 - Ab5 - | G5 - E5 - G5 - B5 - | C6 - - - - - . .',
    drums: ['r.crc.r.', 'c.rcr.c.'],
  },
  // The snow globe: a music box with sleigh-bell shakers.
  snow: {
    bpm: 88, lead: 'box', leadVol: 0.2, bass: 'roots', pad: true,
    chords: 'F | C | Dm | Bb | F | C | Bb C | F',
    melody: 'A5 - C6 - F6 - E6 C6 | G5 - C6 - E6 - D6 C6 | D6 - F6 - A6 - G6 F6 | D6 - - - Bb5 - . . | A5 C6 F6 A6 G6 F6 E6 C6 | E6 - D6 - C6 - G5 - | F6 - D6 - E6 - G6 - | F6 - - - - - . .',
    drums: ['c.c.c.c.'],
  },
  // On the plane.
  flight: {
    bpm: 100, lead: 'triangle', leadVol: 0.18, bass: 'roots', pad: true,
    chords: 'D | A | Bm | G | D | A | G A | D',
    melody: 'F#5 - A5 - D6 - - - | E5 - A5 - C#6 - - - | D6 - B5 - F#5 - B5 - | G5 - - - - - . . | F#5 - A5 - D6 - F#6 - | E6 - C#6 - A5 - . . | B5 - D6 - C#6 - E6 - | D6 - - - - - . .',
    drums: ['k.h.k.h.'],
  },
  // 19 December. (The melody of "Happy Birthday" is in the public domain.)
  birthday: {
    bpm: 110, lead: 'bell', leadVol: 0.17, bass: 'alberti', pad: true, counterVoice: 'pluck',
    chords: 'C | G | G | C | C | F | C G | C',
    melody: 'G4 G4 A4 - G4 - C5 - | B4 - - - - - G4 G4 | A4 - G4 - D5 - C5 - | - - - - - - G4 G4 | G5 - E5 - C5 - B4 - | A4 - - - - - F5 F5 | E5 - C5 - D5 - C5 - | - - - - - - . .',
    drums: ['k.c.s.c.'],
  },
  // The grand party at the end.
  finale: {
    bpm: 112, lead: 'square', leadVol: 0.16, bass: 'walk', pad: true, arp: 'bell',
    chords: 'G | D | Em | C | G | D | C D | G',
    melody: 'B5 - G5 - D6 - B5 - | A5 - F#5 - D5 - A5 - | G5 - B5 - E6 - D6 B5 | C6 - - - E5 - . . | B5 - D6 - G6 - F#6 E6 | D6 - A5 - F#5 - A5 - | G5 - E6 - D6 - C6 A5 | G5 - - - - - . .',
    drums: ['k.hsk.hs', 'k.hskkhs'],
  },
};

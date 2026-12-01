/**
 * All sound in PoopyWorld is made live with the Web Audio API: no audio files.
 * A tiny tracker plays a looping song per world, and short synth effects play on events.
 * N toggles sound; the choice is remembered.
 */
import { SONGS, type Song } from './songs';

const KEY = 'poopyworld.sound';
const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function midi(n: string): number {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(n);
  if (!m) return 60;
  return 12 * (Number(m[3]) + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

/** Chord symbol (C, Am, F#m7, Bb7, Cmaj7, Bdim) to semitone offsets from the root, and the root's midi in octave 3. */
function chord(sym: string): { root: number; notes: number[] } {
  const m = /^([A-G][#b]?)(.*)$/.exec(sym)!;
  const root = midi(`${m[1]}3`);
  const q = m[2];
  const shape = q === 'm' ? [0, 3, 7] : q === 'm7' ? [0, 3, 7, 10] : q === '7' ? [0, 4, 7, 10] : q === 'maj7' ? [0, 4, 7, 11] : q === 'dim' ? [0, 3, 6] : q === 'sus' ? [0, 5, 7] : [0, 4, 7];
  return { root, notes: shape };
}

type Voice = 'square' | 'triangle' | 'sine' | 'bell' | 'box' | 'flute' | 'pluck';

class Sound {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private noise!: AudioBuffer;
  muted = false;
  private current: { name: string; gain: GainNode; timer: number } | null = null;
  private wanted = '';

  constructor() {
    try { this.muted = localStorage.getItem(KEY) === 'off'; } catch { /* private mode */ }
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) void this.ctx.suspend(); else void this.ctx.resume();
    });
  }

  /** Must be called from a click or key press (browsers only allow sound after one). */
  unlock() {
    if (this.ctx) { if (this.ctx.state !== 'running' && !document.hidden) void this.ctx.resume(); return; }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.55;
    const comp = this.ctx.createDynamicsCompressor();
    this.master.connect(comp).connect(this.ctx.destination);
    this.musicBus = this.ctx.createGain(); this.musicBus.gain.value = 0.42; this.musicBus.connect(this.master);
    this.sfxBus = this.ctx.createGain(); this.sfxBus.gain.value = 0.7; this.sfxBus.connect(this.master);
    const len = this.ctx.sampleRate;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    if (this.wanted) { const w = this.wanted; this.wanted = ''; this.music(w); }
  }

  toggle() {
    this.muted = !this.muted;
    try { localStorage.setItem(KEY, this.muted ? 'off' : 'on'); } catch { /* ignore */ }
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.55, this.ctx.currentTime, 0.05);
    return !this.muted;
  }

  // ---------------- music ----------------

  /** Crossfades to a song (by name). The same song keeps playing. */
  music(name: string) {
    if (!SONGS[name]) return;
    if (!this.ctx) { this.wanted = name; return; }
    if (this.current?.name === name) return;
    this.stopMusic();
    const song = SONGS[name];
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(song.volume ?? 1, this.ctx.currentTime + 1.2);
    gain.connect(this.musicBus);
    const cur = { name, gain, timer: 0 };
    this.current = cur;
    this.play(song, gain, cur);
  }

  stopMusic(fade = 0.9) {
    if (!this.ctx || !this.current) return;
    const { gain, timer } = this.current;
    clearInterval(timer);
    const t = this.ctx.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(gain.gain.value, t);
    gain.gain.linearRampToValueAtTime(0, t + fade);
    setTimeout(() => gain.disconnect(), fade * 1000 + 600);
    this.current = null;
  }

  private play(song: Song, out: GainNode, cur: { timer: number }) {
    const ctx = this.ctx!;
    const step = 60 / song.bpm / 2; // an eighth note
    const mel = song.melody.split('|').flatMap((bar) => bar.trim().split(/\s+/));
    const counter = song.counter?.split('|').flatMap((bar) => bar.trim().split(/\s+/));
    const bars = song.chords.split('|').map((b) => b.trim().split(/\s+/));
    const total = Math.max(mel.length, bars.length * 8);
    let i = 0;
    let next = ctx.currentTime + 0.1;
    const lengthOf = (arr: string[], at: number) => { let n = 1; while (arr[(at + n) % arr.length] === '-' && n < 16) n++; return n; };
    const schedule = () => {
      while (next < ctx.currentTime + 0.25) {
        const k = i % total;
        const swing = song.swing && k % 2 === 1 ? step * song.swing : 0;
        const t = next + swing;
        const tok = mel[k % mel.length];
        if (tok && tok !== '-' && tok !== '.') this.note(out, song.lead, hz(midi(tok)), t, lengthOf(mel, k % mel.length) * step, song.leadVol ?? 0.18);
        if (counter) {
          const c = counter[k % counter.length];
          if (c && c !== '-' && c !== '.') this.note(out, song.counterVoice ?? 'triangle', hz(midi(c)), t, lengthOf(counter, k % counter.length) * step, 0.09);
        }
        const bar = bars[Math.floor(k / 8) % bars.length];
        const within = k % 8;
        const per = 8 / bar.length;
        const ch = chord(bar[Math.min(bar.length - 1, Math.floor(within / per))]);
        const chStart = within % per === 0;
        // bass
        const bp = song.bass ?? 'roots';
        const bassAt: Record<string, Record<number, number>> = {
          roots: { 0: 0, 4: 7 }, walk: { 0: 0, 2: 4, 4: 7, 6: 4 }, pump: { 0: 0, 1: 12, 2: 0, 3: 12, 4: 0, 5: 12, 6: 0, 7: 12 },
          bossa: { 0: 0, 3: 7, 4: 7, 7: 0 }, drone: { 0: 0 }, alberti: { 0: 0, 2: 7, 4: 4, 6: 7 },
        };
        const b = bassAt[bp][within];
        if (b !== undefined && (bp !== 'drone' || Math.floor(k / 8) % 2 === 0)) {
          const len = bp === 'drone' ? step * 15 : bp === 'pump' ? step * 0.8 : step * 1.8;
          this.note(out, bp === 'alberti' ? 'pluck' : 'triangle', hz(ch.root - 12 + b + (bp === 'alberti' ? 12 : 0)), t, len, bp === 'drone' ? 0.16 : 0.2);
        }
        // pad: the chord, softly
        if (song.pad && chStart) for (const n of ch.notes) this.note(out, 'sine', hz(ch.root + 12 + n), t, per * step * 0.98, 0.035, 0.25);
        // arpeggio
        if (song.arp) { const n = ch.notes[[0, 1, 2, 1, 0, 1, 2, 1][within] % ch.notes.length]; this.note(out, song.arp, hz(ch.root + 24 + n), t, step * 0.9, 0.05); }
        // drums
        if (song.drums) {
          const pat = song.drums[Math.floor(k / 8) % song.drums.length];
          const d = pat[within];
          if (d === 'k' || d === 'x') this.kick(out, t);
          if (d === 's') this.snare(out, t);
          if (d === 'h' || d === 'x') this.hat(out, t, 0.05);
          if (d === 'r') this.rim(out, t);
          if (d === 'c') this.hat(out, t, 0.12, 0.5); // shaker
          if (d === 'g') this.gong(out, t, hz(ch.root - 12));
          if (d === 't') this.tick(out, t);
        }
        next += step;
        i++;
      }
    };
    schedule();
    cur.timer = window.setInterval(schedule, 60);
  }

  // ---------------- instruments ----------------

  private env(g: GainNode, t: number, vol: number, a: number, len: number, rel: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + a);
    g.gain.setValueAtTime(vol, t + Math.max(a, len - rel));
    g.gain.exponentialRampToValueAtTime(0.0001, t + len + rel);
  }

  note(out: AudioNode, voice: Voice, f: number, t: number, len: number, vol: number, attack = 0.01) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.connect(out);
    const osc = (type: OscillatorType, freq: number) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; return o; };
    const end = t + len + 1.6;
    if (voice === 'bell' || voice === 'box') {
      const o1 = osc('sine', f), o2 = osc('sine', f * (voice === 'bell' ? 2.76 : 4.0));
      const g2 = ctx.createGain(); g2.gain.value = voice === 'bell' ? 0.35 : 0.18;
      o1.connect(g); o2.connect(g2).connect(g);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * 1.3, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (voice === 'bell' ? 1.4 : 0.9));
      o1.start(t); o2.start(t); o1.stop(end); o2.stop(end);
      return;
    }
    if (voice === 'pluck') {
      const o = osc('triangle', f); o.connect(g);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(0.6, len + 0.2));
      o.start(t); o.stop(end); return;
    }
    if (voice === 'flute') {
      const o = osc('triangle', f); const lfo = osc('sine', 5.2); const lg = ctx.createGain(); lg.gain.value = f * 0.006;
      lfo.connect(lg).connect(o.frequency); o.connect(g);
      this.env(g, t, vol, 0.04, len, 0.08); o.start(t); lfo.start(t); o.stop(end); lfo.stop(end); return;
    }
    const o = osc(voice === 'square' ? 'square' : voice, f);
    if (voice === 'square') {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; o.connect(lp).connect(g); vol *= 0.45;
    } else o.connect(g);
    this.env(g, t, vol, attack, len * 0.92, 0.06);
    o.start(t); o.stop(end);
  }

  private noiseHit(out: AudioNode, t: number, type: BiquadFilterType, freq: number, vol: number, len: number) {
    const ctx = this.ctx!;
    const s = ctx.createBufferSource(); s.buffer = this.noise;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f).connect(g).connect(out);
    s.start(t, Math.random() * 0.5); s.stop(t + len + 0.05);
  }
  private kick(out: AudioNode, t: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g).connect(out); o.start(t); o.stop(t + 0.2);
  }
  private snare(out: AudioNode, t: number) { this.noiseHit(out, t, 'bandpass', 1800, 0.22, 0.12); }
  private hat(out: AudioNode, t: number, vol: number, len = 0.03) { this.noiseHit(out, t, 'highpass', 7000, vol, len * (len > 0.1 ? 0.25 : 1)); }
  private rim(out: AudioNode, t: number) { this.note(out, 'square', 820, t, 0.02, 0.25); }
  private tick(out: AudioNode, t: number) { this.noiseHit(out, t, 'bandpass', 3200, 0.12, 0.02); }
  private gong(out: AudioNode, t: number, f: number) {
    this.note(out, 'bell', f, t, 1, 0.12);
    this.note(out, 'sine', f, t, 2.4, 0.08, 0.02);
  }

  // ---------------- effects ----------------

  /** Short sound effects. */
  sfx(name: Sfx) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + 0.005;
    const o = this.sfxBus;
    const seq = (notes: string[], gap: number, voice: Voice = 'square', vol = 0.2, len = gap * 1.4) => notes.forEach((n, i) => this.note(o, voice, hz(midi(n)), t + i * gap, len, vol));
    switch (name) {
      case 'blip': this.note(o, 'square', 880 + Math.random() * 60, t, 0.025, 0.1); break;
      case 'talk': this.note(o, 'triangle', 520 + Math.random() * 180, t, 0.035, 0.12); break;
      case 'select': seq(['E6', 'B6'], 0.05, 'square', 0.14); break;
      case 'confirm': seq(['C6', 'E6', 'G6'], 0.05, 'square', 0.15); break;
      case 'back': seq(['G5', 'C5'], 0.06, 'square', 0.13); break;
      case 'pickup': seq(['C6', 'E6', 'G6', 'C7'], 0.06, 'square', 0.16); break;
      case 'coin': seq(['B5', 'E6'], 0.07, 'square', 0.16, 0.25); break;
      case 'fanfare': seq(['G5', 'C6', 'E6', 'G6', 'E6', 'G6'], 0.1, 'square', 0.18, 0.18); seq(['C4', 'G4', 'C5'], 0.2, 'triangle', 0.2, 0.3); break;
      case 'door': this.noiseHit(o, t, 'lowpass', 600, 0.35, 0.35); this.note(o, 'triangle', 110, t, 0.12, 0.2); break;
      case 'whoosh': {
        const ctx = this.ctx; const s = ctx.createBufferSource(); s.buffer = this.noise;
        const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2;
        f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2400, t + 0.3);
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.25, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
        s.connect(f).connect(g).connect(o); s.start(t); s.stop(t + 0.4); break;
      }
      case 'step': this.noiseHit(o, t, 'lowpass', 380 + Math.random() * 120, 0.09, 0.05); break;
      case 'sand': this.noiseHit(o, t, 'bandpass', 2200, 0.05, 0.06); break;
      case 'snow': this.noiseHit(o, t, 'bandpass', 1400, 0.07, 0.09); break;
      case 'wood': this.noiseHit(o, t, 'bandpass', 700, 0.1, 0.04); this.note(o, 'sine', 180, t, 0.03, 0.06); break;
      case 'pop': this.note(o, 'sine', 600, t, 0.05, 0.25); this.note(o, 'sine', 1200, t + 0.03, 0.05, 0.15); break;
      case 'page': this.noiseHit(o, t, 'highpass', 2500, 0.12, 0.15); break;
      case 'error': seq(['A3', 'F3'], 0.09, 'square', 0.16, 0.12); break;
      case 'sparkle': seq(['E7', 'B6', 'G#7', 'E7'], 0.04, 'bell', 0.07); break;
      case 'splash': this.noiseHit(o, t, 'lowpass', 1600, 0.3, 0.4); break;
      case 'heart': seq(['E6', 'G6', 'C7'], 0.08, 'bell', 0.12); break;
    }
  }
}

export type Sfx = 'blip' | 'talk' | 'select' | 'confirm' | 'back' | 'pickup' | 'coin' | 'fanfare' | 'door' | 'whoosh' | 'step' | 'sand' | 'snow' | 'wood' | 'pop' | 'page' | 'error' | 'sparkle' | 'splash' | 'heart';

export const sound = new Sound();

/** Which song belongs to which scene (null: keep what is playing). */
export function songFor(scene: string): string | null {
  if (['garden', 'house', 'village', 'upstairs'].includes(scene)) return 'home';
  if (scene === 'feest') return 'finale';
  if (scene === 'bowling') return 'party';
  if (scene.startsWith('shop-')) return scene === 'shop-cafe' ? 'brasil' : 'home';
  if (scene === 'intro') return 'title';
  if (['puck', 'bitterbal-rush'].includes(scene)) return 'puck';
  if (['goat-mayhem', 'slippery-panic', 'strawberry-escape'].includes(scene)) return 'party';
  if (['manor-grounds', 'manor'].includes(scene)) return 'mystery';
  if (['cellar', 'attic', 'tunnels'].includes(scene)) return 'dark';
  if (scene === 'clocktower') return 'clock';
  if (scene === 'starchamber') return 'stars';
  if (['bali', 'casa', 'surf'].includes(scene)) return 'bali';
  if (['brasil', 'paraty', 'penalty'].includes(scene)) return 'brasil';
  if (scene === 'snow') return 'snow';
  if (scene === 'title') return 'title';
  if (scene === 'flight') return 'flight';
  if (scene === 'finale') return 'finale';
  return null;
}

/**
 * Samen spelen: two devices connected directly (WebRTC via PeerJS). One makes a code, the other types it in.
 * The public PeerJS server is only used to find each other; after that, everything goes device to device.
 *
 * Also keeps the shared progress in sync: the wallet (as deltas), the furnished rooms, the bowling alley.
 */
import Peer, { type DataConnection } from 'peerjs';
import type { Look } from '../characters/look';

export type Msg = { t: string; [k: string]: unknown };
export type Partner = { name: string; look: Look };
export type CoopState = 'off' | 'hosting' | 'joining' | 'connected';

const PREFIX = 'poopyworld-v1-';
const WORDS = ['KROKI', 'BALI', 'PUCK', 'MANGO', 'KIWI', 'TACO', 'KUSJE', 'BOWL', 'SAMBA', 'GEKKO', 'PIZZA', 'SNOEP'];
const LAST = 'poopyworld.coopcode';

// ---------- shared progress ----------

const COINS = 'poopyworld.coins.v1';
const TS = 'poopyworld.sharedts.v1';
const SHARED = ['poopyworld.house.v1', 'poopyworld.upstairs.v1', 'poopyworld.bowlbuilt.v1', 'poopyworld.bowling.v1'];
export const isShared = (k: string) => SHARED.includes(k) || k.startsWith('poopyworld.surfaces.');

const rawSet = Storage.prototype.setItem;
const rawGet = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
let applying = false;

function stamps(): Record<string, number> { try { return JSON.parse(rawGet(TS) ?? '{}'); } catch { return {}; } }
function stamp(k: string, ts: number) { const s = stamps(); s[k] = ts; try { rawSet.call(localStorage, TS, JSON.stringify(s)); } catch { /* fine */ } }
const coinsOf = (v: string | null) => { try { return Number(JSON.parse(v ?? 'null')?.coins ?? NaN); } catch { return NaN; } };

/** Write as if it came from here, without echoing it back to the partner. */
function applyRemote(k: string, v: string, ts?: number) {
  applying = true;
  try { localStorage.setItem(k, v); } catch { /* full */ }
  applying = false;
  if (ts) stamp(k, ts);
  if (k === COINS) window.dispatchEvent(new CustomEvent('coins', { detail: coinsOf(v) }));
  coop.emit('shared', { k });
}

Storage.prototype.setItem = function (k: string, v: string) {
  const isLocal = this === window.localStorage;
  const before = isLocal && k === COINS ? rawGet(COINS) : null;
  rawSet.call(this, k, v);
  if (!isLocal || applying) return;
  if (k === COINS) {
    const d = coinsOf(v) - coinsOf(before);
    if (d && Number.isFinite(d) && coop.state === 'connected') coop.send({ t: 'coins', d });
  } else if (isShared(k)) {
    const ts = Date.now();
    stamp(k, ts);
    if (coop.state === 'connected') coop.send({ t: 'set', k, v, ts });
  }
};

function snapshot() {
  const s = stamps();
  const keys: Record<string, { v: string; ts: number }> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!;
    if (isShared(k)) keys[k] = { v: rawGet(k) ?? '', ts: s[k] ?? 1 };
  }
  return { keys, coins: coinsOf(rawGet(COINS)) };
}

function merge(theirs: ReturnType<typeof snapshot>) {
  const mine = stamps();
  for (const [k, { v, ts }] of Object.entries(theirs.keys)) {
    const my = rawGet(k) === null ? 0 : (mine[k] ?? 1);
    if (ts > my) applyRemote(k, v, ts);
  }
  // one wallet for two: whoever has the most, that's the pot
  const mineCoins = coinsOf(rawGet(COINS));
  if (Number.isFinite(theirs.coins) && (!Number.isFinite(mineCoins) || theirs.coins > mineCoins)) {
    let save: Record<string, unknown> = {};
    try { save = JSON.parse(rawGet(COINS) ?? '{}') ?? {}; } catch { /* fresh */ }
    applyRemote(COINS, JSON.stringify({ ...save, coins: theirs.coins }));
  }
}

// ---------- the connection ----------

type Handler = (data: Record<string, unknown>) => void;

class Coop {
  state: CoopState = 'off';
  code = '';
  partner: Partner | null = null;
  /** Where the partner is right now (scene key, position), if known. */
  where: { s: string; x: number; y: number; f: string; m: boolean } | null = null;
  me: () => Partner = () => ({ name: 'Ik', look: {} as Look });

  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private handlers = new Map<string, Set<Handler>>();
  private lastPos = '';
  private lastPosAt = 0;

  on(type: string, fn: Handler) {
    if (!this.handlers.has(type)) this.handlers.set(type, new Set());
    this.handlers.get(type)!.add(fn);
    return () => this.handlers.get(type)?.delete(fn);
  }
  emit(type: string, data: Record<string, unknown> = {}) {
    for (const fn of [...(this.handlers.get(type) ?? [])]) { try { fn(data); } catch (e) { console.error(e); } }
  }

  get connected() { return this.state === 'connected'; }

  send(m: Msg) {
    if (this.conn?.open) { try { this.conn.send(m); } catch { /* dropped */ } }
  }

  private options() {
    // ?peer=host:port lets the tests use a local signalling server
    const p = new URLSearchParams(location.search).get('peer');
    if (!p) return { debug: 0 };
    const [host, port] = p.split(':');
    return { host, port: Number(port || 9000), path: '/', secure: false, debug: 0 };
  }

  private setState(s: CoopState) { this.state = s; this.emit('state', { state: s }); }

  /** Makes a code and waits for the partner. */
  host() {
    this.leave(false);
    const code = `${WORDS[Math.floor(Math.random() * WORDS.length)]}-${10 + Math.floor(Math.random() * 90)}`;
    this.code = code;
    this.setState('hosting');
    const peer = new Peer(PREFIX + code.toLowerCase(), this.options());
    this.peer = peer;
    peer.on('connection', (c) => {
      if (this.conn?.open) { c.on('open', () => { c.send({ t: 'busy' }); setTimeout(() => c.close(), 300); }); return; }
      this.wire(c);
    });
    peer.on('error', (e) => {
      if ((e as { type?: string }).type === 'unavailable-id') { this.host(); return; }
      if (!this.conn?.open) this.fail(e);
    });
    peer.on('disconnected', () => { if (this.peer === peer && !peer.destroyed) { try { peer.reconnect(); } catch { /* gone */ } } });
  }

  /** Connects to the partner's code. */
  join(input: string) {
    const code = input.trim().toUpperCase().replace(/\s+/g, '').replace(/^([A-Z]+)(\d+)$/, '$1-$2');
    if (!/^[A-Z]+-\d{2}$/.test(code)) { this.emit('error', { message: 'Dat is geen geldige code. Hij ziet eruit als KROKI-42.' }); return; }
    this.leave(false);
    this.code = code;
    try { localStorage.setItem(LAST, code); } catch { /* fine */ }
    this.setState('joining');
    const peer = new Peer(this.options());
    this.peer = peer;
    let tries = 0;
    const attempt = () => {
      const c = peer.connect(PREFIX + code.toLowerCase(), { reliable: true, serialization: 'json' });
      this.wire(c);
    };
    peer.on('open', attempt);
    peer.on('error', (e) => {
      const type = (e as { type?: string }).type;
      if (type === 'peer-unavailable' && tries++ < 2) { setTimeout(attempt, 1500); return; }
      this.fail(type === 'peer-unavailable' ? new Error('Geen spel gevonden met die code. Staat het andere apparaat nog op "wachten"?') : e);
    });
    setTimeout(() => { if (this.state === 'joining' && this.peer === peer) this.fail(new Error('Verbinden duurt te lang. Probeer het nog eens, of ga allebei op hetzelfde wifi.')); }, 20000);
  }

  lastCode() { return rawGet(LAST) ?? ''; }

  private wire(c: DataConnection) {
    this.conn = c;
    c.on('open', () => {
      const me = this.me();
      c.send({ t: 'hello', name: me.name, look: me.look, shared: snapshot() });
    });
    c.on('data', (raw) => {
      const m = raw as Msg;
      if (!m || typeof m.t !== 'string') return;
      this.receive(m);
    });
    c.on('close', () => this.dropped(c));
    c.on('error', () => this.dropped(c));
  }

  private receive(m: Msg) {
    switch (m.t) {
      case 'hello': {
        const wasConnected = this.connected;
        this.partner = { name: String(m.name || 'Partner').slice(0, 24), look: m.look as Look };
        if (m.shared) merge(m.shared as ReturnType<typeof snapshot>);
        this.lastPos = '';
        this.setState('connected');
        if (!wasConnected) this.emit('joined', { name: this.partner.name });
        return;
      }
      case 'busy': this.fail(new Error('Op dat apparaat speelt al iemand mee.')); return;
      case 'look': if (this.partner) { this.partner.look = m.look as Look; this.emit('look', {}); } return;
      case 'set': if (typeof m.k === 'string' && isShared(m.k) && typeof m.v === 'string') {
        const mine = stamps()[m.k] ?? 0;
        if (Number(m.ts) >= mine) applyRemote(m.k, m.v, Number(m.ts));
      } return;
      case 'coins': {
        const d = Number(m.d);
        if (!Number.isFinite(d)) return;
        let save: { coins?: number } = {};
        try { save = JSON.parse(rawGet(COINS) ?? '{}') ?? {}; } catch { /* fresh */ }
        applyRemote(COINS, JSON.stringify({ ...save, coins: Math.max(0, (save.coins ?? 2500) + d) }));
        this.emit('partner-coins', { d });
        return;
      }
      case 'pos': this.where = { s: String(m.s), x: Number(m.x), y: Number(m.y), f: String(m.f ?? 'down'), m: !!m.m }; this.emit('pos', this.where); return;
      default: this.emit(m.t, m);
    }
  }

  /** Called every frame from the walkable places; sends only when something changed (and a heartbeat). */
  pos(s: string, x: number, y: number, f: string, moving: boolean) {
    if (!this.connected) return;
    const now = performance.now();
    const key = `${s}|${Math.round(x)}|${Math.round(y)}|${f}|${moving}`;
    if (key === this.lastPos && now - this.lastPosAt < 1000) return;
    if (now - this.lastPosAt < 66 && key !== this.lastPos && moving) return;
    this.lastPos = key; this.lastPosAt = now;
    this.send({ t: 'pos', s, x: Math.round(x), y: Math.round(y), f, m: moving });
  }

  sendLook() { if (this.connected) this.send({ t: 'look', look: this.me().look }); }

  private dropped(c: DataConnection) {
    if (this.conn !== c) return;
    this.conn = null;
    const name = this.partner?.name ?? 'je partner';
    this.partner = null; this.where = null;
    if (this.state === 'connected') this.emit('lost', { name });
    // the host keeps the same code open, so the other one can simply join again
    if (this.peer && !this.peer.destroyed && this.state !== 'joining' && this.code && this.peer.id?.startsWith(PREFIX)) this.setState('hosting');
    else { this.peer?.destroy(); this.peer = null; this.setState('off'); }
  }

  private fail(e: unknown) {
    const message = e instanceof Error && /[a-z]{4,} [a-z]{3,}/i.test(e.message) && !/^Could not|^Lost|^Negotiation|^Error/.test(e.message) ? e.message : 'Verbinden lukte niet. Check het internet en probeer het nog eens.';
    this.leave(false);
    this.emit('error', { message });
  }

  /** Stops playing together. */
  leave(announce = true) {
    if (announce && this.conn?.open) this.send({ t: 'bye' });
    const c = this.conn; this.conn = null;
    try { c?.close(); } catch { /* fine */ }
    try { this.peer?.destroy(); } catch { /* fine */ }
    this.peer = null; this.partner = null; this.where = null;
    if (this.state !== 'off') this.setState('off');
  }
}

export const coop = new Coop();

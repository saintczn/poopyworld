/**
 * Everything there is to do in PoopyWorld, as a checklist. Used by the title screen (percentage),
 * Ons Boek (the checklist page) and the grand party at the end.
 */
import { loadMystery } from './mystery';
import { loadBali } from './bali';
import { loadBrasil } from './brasil';
import { loadParaty, STAMPS } from './paraty';
import { loadPuck } from './puck';
import { loadCatches } from './fish';

const read = <T>(key: string, fallback: T): T => { try { return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback; } catch { return fallback; } };

export type PartySave = { invited?: boolean; done?: boolean };
const PARTY = 'poopyworld.party.v1';
export function loadParty(): PartySave { return read<PartySave>(PARTY, {}); }
export function saveParty(p: PartySave) { try { localStorage.setItem(PARTY, JSON.stringify(p)); } catch { /* ignore */ } }

export type Milestone = { id: string; label: string; done: boolean; group: string };

export function milestones(): Milestone[] {
  const m = loadMystery(), b = loadBali(), br = loadBrasil(), pa = loadParaty(), pk = loadPuck();
  const pet = read<{ name?: string }>('poopyworld.pet.v1', {});
  const surf = read<{ best?: number }>('poopyworld.surf.v1', {});
  const fish = Object.values(loadCatches()).reduce((a, n) => a + n, 0);
  const party = loadParty();
  return [
    { group: 'Thuis', id: 'pet', label: 'Het schildpadje een naam gegeven', done: !!pet.name },
    { group: 'Thuis', id: 'fish', label: 'Een vis gevangen in de vijver', done: fish > 0 },
    { group: 'Thuis', id: 'puck', label: 'Een spel gespeeld in PUCK', done: (pk.plays ?? 0) > 0 },
    { group: 'Thuis', id: 'prize', label: 'Een prijs gewonnen bij de PUCK-balie', done: (pk.prizes ?? []).length > 0 },
    { group: 'Internaat Hollowmere', id: 'club', label: 'Lid van De Club van het Oog', done: !!m.club },
    { group: 'Internaat Hollowmere', id: 'seal1', label: 'De gouden scarabee', done: !!m.seal1 },
    { group: 'Internaat Hollowmere', id: 'seal2', label: 'Het Oog', done: !!m.seal2 },
    { group: 'Internaat Hollowmere', id: 'seal3', label: 'De kat', done: !!m.seal3 },
    { group: 'Internaat Hollowmere', id: 'seal4', label: 'De ibis', done: !!m.seal4 },
    { group: 'Internaat Hollowmere', id: 'hiero', label: 'De inscriptie ontcijferd', done: !!m.hiero },
    { group: 'Internaat Hollowmere', id: 'finale', label: 'Het geheim van Hollowmere opgelost', done: !!m.finale },
    { group: 'Bali', id: 'bali', label: 'Naar Bali gevlogen', done: !!b.visited },
    { group: 'Bali', id: 'bram', label: "Bram's spullen teruggevonden", done: !!b.done },
    { group: 'Bali', id: 'turtles', label: 'Babyschildpadjes naar zee gebracht', done: (b.turtles ?? 0) > 0 },
    { group: 'Bali', id: 'surf', label: 'Gesurft op de golven', done: (surf.best ?? 0) > 0 },
    { group: 'Brazilië', id: 'rio', label: 'In Rio aangekomen', done: !!br.visited },
    { group: 'Brazilië', id: 'photo', label: 'De familiefoto op Copacabana', done: !!br.photo },
    { group: 'Brazilië', id: 'paraty', label: `Alle ${STAMPS.length} stempels van Paraty`, done: pa.stamps.length >= STAMPS.length },
    { group: 'Het einde', id: 'party', label: 'Het Grote Feest', done: !!party.done },
  ];
}

/** The big story beats that unlock the party at the end. */
export function storyDone() {
  const m = loadMystery(), b = loadBali(), br = loadBrasil(), pa = loadParaty();
  return !!(m.finale && b.done && (b.turtles ?? 0) > 0 && br.photo && pa.stamps.length >= STAMPS.length);
}

export function progress() {
  const all = milestones();
  const done = all.filter((x) => x.done).length;
  return { done, total: all.length, percent: Math.round((done / all.length) * 100) };
}

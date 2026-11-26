/**
 * Muntjes: the money for furnishing the house. You start with a nice amount, and earn more by
 * playing: achievements, the daily letter, a first visit each day.
 */
const KEY = 'poopyworld.coins.v1';
const START = 2500;

type Save = { coins: number; daily?: string };

function load(): Save {
  try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (s && typeof s.coins === 'number') return s; } catch { /* fresh */ }
  return { coins: START };
}
function save(s: Save) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent('coins', { detail: s.coins }));
}

export function coins() { return load().coins; }

export function earn(n: number, why = '') {
  const s = load(); s.coins += n; save(s);
  window.dispatchEvent(new CustomEvent('coins-earned', { detail: { n, why } }));
}

/** Pays if there is enough; returns whether it worked. */
export function spend(n: number) {
  const s = load();
  if (s.coins < n) return false;
  s.coins -= n; save(s);
  return true;
}

export function setCoins(n: number) { const s = load(); s.coins = n; save(s); }

/** Once a day, a small allowance. Returns the amount given (0 if already given today). */
export function dailyAllowance(day: string) {
  const s = load();
  if (s.daily === day) return 0;
  s.daily = day; s.coins += 250; save(s);
  window.dispatchEvent(new CustomEvent('coins-earned', { detail: { n: 250, why: 'dagelijkse bonus' } }));
  return 250;
}

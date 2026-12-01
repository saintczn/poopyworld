/** Names of places (shown when you arrive) and remembering where you were, to continue there next time. */
export const SCENE_NAMES: Record<string, [string, string?]> = {
  garden: ['De Villa', 'jullie tuin'],
  house: ['Thuis'],
  bowling: ['De Kelder', 'onder de villa'],
  'shop-cafe': ['Café Heartwood', 'koffie, taart & bitterballen'],
  'shop-shop': ['Algemene Winkel', 'van alles een beetje'],
  'shop-post': ['Postkantoor', 'kaartjes naar wie je lief hebt'],
  'shop-museum': ['Museum van Heartwood', 'alles wat jullie vonden'],
  'shop-fishshop': ['Hengel & Haak', 'alles voor de visser'],
  upstairs: ['Boven', 'slaapkamer & badkamer'],
  feest: ['Het Grote Feest', 'in de tuin van de villa'],
  village: ['Heartwood', 'het dorp'],
  puck: ['PUCK', 'arcade & bar'],
  'manor-grounds': ['Internaat Hollowmere', 'het oude huis op de heuvel'],
  manor: ['Internaat Hollowmere', 'de hal en de studeerkamer'],
  cellar: ['De Kelder'],
  attic: ['De Zolder'],
  clocktower: ['De Klokkentoren'],
  tunnels: ['De Tunnels', 'onder de heuvel'],
  starchamber: ['De Sterrenkamer'],
  bali: ['Bali', 'Canggu, Indonesië'],
  casa: ['Casa Umalas'],
  snow: ['De Sneeuwbol'],
  brasil: ['Rio de Janeiro', 'Copacabana, Brazilië'],
  paraty: ['Paraty', 'Costa Verde, Brazilië'],
};

const KEY = 'poopyworld.where';
/** Places where it is safe to pick up again after closing the game. */
const RESUME = new Set(['garden', 'house', 'upstairs', 'village', 'puck', 'manor-grounds', 'bali', 'casa', 'brasil', 'paraty']);

export type Where = { scene: string; x: number; y: number };

export function rememberWhere(scene: string, x: number, y: number) {
  if (!RESUME.has(scene)) return;
  try { localStorage.setItem(KEY, JSON.stringify({ scene, x: Math.round(x), y: Math.round(y) })); } catch { /* ignore */ }
}

export function loadWhere(): Where | null {
  try {
    const w = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Where | null;
    return w && RESUME.has(w.scene) ? w : null;
  } catch { return null; }
}

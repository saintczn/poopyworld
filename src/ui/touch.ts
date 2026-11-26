/**
 * Phone controls: a joystick on the left, an action button and a menu button on the right.
 * They send the same key presses as a keyboard (arrows, Space, Escape), so every place and
 * mini-game works with them without knowing about touch.
 */
type Dir = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown';
const CODES: Record<string, number> = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, ' ': 32, Escape: 27, e: 69 };

function send(type: 'keydown' | 'keyup', key: string) {
  const code = key === ' ' ? 'Space' : key === 'e' ? 'KeyE' : key;
  const ev = new KeyboardEvent(type, { key, code, bubbles: true, cancelable: true });
  Object.defineProperty(ev, 'keyCode', { get: () => CODES[key] });
  Object.defineProperty(ev, 'which', { get: () => CODES[key] });
  window.dispatchEvent(ev);
}

export class Touch {
  private root: HTMLDivElement;
  private knob: HTMLDivElement;
  private held = new Set<Dir>();
  readonly enabled: boolean;

  constructor() {
    this.enabled = window.matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch');
    this.root = document.createElement('div');
    this.root.id = 'touch';
    this.root.hidden = true;
    this.root.innerHTML = `
      <div class="stick" id="t-stick"><div class="knob" id="t-knob"></div></div>
      <button type="button" class="tbtn act" id="t-act" aria-label="Actie">E</button>
      <button type="button" class="tbtn menu" id="t-menu" aria-label="Menu">&#9776;</button>`;
    document.body.appendChild(this.root);
    this.knob = this.root.querySelector('#t-knob')!;
    if (!this.enabled) return;
    document.body.classList.add('touch');

    const stick = this.root.querySelector<HTMLDivElement>('#t-stick')!;
    let id: number | null = null;
    let cx = 0, cy = 0;
    const R = 46;
    const move = (x: number, y: number) => {
      let dx = x - cx, dy = y - cy;
      const d = Math.hypot(dx, dy);
      if (d > R) { dx = dx / d * R; dy = dy / d * R; }
      this.knob.style.transform = `translate(${dx}px, ${dy}px)`;
      const want = new Set<Dir>();
      const dead = 14;
      if (dx < -dead) want.add('ArrowLeft');
      if (dx > dead) want.add('ArrowRight');
      if (dy < -dead) want.add('ArrowUp');
      if (dy > dead) want.add('ArrowDown');
      this.set(want);
    };
    stick.addEventListener('pointerdown', (e) => {
      id = e.pointerId; stick.setPointerCapture(e.pointerId);
      const r = stick.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      move(e.clientX, e.clientY); e.preventDefault();
    });
    stick.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e.clientX, e.clientY); });
    const end = (e: PointerEvent) => { if (e.pointerId !== id) return; id = null; this.knob.style.transform = ''; this.set(new Set()); };
    stick.addEventListener('pointerup', end);
    stick.addEventListener('pointercancel', end);

    const tap = (el: HTMLElement, key: string) => {
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.classList.add('down'); send('keydown', key); });
      const up = () => { if (!el.classList.contains('down')) return; el.classList.remove('down'); send('keyup', key); };
      el.addEventListener('pointerup', up); el.addEventListener('pointerleave', up); el.addEventListener('pointercancel', up);
    };
    tap(this.root.querySelector('#t-act')!, ' ');
    tap(this.root.querySelector('#t-menu')!, 'Escape');
  }

  private set(want: Set<Dir>) {
    for (const k of this.held) if (!want.has(k)) send('keyup', k);
    for (const k of want) if (!this.held.has(k)) send('keydown', k);
    this.held = want;
  }

  show(on: boolean) {
    if (!this.enabled) return;
    this.root.hidden = !on;
    if (!on) this.set(new Set());
  }
}

import { sound } from '../audio/sound';

/** Tests (and anyone who prefers it) get the full line at once. */
const INSTANT = navigator.webdriver || new URLSearchParams(location.search).has('notype');

/**
 * Dialog box (HTML on top of the game, so text stays sharp and readable).
 * Lines type themselves out with little talking blips; pressing E while typing shows the whole line.
 */
export class Dialog {
  private box = document.getElementById('dialog')!;
  private who = document.getElementById('dialog-who')!;
  private text = document.getElementById('dialog-text')!;
  private lines: string[] = [];
  private index = 0;
  private then?: () => void;
  private timer = 0;
  private shown = 0;

  get isOpen() {
    return !this.box.hidden;
  }

  /** `then` runs once the last line has been read (or the box is closed). */
  open(who: string, lines: string[], then?: () => void) {
    this.then = then;
    this.lines = lines;
    this.index = 0;
    this.who.textContent = who;
    this.box.hidden = false;
    this.box.classList.remove('pop'); void this.box.offsetWidth; this.box.classList.add('pop');
    sound.sfx('blip');
    this.show();
  }

  /** Shows the next line, or closes when there are no more. While typing, finishes the line first. */
  advance() {
    if (this.timer) { this.finish(); return; }
    this.index++;
    sound.sfx('blip');
    if (this.index >= this.lines.length) this.close();
    else this.show();
  }

  close() {
    this.stop();
    this.box.hidden = true;
    const then = this.then;
    this.then = undefined;
    then?.();
  }

  private stop() {
    if (this.timer) { clearInterval(this.timer); this.timer = 0; }
  }

  private finish() {
    this.stop();
    this.text.textContent = this.lines[this.index] ?? '';
  }

  private show() {
    this.stop();
    const line = this.lines[this.index] ?? '';
    if (INSTANT || line.length < 2) { this.text.textContent = line; return; }
    this.shown = 0;
    this.text.textContent = '';
    const speed = line.length > 120 ? 3 : 2;
    this.timer = window.setInterval(() => {
      this.shown = Math.min(line.length, this.shown + speed);
      this.text.textContent = line.slice(0, this.shown);
      if (this.shown % 6 < speed && /\w/.test(line[this.shown - 1] ?? '')) sound.sfx('talk');
      if (this.shown >= line.length) this.stop();
    }, 22);
  }
}

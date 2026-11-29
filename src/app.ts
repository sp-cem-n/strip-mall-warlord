// Shared runtime state for the UI. The sim never imports this.
import type { AwaySummary } from './game/sim';
import type { GameState } from './game/state';
import type { JSX } from 'preact';

export type Screen = 'boot' | 'howto' | 'story' | 'game' | 'room';
export interface Tip {
  x: number;
  y: number;
  title: string;
  lines: string[];
}
export interface Ask {
  text: string;
  yes: string;
  no: string;
  onYes: () => void;
}

export const app = {
  s: null as unknown as GameState,
  screen: 'boot' as Screen,
  howFrom: 'boot' as Screen,
  hasSave: false,
  oldSave: false, // a pre-v0.5 save was found and set aside
  speed: 1,
  paused: false,
  away: null as AwaySummary | null,
  tip: null as Tip | null,
  ask: null as Ask | null,
  raising: {} as Record<string, number>, // shop id -> performance.now() when the scaffolding comes down
  toast: '' as string,
  toastUntil: 0,
  refresh: () => {},
  testPanel: null as null | (() => JSX.Element | null), // ?test=1 only, loaded on demand
  roster: false,
  paveAsk: false, // the early-repave confirm (the plate under the scoreboard before Route 9 is done)
  savePop: false, // the floppy button's lease-code popup
};

export function toast(msg: string) {
  app.toast = msg;
  app.toastUntil = performance.now() + 2200;
  app.refresh();
}

export function ask(text: string, yes: string, no: string, onYes: () => void) {
  app.ask = { text, yes, no, onYes };
  app.refresh();
}

// hover cards: spread onto any element. A mouse shows them on hover. A finger shows one on a tap (buttons only when disabled,
// or anything a tap acts on, so Renovate etc. still work in one tap); it closes on the next tap anywhere, a scroll, or a second tap on the same thing.
let tipEl: Element | null = null;
const show = (el: HTMLElement, title: string, lines: string[]) => {
  const r = el.getBoundingClientRect();
  tipEl = el;
  app.tip = { x: r.left, y: r.bottom + 6, title, lines };
  app.refresh();
};
const hide = () => ((tipEl = null), app.tip && ((app.tip = null), app.refresh()));
export function tip(title: string, ...lines: string[]) {
  return {
    onPointerEnter: (e: PointerEvent) => e.pointerType === 'mouse' && show(e.currentTarget as HTMLElement, title, lines),
    onPointerLeave: (e: PointerEvent) => e.pointerType === 'mouse' && hide(),
    onPointerUp: (e: PointerEvent) => {
      const el = e.currentTarget as HTMLElement;
      if (e.pointerType === 'mouse' || (e.target as Element).closest('button:enabled, .walkin')) return;
      tipEl === el ? hide() : show(el, title, lines);
    },
  };
}
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', (e) => e.pointerType !== 'mouse' && !(tipEl && tipEl.contains(e.target as Node)) && hide(), true);
  addEventListener('scroll', () => app.tip && hide(), true);
}

// The arcade's mini-games. Each one runs inside its cabinet's screen at art scale and reports a quality q (0..1)
// when it's over; the payout itself is game/room.ts's job, so Attract Mode and the bot pay the same way.
import { glyph } from '../art/font';
import { C, HEX } from '../art/palette';
import { foos, foosIdle, trivia, triviaIdle } from './bargames';
import { BAR_HOUSE, type BuffKind, type MachineId, type PusherField } from '../game/room';
import { claw, cyclone, skee, whac } from './funzone';
import { darts, pokerIdle, pool, poker } from './offramp';
export { handTier } from './offramp';
import { nightShift } from './pinball';
import { coinPusher } from './coinpusher';
import { shuffleV2 } from './shuffle';
import { bjTable, blackjack, fairway, pullTabs } from './bar3';

export interface Pen {
  rect(x: number, y: number, w: number, h: number, c: number): Pen;
  text(s: string, x: number, y: number, c: number, scale?: number): void;
  center(s: string, y: number, c: number, scale?: number): void;
  w: number;
  h: number;
}
export function pen(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number): Pen {
  const rect = (x: number, y: number, ww: number, hh: number, c: number): Pen => {
    ctx.fillStyle = HEX[c];
    ctx.fillRect(Math.round(ox + x), Math.round(oy + y), Math.round(ww), Math.round(hh));
    return me;
  };
  const text = (s: string, x: number, y: number, c: number, k = 1) => {
    let cx = x;
    for (const ch of s.toUpperCase()) {
      const g = glyph(ch);
      for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (g[j * 3 + i]) rect(cx + i * k, y + j * k, k, k, c);
      cx += 4 * k;
    }
  };
  const me: Pen = { rect, text, center: (s, y, c, k = 1) => text(s, Math.floor(w / 2 - (s.length * 4 * k - k) / 2), y, c, k), w, h };
  return me;
}

export interface Game {
  over: boolean;
  q: number;
  score?: number;
  label?: string; // shown when it's over
  update(dt: number): void;
  draw(p: Pen, t: number): void;
  down(x: number, y: number): void;
  up(x: number, y: number): void;
  move?(x: number, y: number): void;
  key?(key: string, down: boolean): void;
}
export const circle = (p: Pen, cx: number, cy: number, r: number, c: number) => {
  for (let y = -r; y <= r; y++) {
    const w = Math.floor(Math.sqrt(r * r - y * y));
    p.rect(cx - w, cy + y, w * 2 + 1, 1, c);
  }
};




// the games rebuilt at 280x176, seen in 2.5D
export const WIDE = new Set<MachineId>(['pusher', 'pinball', 'tabs', 'blackjack', 'whac', 'skee', 'claw', 'cyclone', 'darts', 'pool', 'poker']);
export function newGame(id: MachineId, o: { shelf: number; speed: number; jackpot: string; house?: string; onGrab: (q: number, prize?: BuffKind) => boolean; field?: PusherField; grip?: number }): Game {
  switch (id) {
    case 'pusher': return coinPusher(o.field!);
    case 'whac': return whac();
    case 'skee': return skee();
    case 'claw': return claw(o.onGrab, o.grip ?? 0);
    case 'pinball': return nightShift();
    case 'cyclone': return cyclone(o.speed, o.jackpot);
    case 'darts': return darts();
    case 'pool': return pool();
    case 'poker': return poker();
    case 'shuffle': return shuffleV2(o.house);
    case 'foos': return foos();
    case 'trivia': return trivia();
    case 'tabs': return pullTabs();
    case 'blackjack': return blackjack();
    case 'fairway': return fairway();
  }
}

const still: Partial<Record<MachineId, Game>> = {};
// What a cabinet shows between games: attract-mode lights.
export function idle(p: Pen, id: MachineId, t: number, extra: string) {
  const blink = Math.floor(t * 2) % 2;
  if (id === 'poker') return pokerIdle(p, t, extra);
  if (id === 'foos') return foosIdle(p, t, extra);
  if (id === 'trivia') return triviaIdle(p, t, extra);
  if (id === 'blackjack') return bjTable(p);
  if (WIDE.has(id)) {
    (still[id] ??= newGame(id, { shelf: 0, speed: 0, jackpot: '', onGrab: () => false })).draw(p, t);
    const y0 = p.h - (extra ? 44 : 34);
    p.rect(70, y0, 140, extra ? 38 : 28, C.ink).rect(72, y0 + 2, 136, 1, C.sodiumLight);
    p.center('PRESS PLAY', y0 + 8, blink ? C.sodiumLight : C.sodium, 2);
    if (extra) p.center(extra, y0 + 26, C.mint);
    return;
  }
  if (id === 'shuffle') {
    p.rect(0, 0, p.w, p.h, C.umber).rect(6, 0, 66, p.h, C.bone);
    p.center('HIGH SCORES', 20, C.red);
    BAR_HOUSE.forEach(([n, v], i) => p.text(`${n} ${v}`, 16, 30 + i * 8, C.ink));
    p.center(extra || 'QUARTERS', 80, extra ? C.blue : blink ? C.red : C.brick);
    return;
  }
  p.rect(0, 0, p.w, p.h, C.ink);
  for (let i = 0; i < 12; i++) p.rect(4 + i * 6, 4, 4, 2, (i + Math.floor(t * 6)) % 3 ? C.asphalt : C.sodium);
  p.center('PRESS', 20, blink ? C.sodiumLight : C.sodium, 2);
  p.center('PLAY', 33, blink ? C.sodiumLight : C.sodium, 2);
  if (extra) p.center(extra, 60, C.mint);
}

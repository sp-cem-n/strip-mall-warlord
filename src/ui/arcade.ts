// The YOU WON slip a cabinet shows after a good game.
import { C } from '../art/palette';
import type { Pen } from './machines';

export function drawSlip(p: Pen, o: { amount: string; sub: string; tickets?: boolean; t: number }) {
  p.rect(0, 0, p.w, p.h, C.ink);
  const pop = Math.min(1, o.t * 3);
  const cx = Math.floor(p.w / 2);
  const w = Math.round(70 * pop), h = Math.round(44 * pop);
  const x0 = cx - Math.floor(w / 2), y0 = Math.floor((p.h - h) / 2);
  if (w < 8) return;
  p.rect(x0 + 1, y0 + 1, w, h, C.ink);
  p.rect(x0, y0, w, h, C.night);
  p.rect(x0, y0, w, 1, C.sodiumLight);
  p.rect(x0 + 1, y0 + 1, w - 2, 1, C.plum);
  p.center('YOU WON', y0 + 4, C.sodiumLight);
  if (o.tickets) {
    p.rect(cx - 22, y0 + 14, 10, 6, C.sodium);
    p.rect(cx - 21, y0 + 15, 8, 4, C.sodiumLight);
    p.rect(cx - 20, y0 + 16, 2, 2, C.ink);
  } else {
    p.rect(cx - 22, y0 + 14, 10, 6, C.forest);
    p.rect(cx - 21, y0 + 15, 8, 4, C.green);
    p.rect(cx - 20, y0 + 16, 6, 1, C.paper);
  }
  p.text(o.amount, cx - 10, y0 + 15, C.paper);
  if (h > 30) p.center(o.sub, y0 + 26, C.mint);
  if (h > 38 && o.t > 0.8) p.center('CLICK OR ANY KEY', y0 + h - 8, C.stone);
}

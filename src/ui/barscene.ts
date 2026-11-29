// The Off-Ramp bar at 280x176, behind the games played on the bartop: the back-bar mirror, a shelf of bottles, the rail, the wood.
import { C } from '../art/palette';
import type { Pen } from './machines';

const BOTTLES = [C.tan, C.forest, C.bone, C.teal, C.umber, C.red, C.stone, C.sodium, C.green, C.brick];
export function backBar(p: Pen, top = 62) {
  p.rect(0, 0, p.w, top, C.ink);
  p.rect(4, 4, p.w - 8, top - 26, C.navy);
  for (let y = 6; y < top - 24; y += 3) for (let x = 6 + (y % 2) * 2; x < p.w - 8; x += 4) p.rect(x, y, 1, 1, C.plum);
  for (let i = 0, x = 8; x < p.w - 10; i++, x += 7 + (i % 3)) {
    const c = BOTTLES[(i * 7) % BOTTLES.length], h = 12 + ((i * 5) % 7);
    p.rect(x, top - 14 - h, 4, h, c).rect(x + 1, top - 18 - h, 2, 4, c).rect(x, top - 12 - h, 1, h - 4, C.paper);
  }
  p.rect(0, top - 14, p.w, 3, C.umber).rect(0, top - 14, p.w, 1, C.tan);
  p.rect(0, top - 11, p.w, 11, C.umber).rect(0, top - 11, p.w, 2, C.tan);
  for (let y = top; y < p.h; y++) p.rect(0, y, p.w, 1, (y - top) % 9 === 0 ? C.brick : C.umber);
  for (let i = 0; i < 9; i++) for (let y = top; y < p.h; y += 3) p.rect(Math.round(20 + i * 30 + (y - top) * (i - 4) * 0.12), y, 1, 2, C.brick);
}

// A Fun Zone cabinet's inside at 280x176: the marquee across the top, black side panels with chaser lights, the glass.
export function cabinet(p: Pen, title: string, t: number, glass = C.night, marquee = C.plum) {
  p.rect(0, 0, p.w, p.h, C.ink);
  p.rect(0, 0, p.w, 14, marquee);
  for (let i = 0; i < 34; i++) p.rect(4 + i * 8, 1, 3, 2, (i + Math.floor(t * 5)) % 3 ? C.violet : C.sodiumLight).rect(4 + i * 8, 11, 3, 2, (i + Math.floor(t * 5)) % 3 ? C.sodiumLight : C.violet);
  p.center(title, 5, C.paper);
  p.rect(0, 14, 10, p.h - 14, C.asphalt).rect(p.w - 10, 14, 10, p.h - 14, C.asphalt);
  for (let y = 20; y < p.h; y += 12) p.rect(4, y, 2, 2, (y / 12 + Math.floor(t * 4)) % 2 ? C.neon : C.plum).rect(p.w - 6, y, 2, 2, (y / 12 + Math.floor(t * 4)) % 2 ? C.plum : C.neon);
  p.rect(10, 14, p.w - 20, p.h - 14, glass);
}

// Draw small art bigger: a pen whose units are k screen pixels, starting at (ox, oy).
export function zoom(p: Pen, ox: number, oy: number, k: number): Pen {
  const z: Pen = {
    w: p.w, h: p.h,
    rect: (x, y, w, h, c) => (p.rect(ox + x * k, oy + y * k, Math.max(1, w * k), Math.max(1, h * k), c), z),
    text: (s, x, y, c, kk = 1) => p.text(s, ox + x * k, oy + y * k, c, Math.round(kk * k)),
    center: (s, y, c, kk = 1) => p.center(s, oy + y * k, c, Math.round(kk * k)),
  };
  return z;
}
export function oval(p: Pen, cx: number, cy: number, rx: number, ry: number, c: number) {
  for (let y = -ry; y <= ry; y++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
    p.rect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1, c);
  }
}
// an LED readout: dark box, lit digits
export function led(p: Pen, s: string, x: number, y: number, c = C.red, k = 2) {
  p.rect(x, y, s.length * 4 * k + 2 * k, 7 * k, C.ink);
  p.text(s, x + k, y + k, c, k);
}

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
// 0 -> 1 -> 0 over one period
export const tri = (t: number, period: number) => {
  const x = (t / period) % 1;
  return x < 0.5 ? x * 2 : 2 - x * 2;
};

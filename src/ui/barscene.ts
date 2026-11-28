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

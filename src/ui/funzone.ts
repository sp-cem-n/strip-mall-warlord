// The Fun Zone cabinets at 280x176, seen the way you stand at them: Whac-a-Shoplifter, Skee-Ball, the Claw and the Cyclone.
// The rules and what each pays are unchanged; only the screens moved to 2.5D.
import { C } from '../art/palette';
import { BUFFS, type BuffKind } from '../game/room';
import { cabinet, led, oval, zoom } from './barscene';
import { circle, type Game, type Pen } from './machines';

const tri = (t: number, period: number) => {
  const x = (t / period) % 1;
  return x < 0.5 ? x * 2 : 2 - x * 2;
};

// ---- Whac-a-Shoplifter: a brick slab of nine holes, three rows deep; bonk the thieves, not the shoppers ----
const ROWS = [{ y: 96, k: 1.5, gap: 56 }, { y: 126, k: 2, gap: 68 }, { y: 162, k: 2.5, gap: 84 }];
const hole = (i: number) => {
  const r = ROWS[Math.floor(i / 3)];
  return { cx: 140 + ((i % 3) - 1) * r.gap, cy: r.y, k: r.k };
};
function aisle(p: Pen) {
  // the store behind the slab: two gondola shelves of boxes under the drop ceiling
  p.rect(10, 14, 260, 66, C.bone);
  for (let x = 10; x < 270; x += 26) p.rect(x, 14, 1, 6, C.stone);
  p.rect(10, 20, 260, 1, C.stone);
  const box = [C.red, C.blue, C.sodium, C.green, C.violet, C.teal, C.tan];
  for (const [y, h] of [[28, 14], [48, 14]] as const) {
    p.rect(10, y + h, 260, 3, C.concrete);
    for (let i = 0, x = 12; x < 266; i++) {
      const w = 7 + ((i * 5) % 6);
      p.rect(x, y + 3 + (i % 3), w - 1, h - 3 - (i % 3), box[(i * 3) % box.length]).rect(x, y + 3 + (i % 3), w - 1, 1, C.paper);
      x += w;
    }
  }
  p.rect(10, 66, 260, 14, C.stone).rect(10, 66, 260, 1, C.paper);
  p.text('AISLE 7  NO SHOPLIFTING', 92, 70, C.brick);
}
function slab(p: Pen) {
  for (let y = 80; y < 176; y++) {
    const f = (y - 80) / 96, half = 92 + 44 * f;
    p.rect(140 - half, y, half * 2, 1, C.brick);
  }
  // mortar: courses that get taller toward you, and joints that fan out
  for (let c = 0, y = 80; y < 176; c++, y += 5 + c * 1.4) {
    const f = (y - 80) / 96, half = 92 + 44 * f;
    p.rect(140 - half, Math.round(y), half * 2, 1, C.umber);
    for (let j = -5; j <= 5; j++) p.rect(Math.round(140 + (j + (c % 2) / 2) * half / 5.5), Math.round(y) + 1, 1, Math.round(4 + c * 1.4), C.umber);
  }
  p.rect(36, 80, 208, 2, C.red);
}
export function whac(): Game {
  let t = 0, bonks = 0, next = 0.6, flash = 0, mx = -99, my = -99, swing = 0, pop: { i: number; n: number; left: number } | null = null;
  // left: time up top; once it runs out the figure ducks back down (up falls to 0) and can't be bonked on the way
  const holes: { kind: 'thief' | 'shopper' | null; left: number; hit: number; up: number }[] = Array.from({ length: 9 }, () => ({ kind: null, left: 0, hit: 0, up: 0 }));
  let seed = 7;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const g: Game = {
    over: false, q: 0,
    update(dt) {
      t += dt;
      flash = Math.max(0, flash - dt);
      swing = Math.max(0, swing - dt);
      if (pop && (pop.left -= dt) <= 0) pop = null;
      for (const h of holes) {
        h.hit = Math.max(0, h.hit - dt);
        if (!h.kind) continue;
        if ((h.left -= dt) > 0) h.up = Math.min(1, h.up + dt * 4);
        else if ((h.up -= dt * 5) <= 0) ((h.kind = null), (h.up = 0));
      }
      if ((next -= dt) <= 0) {
        next = 0.35 + r() * 0.45;
        const free = holes.filter((h) => !h.kind);
        if (free.length) {
          const h = free[Math.floor(r() * free.length)];
          h.kind = r() < 0.75 ? 'thief' : 'shopper';
          h.left = 0.65 + r() * 0.55;
          h.up = 0;
        }
      }
      if (t >= 30) ((g.over = true), (g.q = Math.max(0, bonks) / 30), (g.label = `${bonks} BONKS`));
    },
    draw(p, now) {
      cabinet(p, 'WHAC-A-SHOPLIFTER', now, C.night, C.brick);
      aisle(p);
      slab(p);
      holes.forEach((h, i) => {
        const { cx, cy, k } = hole(i), z = zoom(p, cx - 10 * k, cy - 10 * k, k);
        oval(p, cx, cy, 10 * k, 3.5 * k, C.umber);
        oval(p, cx, cy, 9 * k, 2.5 * k, C.ink);
        if (h.kind) {
          const top = 8 - Math.round(12 * h.up), thief = h.kind === 'thief';
          z.rect(6, top + 5, 8, 10 - (top + 5) + 1, thief ? C.navy : C.teal);
          if (thief) z.rect(6, top + 6, 8, 1, C.blue).rect(14, top + 6, 4, 4, C.bone).rect(15, top + 5, 2, 1, C.stone);
          else z.rect(2, top + 7, 4, 3, C.red).rect(2, top + 6, 4, 1, C.brick);
          z.rect(7, top, 6, 6, C.skin).rect(7, top, 6, 2, thief ? C.ink : C.umber);
          if (thief) z.rect(7, top + 3, 6, 1, C.ink).rect(8, top + 3, 1, 1, C.paper).rect(11, top + 3, 1, 1, C.paper);
          else z.rect(8, top + 3, 1, 1, C.ink).rect(11, top + 3, 1, 1, C.ink);
          if (h.hit) z.rect(7, top + 2, 6, 1, C.ink);
        }
        for (let dy = 0; dy <= 3.5 * k; dy++) {
          const ry = 3.5 * k, w = Math.round(10 * k * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry)))), wi = Math.round(9 * k * Math.sqrt(Math.max(0, 1 - (dy * dy) / (2.5 * k) ** 2)));
          p.rect(cx - w, cy + dy, w * 2 + 1, 1, dy > 2.5 * k - 1 ? (h.hit ? (flash ? C.red : C.sodiumLight) : C.umber) : C.umber);
          if (dy <= 2.5 * k) p.rect(cx - wi, cy + dy, wi * 2 + 1, 1, C.ink);
        }
      });
      if (pop) {
        const { cx, cy, k } = hole(pop.i);
        p.text(pop.n > 0 ? '+1' : '-2', cx - 4 * k, cy - 26 * k + (1 - pop.left / 0.4) * -6, pop.n > 0 ? C.sodiumLight : C.red, 2);
      }
      // the mallet, following the hand
      const a = swing > 0.06 ? 1 : 0, hx = Math.round(mx), hy = Math.round(my) - (a ? 0 : 10);
      p.rect(hx + 10, hy - 3, 22, 4, C.tan).rect(hx + 10, hy - 3, 22, 1, C.sodiumLight).rect(hx + 28, hy - 4, 6, 6, C.ink);
      p.rect(hx - 12, hy - 10, 24, 16, C.ink).rect(hx - 11, hy - 9, 22, 14, a ? C.red : C.brick).rect(hx - 11, hy - 9, 22, 3, C.neon).rect(hx - 11, hy + 3, 22, 2, C.umber);
      led(p, `${Math.max(0, Math.ceil(30 - t))}`.padStart(2, '0'), 16, 18, C.sodiumLight);
      led(p, `${bonks}`.padStart(2, '0'), 240, 18, flash ? C.red : C.mint);
    },
    move(x, y) {
      (mx = x), (my = y);
    },
    down(x, y) {
      (mx = x), (my = y), (swing = 0.15);
      let best = -1, bd = 1e9;
      holes.forEach((h, i) => {
        const { cx, cy, k } = hole(i);
        if (!h.kind || h.left <= 0 || Math.abs(x - cx) > 11 * k || y < cy - 14 * k || y > cy + 4 * k) return;
        const d = Math.hypot(x - cx, y - (cy - 5 * k));
        if (d < bd) ((bd = d), (best = i));
      });
      if (best < 0) return;
      const h = holes[best], n = h.kind === 'thief' ? 1 : -2;
      bonks += n;
      if (h.kind === 'shopper') flash = 0.4;
      h.kind = null;
      h.hit = 0.3;
      pop = { i: best, n, left: 0.4 };
    },
    up() {},
  };
  return g;
}

// ---- Skee-Ball: the alley runs away from you up to the rings; the aim sways, hold for power, nine balls ----
// The rules live in the old 78-wide board space (pts below); the screen projects it.
const RINGS: [number, number, number][] = [[39, 20, 50], [39, 24, 40], [39, 30, 30], [39, 36, 20], [39, 42, 10]];
const skeePts = (x: number, y: number) => {
  if ((x < 12 || x > 66) && y < 14) return 100;
  for (const [cx, cy, v] of RINGS) if (Math.hypot(x - cx, (y - cy) * 1.3) < 4 + (50 - v) / 2.4) return v;
  return 0;
};
const BX = (x: number) => 140 + (x - 39) * 2.3, BY = (y: number) => 18 + y * 1.5;
const LANE_TOP = 100, LANE_BOT = 168;
const laneHalf = (y: number) => 34 + ((y - LANE_TOP) / (LANE_BOT - LANE_TOP)) * 40;
export function skee(): Game {
  let t = 0, balls = 9, score = 0, hold = -1, last = '', roll: { x: number; tx: number; ty: number; k: number } | null = null;
  const aimOf = () => 39 + Math.sin(t * 2.4) * 30;
  const g: Game = {
    over: false, q: 0, score: 0,
    update(dt) {
      t += dt;
      if (hold >= 0) hold += dt;
      if (roll && (roll.k += dt * 1.6) >= 1) {
        const v = skeePts(roll.tx, roll.ty);
        score += v;
        last = v ? `+${v}` : 'GUTTER';
        roll = null;
        if (--balls <= 0) ((g.over = true), (g.score = score), (g.q = Math.min(1, score / 450)), (g.label = `${score} PTS`));
      }
    },
    draw(p, now) {
      cabinet(p, 'SKEE-BALL', now, C.ink, C.red);
      // the target board, tipped back
      p.rect(BX(2), BY(0), BX(76) - BX(2), BY(52) - BY(0), C.night);
      p.rect(BX(2), BY(0), BX(76) - BX(2), 2, C.sodium);
      for (const x of [BX(4), BX(66)]) (p.rect(x, BY(2), 20, 17, C.ink), p.rect(x + 2, BY(2) + 2, 16, 13, C.neon), p.text('100', x + 4, BY(2) + 6, C.paper));
      for (const [cx, cy, v] of [...RINGS].reverse()) {
        const rr = 4 + (50 - v) / 2.4;
        oval(p, BX(cx), BY(cy), rr * 2.3, (rr / 1.3) * 1.5, v >= 40 ? C.sodium : v >= 20 ? C.stone : C.concrete);
        oval(p, BX(cx), BY(cy) + 1, rr * 2.3 - 3, (rr / 1.3) * 1.5 - 2, C.asphalt);
      }
      for (const [cx, cy, v] of RINGS) {
        const rr = 4 + (50 - v) / 2.4;
        p.text(String(v), BX(cx) - 4, BY(cy) + (v === 50 ? -2 : (rr / 1.3) * 1.5 - 7), C.bone);
      }
      // the alley: maple planks narrowing away, with the hump at the far end
      for (let y = LANE_TOP; y < LANE_BOT; y++) {
        const h = laneHalf(y);
        p.rect(140 - h - 6, y, 6, 1, C.plum).rect(140 + h, y, 6, 1, C.plum);
        p.rect(140 - h, y, h * 2, 1, (y - LANE_TOP) % 9 === 0 ? C.tan : C.sodium);
        for (let i = 1; i < 6; i++) p.rect(140 - h + (h * 2 * i) / 6, y, 1, 1, C.tan);
      }
      oval(p, 140, LANE_TOP + 2, 34, 4, C.tan);
      p.rect(0, LANE_BOT, p.w, p.h - LANE_BOT, C.asphalt).rect(10, LANE_BOT, 260, 1, C.stone);
      for (let i = 0; i < balls - (roll ? 1 : 0); i++) circle(p, 20 + i * 9, 172, 3, C.paper);
      const aim = aimOf();
      if (!roll) {
        const ax = 140 + ((aim - 39) / 30) * 60;
        p.rect(Math.round(ax), 140, 1, 24, C.sodiumLight).rect(Math.round(ax) - 2, 138, 5, 2, C.sodiumLight);
        circle(p, Math.round(ax), 160, 5, C.paper);
        if (hold >= 0) {
          const pow = tri(hold, 1.6);
          p.rect(238, 120, 12, 46, C.ink).rect(240, 164 - pow * 42, 8, pow * 42, pow > 0.8 ? C.neon : C.red);
        }
      } else {
        // up the alley, over the hump, into the board
        const ax = 140 + ((roll.x - 39) / 30) * 60;
        let x: number, y: number, r: number;
        if (roll.k < 0.6) {
          const f = roll.k / 0.6;
          y = 160 - f * (160 - LANE_TOP);
          x = 140 + (ax - 140) * (laneHalf(y) / 74);
          r = 5 - f * 2;
        } else {
          const f = (roll.k - 0.6) / 0.4, x0 = 140 + (ax - 140) * (laneHalf(LANE_TOP) / 74);
          x = x0 + (BX(roll.tx) - x0) * f;
          y = LANE_TOP + (BY(roll.ty) - LANE_TOP) * f - Math.sin(f * Math.PI) * 18;
          r = 3 - f;
        }
        circle(p, Math.round(x), Math.round(y), Math.round(r), C.paper);
      }
      led(p, `${score}`.padStart(3, '0'), 14, 18, C.sodiumLight);
      if (last && !roll) p.text(last, 216, 140, last === 'GUTTER' ? C.stone : C.mint, 2);
      if (balls === 9 && hold < 0 && !roll) p.text('HOLD', 214, 146, C.mint, 2);
    },
    down() {
      if (!roll && balls > 0) hold = 0;
    },
    up() {
      if (hold < 0 || roll) return;
      const pow = tri(hold, 1.6), aim = aimOf();
      hold = -1;
      roll = { x: aim, tx: aim + Math.sin(t * 7) * 2, ty: 46 - pow * 44, k: 0 };
    },
  };
  return g;
}

// ---- Claw: the gantry over a heap of plush; hover to read a prize, click to drop ----
const TOYS: { id: BuffKind; x: number; y: number; r: number; easy: boolean }[] = [
  { id: 'bat', x: 22, y: 50, r: 7, easy: true },
  { id: 'duck', x: 39, y: 50, r: 7, easy: true },
  { id: 'ball', x: 56, y: 50, r: 6, easy: true },
  { id: 'troll', x: 28, y: 64, r: 6, easy: true },
  { id: 'slap', x: 50, y: 64, r: 5, easy: false },
];
export function toyIcon(p: Pen, id: BuffKind, x: number, y: number) {
  if (id === 'bat') (circle(p, x, y, 4, C.violet), p.rect(x - 6, y - 2, 4, 2, C.plum), p.rect(x + 3, y - 2, 4, 2, C.plum), p.rect(x - 2, y - 1, 1, 1, C.neon), p.rect(x + 1, y - 1, 1, 1, C.neon));
  else if (id === 'duck') (circle(p, x, y, 4, C.sodiumLight), p.rect(x + 3, y - 1, 3, 2, C.sodium), p.rect(x + 1, y - 2, 1, 1, C.ink));
  else if (id === 'troll') (p.rect(x - 3, y - 2, 6, 6, C.green), p.rect(x - 2, y - 5, 4, 3, C.skin), p.rect(x, y - 8, 1, 4, C.neon), p.rect(x - 1, y - 9, 3, 1, C.neon));
  else if (id === 'slap') (p.rect(x - 5, y - 1, 11, 3, C.neon), p.rect(x - 3, y - 1, 2, 3, C.ink), p.rect(x + 1, y - 1, 2, 3, C.sodium), p.rect(x - 6, y - 2, 1, 2, C.neon), p.rect(x + 6, y - 2, 1, 2, C.neon));
  else (circle(p, x, y, 4, C.teal), p.rect(x - 3, y, 6, 1, C.mint), p.rect(x - 2, y - 3, 2, 1, C.paper));
}
const K = 3, CX = (x: number) => 20 + x * K, CY = (y: number) => 2 + y * 2.3;
const FILLER = Array.from({ length: 70 }, (_, i) => [((i * 37) % 200) + 50, 116 + ((i * 53) % 34) + Math.abs(((i * 37) % 200) - 100) / 12, [C.blue, C.violet, C.teal, C.red, C.forest][i % 5]] as const);
export function claw(onGrab: (q: number, prize?: BuffKind) => boolean, grip = 0): Game {
  const items = TOYS.map((t) => ({ ...t, gone: false }));
  let x = 10, y = 8, phase: 'aim' | 'down' | 'up' | 'done' = 'aim', hold = 0, slipY = 0;
  let hover: (typeof items)[number] | null = null, got: BuffKind | null = null, slipping: BuffKind | null = null;
  const g: Game = {
    over: false, q: 0,
    update(dt) {
      if (phase === 'down' && (y += dt * 36) >= 48) {
        const live = items.filter((it) => !it.gone);
        const best = live.reduce((a, b) => (Math.hypot(b.x - x, b.y - (y + 6)) < Math.hypot(a.x - x, a.y - (y + 6)) ? b : a), live[0]);
        const d = best ? Math.hypot(best.x - x, best.y - (y + 6)) : 99;
        const need = (best?.easy ? 7 : 4) + 2 * grip;
        if (best && d < need * 0.55) {
          got = best.id;
          best.gone = true;
          g.q = Math.max(0.6, 1 - d / need);
          onGrab(g.q, got);
        } else if (best && d < need) {
          slipping = best.id;
          best.gone = true;
          g.q = 0.15;
          onGrab(0.15, slipping);
          slipY = y + 8;
        } else ((g.q = 0), onGrab(0));
        phase = 'up';
      }
      if (phase === 'up') {
        y -= dt * 28;
        if (slipping) slipY += dt * 40;
        if (y <= 8) ((phase = 'done'), (hold = 0.7));
      }
      if (phase === 'done' && (hold -= dt) <= 0) ((g.over = true), (g.label = got ? 'GOT ONE' : slipping ? 'SLIPPED' : 'MISS'));
    },
    draw(p, now) {
      cabinet(p, 'PRIZE CLAW', now, C.navy, C.violet);
      // the back mirror and the gantry rails
      for (let i = 10; i < 270; i += 12) p.rect(i, 14, 1, 110, C.night);
      p.rect(10, 18, 260, 3, C.stone).rect(10, 18, 260, 1, C.paper);
      // the heap
      oval(p, 150, 146, 122, 32, C.plum);
      for (const [fx, fy, c] of FILLER) (circle(p, fx, Math.round(fy), 6, c), p.rect(fx - 2, Math.round(fy) - 3, 2, 1, C.paper));
      const live = items.filter((it) => !it.gone).sort((a, b) => a.y - b.y);
      const z = zoom(p, 0, 0, K);
      for (const it of live) (oval(p, CX(it.x), CY(it.y) + 11, it.r * 2, 2, C.plum), toyIcon(z, it.id, CX(it.x) / K, CY(it.y) / K));
      // the prize chute, front left
      p.rect(12, 124, 40, 52, C.concrete).rect(14, 126, 36, 6, C.stone);
      p.rect(14, 134, 36, 30, C.ink);
      p.text('PRIZE', 22, 166, C.paper);
      // the claw, its cable, and its shadow on the heap
      const cx = Math.round(CX(x)), cy = Math.round(CY(y));
      if (phase !== 'done' || hold > 0) oval(p, cx, 146, 10, 3, C.ink);
      p.rect(cx - 10, 16, 20, 7, C.asphalt).rect(cx - 10, 16, 20, 1, C.stone);
      p.rect(cx, 23, 1, cy - 23, C.bone);
      const open = phase === 'aim' || (phase === 'down' && y < 44);
      const cz = zoom(p, cx, cy, K);
      cz.rect(-3, 0, 7, 2, C.stone).rect(-3, 0, 7, 1, C.paper);
      if (open) cz.rect(-6, 2, 2, 4, C.stone).rect(5, 2, 2, 4, C.stone).rect(-5, 6, 1, 1, C.stone).rect(5, 6, 1, 1, C.stone);
      else cz.rect(-2, 2, 2, 5, C.stone).rect(1, 2, 2, 5, C.stone);
      if (got && (phase === 'up' || phase === 'done')) toyIcon(z, got, cx / K, cy / K + 8);
      if (slipping && phase !== 'done') toyIcon(z, slipping, cx / K + 4, slipY * 2.3 / K);
      if (hover && phase === 'aim') {
        const name = BUFFS[hover.id].name.toUpperCase(), w = Math.max(name.length, 9) * 4 + 6;
        const tx = Math.min(p.w - 12 - w, Math.max(12, CX(hover.x) - w / 2)), ty = CY(hover.y) - 44;
        p.rect(tx, ty, w, 18, C.night).rect(tx, ty, w, 1, C.sodiumLight);
        p.text(name, tx + 3, ty + 3, C.sodiumLight);
        p.text(hover.easy ? 'GRIP EASY' : 'GRIP HARD', tx + 3, ty + 10, hover.easy ? C.mint : C.stone);
      }
      p.rect(60, p.h - 10, 210, 10, C.ink);
      p.text(phase === 'aim' ? 'HOVER, THEN GRAB' : got ? 'GOT ONE' : slipping ? 'SLIP!' : phase === 'done' ? 'MISS' : '', 70, p.h - 8, C.paper);
    },
    move(mx, my) {
      if (phase !== 'aim') return;
      const ox = (mx - 20) / K, oy = (my - 2) / 2.3;
      x = Math.max(8, Math.min(70, ox));
      hover = items.filter((it) => !it.gone).reduce((a, b) => (Math.hypot(b.x - ox, b.y - oy) < Math.hypot((a?.x ?? 999) - ox, (a?.y ?? 999) - oy) ? b : a), null as (typeof items)[number] | null);
      if (hover && Math.hypot(hover.x - ox, hover.y - oy) > 12) hover = null;
    },
    down(mx) {
      if (phase !== 'aim') return;
      if (mx) x = Math.max(8, Math.min(70, (mx - 20) / K));
      phase = 'down';
    },
    up() {},
  };
  return g;
}

// ---- Cyclone: 24 lamps chase around a tilted ring; stop it on the jackpot lamp ----
export function cyclone(speed: number, jackpot: string): Game {
  let t = Math.random() * 3, stopped = -1, hold = 0;
  const lamp = (i: number) => {
    const a = (i / 24) * Math.PI * 2 - Math.PI / 2;
    return { x: 140 + Math.cos(a) * 112, y: 96 + Math.sin(a) * 58, r: Math.round(4 + (Math.sin(a) + 1) * 1.5) };
  };
  const g: Game = {
    over: false, q: 0,
    update(dt) {
      if (stopped < 0) t += dt;
      else if ((hold -= dt) <= 0) g.over = true;
    },
    draw(p, now) {
      cabinet(p, 'CYCLONE', now, C.ink, C.red);
      oval(p, 140, 98, 120, 64, C.asphalt);
      oval(p, 140, 96, 104, 50, C.night);
      const n = Math.floor(t * speed) % 24, at = stopped >= 0 ? stopped : n;
      for (let i = 0; i < 24; i++) {
        const { x, y, r } = lamp(i), back = (at - i + 24) % 24;
        const on = back === 0, trail = stopped < 0 && back > 0 && back < 3;
        const c = on ? (i === 0 ? C.sodiumLight : C.paper) : trail ? C.sodium : i === 0 ? C.brick : C.concrete;
        if (on) circle(p, Math.round(x), Math.round(y), r + 3, i === 0 ? C.sodium : C.tan);
        circle(p, Math.round(x), Math.round(y), r + (i === 0 ? 2 : 0), c);
        p.rect(Math.round(x) - 1, Math.round(y) - r + 1, 2, 1, C.paper);
      }
      p.center('JACKPOT', 66, C.red, 2);
      const jk = jackpot.length > 7 ? 2 : 3, jw = jackpot.length * 4 * jk + 8;
      p.rect(140 - jw / 2, 82, jw, 7 * jk + 2, C.ink);
      p.center(jackpot, 84, Math.floor(now * 3) % 2 ? C.sodiumLight : C.sodium, jk);
      if (stopped >= 0) p.center(stopped === 0 ? 'JACKPOT!' : stopped === 1 || stopped === 23 ? 'SO CLOSE' : 'NOPE', 116, C.mint, 2);
      else p.center('CLICK TO STOP', 118, C.bone);
    },
    down() {
      if (stopped >= 0) return;
      stopped = Math.floor(t * speed) % 24;
      g.q = stopped === 0 ? 1 : stopped === 1 || stopped === 23 ? 0.5 : 0;
      g.label = stopped === 0 ? 'JACKPOT' : g.q ? 'SO CLOSE' : 'NOPE';
      hold = 1.4;
    },
    up() {},
  };
  return g;
}

// The Fun Zone cabinets at 280x176, seen the way you stand at them: Whac-a-Shoplifter, Skee-Ball, the Claw and the Cyclone.
// Skee, Claw and Cyclone follow Toad's mockups (minigames/arcade-03, -04, -06) shape for shape, through a Sketch.
// The rules and what each pays are unchanged; only the screens moved to 2.5D.
import { C } from '../art/palette';
import { BUFFS, type BuffKind } from '../game/room';
import { cabinet, led, oval, zoom } from './barscene';
import { Sketch } from './sketch';
import { type Game, type Pen } from './machines';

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

// ---- Skee-Ball: down the lane to a tilted board, after Toad's mockup; the aim sways, hold for power, nine balls ----
// The rules live in the old 78-wide board space (skeePts); the board projects it, so the rings you see are the rings that score.
const RINGS: [number, number, number][] = [[39, 20, 50], [39, 24, 40], [39, 30, 30], [39, 36, 20], [39, 42, 10]];
const skeePts = (x: number, y: number) => {
  if ((x < 12 || x > 66) && y < 14) return 100;
  for (const [cx, cy, v] of RINGS) if (Math.hypot(x - cx, (y - cy) * 1.3) < 4 + (50 - v) / 2.4) return v;
  return 0;
};
const RING_C: Record<number, number> = { 10: C.blue, 20: C.violet, 30: C.teal, 40: C.red, 50: C.sodium };
const BX = (x: number) => 160 + (x - 39) * 2, BY = (y: number) => 70 + (y - 42); // board space -> mockup space // board space -> mockup space
const laneX = (x: number, y: number) => 160 + (x - 160) * (40 + ((y - 98) / 102) * 56) / 96; // lane-bottom x carried up to row y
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
    draw(p) {
      const a = new Sketch(p);
      a.rect(0, 0, 320, 200, C.ink);
      // the alley's side walls, paneled, running away to the board
      a.poly([[0, 30], [100, 18], [118, 98], [100, 200], [0, 200]], C.umber).poly([[320, 30], [220, 18], [202, 98], [220, 200], [320, 200]], C.umber);
      for (let k = 0; k < 170; k += 24) (a.line(0, 40 + k, 104, 26 + k * 0.5, C.brick), a.line(320, 40 + k, 216, 26 + k * 0.5, C.ink));
      // the target board, tipped back, and its rings (outer first)
      a.poly([[86, 12], [234, 12], [204, 98], [116, 98]], C.plum, C.ink);
      for (const [cx, cy, v] of [...RINGS].reverse()) {
        const rr = 4 + (50 - v) / 2.4, rx = rr * 2, ry = rr / 1.3;
        a.ell(BX(cx), BY(cy) + 1, rx, ry, C.ink).ell(BX(cx), BY(cy), rx, ry, RING_C[v]);
      }
      a.ell(BX(39), BY(20), 4, 2, C.ink);
      for (const [cx, cy, v] of RINGS) {
        const ry = (4 + (50 - v) / 2.4) / 1.3;
        a.ctext(String(v), BX(cx), v === 50 ? BY(cy) - 9 : BY(cy) + ry - 7, C.paper);
      }
      for (const x of [101, 219]) a.ell(x, 37, 6, 3, C.ink).ell(x, 36, 4, 2, C.asphalt).ctext('100', x, 27, C.sodiumLight);
      // the lane, its hump, its gutters
      a.poly([[140, 98], [180, 98], [208, 200], [112, 200]], C.tan, C.ink);
      for (let k = 1; k < 12; k++) {
        const f = (k / 12) ** 1.6, y = 98 + 102 * f;
        a.line(140 + (112 - 140) * f, y, 180 + (208 - 180) * f, y, C.umber);
      }
      a.poly([[140, 98], [180, 98], [183, 108], [137, 108]], C.skin, C.ink).line(138, 104, 182, 104, C.sodiumLight);
      a.poly([[136, 98], [140, 98], [112, 200], [104, 200]], C.brick).poly([[180, 98], [184, 98], [216, 200], [208, 200]], C.brick);
      // the balls left in the trough
      const waiting = balls - (roll ? 1 : 0) - (roll ? 0 : 1);
      for (let i = 0; i < Math.max(0, waiting); i++) a.ell(118 + i * 11, 195, 5, 4, C.bone, C.ink).px(116 + i * 11, 193, C.paper);
      const bx = 160 + ((aimOf() - 39) / 30) * 36;
      if (!roll && balls > 0) {
        // your ball, and the line it will take up the lane
        a.dots(bx, 180, laneX(bx, 104), 104, C.mint, 4);
        a.ell(bx, 182, 6, 6, C.bone, C.ink).px(bx - 2, 179, C.paper).px(bx - 3, 180, C.paper);
      } else if (roll) {
        const b0 = 160 + ((roll.x - 39) / 30) * 36;
        let x: number, y: number, r: number, sh = 0;
        if (roll.k < 0.6) {
          const f = roll.k / 0.6;
          y = 182 - f * (182 - 104);
          x = laneX(b0, y);
          r = 6 - f * 3;
        } else {
          const f = (roll.k - 0.6) / 0.4, x0 = laneX(b0, 104);
          x = x0 + (BX(roll.tx) - x0) * f;
          sh = BY(roll.ty) * f + 104 * (1 - f);
          y = sh - Math.sin(f * Math.PI) * 22;
          r = 3 - f;
        }
        if (sh) a.ditherEll(x, sh + 2, r + 1, 1, C.ink);
        a.ell(x, y, r, r, C.bone, C.ink);
      }
      // the marquee, the power meter on the cabinet, the ticket spout
      a.rect(60, 0, 200, 18, C.brick, C.ink).ctext('SKEE-BALL', 160, 4, C.sodiumLight, 2, C.ink);
      a.text(String(score), 66, 6, C.sodium).text(`BALL ${Math.min(9, 10 - balls)}/9`, 222, 6, C.mint);
      a.rect(250, 70, 14, 104, C.ink).ctext('POWER', 257, 62, C.sodiumLight);
      [C.red, C.red, C.sodium, C.sodiumLight, C.sodiumLight, C.sodiumLight, C.green, C.green, C.mint, C.mint].forEach((c, i) => a.rect(252, 72 + i * 10, 10, 8, c));
      if (hold >= 0) {
        const y = 172 - tri(hold, 1.6) * 100;
        a.rect(244, y - 1, 26, 3, C.paper).rect(244, y - 1, 26, 1, C.ink);
      }
      a.text(hold >= 0 ? 'LET GO' : 'HOLD FOR', 234, 178, C.bone).text(hold >= 0 ? '' : 'POWER', 240, 186, C.bone);
      a.coinslot(14, 160, 'SKEE');
      a.tickets(30, 132, last && last !== 'GUTTER' ? Math.min(6, 1 + Math.floor(+last.slice(1) / 20)) : 1);
      if (last && !roll) a.text(last, 8, 182, last === 'GUTTER' ? C.stone : C.sodiumLight, 1, C.ink);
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

// ---- Claw: the glass case at a slant, after Toad's mockup; five prizes on their own spots, hover to read one, click to drop ----
const TOYS: { id: BuffKind; x: number; y: number; r: number; easy: boolean }[] = [
  { id: 'bat', x: 22, y: 50, r: 7, easy: true },
  { id: 'duck', x: 39, y: 50, r: 7, easy: true },
  { id: 'ball', x: 56, y: 50, r: 6, easy: true },
  { id: 'troll', x: 28, y: 64, r: 6, easy: true },
  { id: 'slap', x: 50, y: 64, r: 5, easy: false },
];
const SHORT: Record<string, string> = { bat: '+30% DAMAGE', duck: '+30% HP', troll: '2X WALK-INS', ball: 'FREE RALLY', slap: '+20% SWING' };
function toy(a: Sketch, kind: BuffKind, x: number, y: number) {
  if (kind === 'bat') a.poly([[x - 9, y - 2], [x - 3, y - 5], [x, y - 2], [x + 3, y - 5], [x + 9, y - 2], [x + 5, y + 2], [x, y + 1], [x - 5, y + 2]], C.violet, C.ink).px(x - 1, y - 2, C.paper).px(x + 1, y - 2, C.paper);
  else if (kind === 'duck') a.ell(x, y, 6, 4, C.sodiumLight, C.ink).ell(x + 4, y - 4, 3, 3, C.sodiumLight, C.ink).rect(x + 7, y - 4, 3, 2, C.sodium).px(x + 4, y - 5, C.ink);
  else if (kind === 'troll') a.rect(x - 3, y - 2, 6, 7, C.skin, C.ink).poly([[x - 4, y - 2], [x, y - 12], [x + 4, y - 2]], C.neon, C.ink).px(x - 1, y, C.ink).px(x + 1, y, C.ink);
  else if (kind === 'ball') a.ell(x, y, 5, 5, C.mint, C.ink).line(x - 4, y, x + 4, y, C.teal).px(x - 2, y - 3, C.paper);
  else a.ell(x, y, 8, 3, C.ink).ell(x, y - 1, 8, 3, C.neon).ell(x, y - 1, 5, 1, C.ink).px(x - 5, y - 2, C.sodiumLight).px(x + 3, y + 1, C.sodiumLight).px(x + 6, y - 2, C.blue); // a slap bracelet, curled
}
const FL = 70, FR = 236, FT = 40, FB = 156, OX = 22, OY = -18, DEPTH = 0.42; // the front glass; the back face's offset; where the bridge runs
const floorX = (x: number) => FL + 18 + ((x - 8) / 62) * (FR - FL - 30);
const spot = (it: { x: number; y: number }) => {
  const d = 0.2 + ((64 - it.y) / 14) * 0.42;
  return [floorX(it.x) + OX * d, FB - 2 + OY * d] as const;
};
export function claw(onGrab: (q: number, prize?: BuffKind) => boolean, grip = 0): Game {
  const items = TOYS.map((t) => ({ ...t, gone: false }));
  let x = 10, y = 8, phase: 'aim' | 'down' | 'up' | 'done' = 'aim', hold = 0, slipY = 0;
  let hover: (typeof items)[number] | null = null, got: BuffKind | null = null, slipping: BuffKind | null = null;
  const S = 280 / 320;
  const fromScreen = (mx: number) => Math.max(8, Math.min(70, ((mx / S - OX * DEPTH - FL - 18) / (FR - FL - 30)) * 62 + 8));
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
      const a = new Sketch(p);
      const BL = FL + OX, BR = FR + OX, BT = FT + OY, BB = FB + OY;
      a.rect(0, 0, 320, 200, C.night);
      // the back wall and the right-hand glass, seen at a slant
      a.rect(BL, BT, BR - BL, BB - BT, C.navy);
      for (let xx = BL; xx < BR; xx += 8) a.rect(xx, BT, 1, BB - BT, C.night);
      a.poly([[FR, FT], [BR, BT], [BR, BB], [FR, FB]], C.navy).ditherPoly([[FR, FT], [BR, BT], [BR, BB], [FR, FB]], C.night);
      // the carpeted floor, each prize on its own spot with its shadow
      a.poly([[FL, FB], [BL, BB], [BR, BB], [FR, FB]], C.plum).ditherPoly([[FL, FB], [BL, BB], [BR, BB], [FR, FB]], C.violet, 0, true);
      const cx = floorX(x) + OX * DEPTH, floorY = FB - 2 + OY * DEPTH;
      const hy = 44 + (y - 8) * 2; // the claw's head
      if (phase === 'aim' || phase === 'down') a.ditherEll(cx, floorY, 10, 3, C.ink).ell(cx, floorY, 10, 3, null, C.ink);
      for (const it of [...items].sort((p1, p2) => p1.y - p2.y)) {
        const [sx, sy] = spot(it);
        a.ell(sx, sy + 2, it.r + 3, 2, C.ink);
        if (!it.gone) toy(a, it.id, sx, sy - 3);
      }
      // the prize chute, front left
      a.rect(FL + 1, FB - 30, 26, 30, C.concrete, C.ink).rect(FL + 4, FB - 26, 20, 10, C.ink).ctext('PRIZE', FL + 14, FB - 14, C.bone);
      // the gantry: rails front and back, the bridge at the claw's x, the carriage, the cable, the claw
      a.line(FL, FT + 6, FR, FT + 6, C.stone, 2).line(BL, BT + 6, BR, BT + 6, C.stone, 2);
      const bx = floorX(x);
      a.line(bx, FT + 6, bx + OX, BT + 6, C.bone, 2);
      a.rect(cx - 3, FT + 6 + OY * DEPTH - 3, 7, 4, C.concrete, C.ink);
      a.line(cx, FT + 6 + OY * DEPTH, cx, hy, C.stone);
      const open = phase === 'aim' || (phase === 'down' && y < 44);
      if (got && (phase === 'up' || phase === 'done')) toy(a, got, cx, hy + 18);
      a.poly([[cx - 7, hy], [cx + 7, hy], [cx + 5, hy + 5], [cx - 5, hy + 5]], C.stone, C.ink).line(cx - 5, hy + 1, cx + 5, hy + 1, C.bone);
      for (const dx of [-9, 0, 9]) {
        const o = open ? 1 : 0.4;
        a.line(cx + dx * 0.5 * o, hy + 5, cx + dx * o, hy + 15, C.bone, 2).line(cx + dx * o, hy + 15, cx + dx * 0.6 * o * (open ? 1 : 0.4), hy + 19, C.bone, 2);
      }
      if (slipping && phase !== 'done') toy(a, slipping, cx + 6, Math.min(floorY - 3, 44 + (slipY - 8) * 2 + 18));
      // glass posts, the top, a glint
      for (const x0 of [FL, FR]) a.rect(x0 - 2, FT - 2, 4, FB - FT + 4, C.stone, C.ink);
      a.line(FR, FT, BR, BT, C.stone, 2).line(FL, FT, BL, BT, C.stone, 2).line(BR, BT, BR, BB, C.concrete).line(BL, BT, BR, BT, C.concrete);
      a.rect(FL - 2, FT - 3, FR - FL + 4, 3, C.stone, C.ink);
      for (let i = 0; i < 16; i++) if (i % 4) a.px(FL + 8 + i, FT + 40 - i * 2, C.paper);
      for (let i = 0; i < 8; i++) a.px(FR - 20 + i, FB - 10 - i * 2, C.bone);
      // the marquee, chasing
      a.poly([[FL - 4, FT - 3], [BL - 4, BT - 3], [BR + 4, BT - 3], [FR + 4, FT - 3]], C.brick, C.ink);
      a.rect(FL - 4, 8, FR - FL + 8, 20, C.red, C.ink).ctext('CLAW', 153, 12, C.paper, 2, C.brick);
      for (let i = 0; i < 11; i++) {
        const on = (i + Math.floor(now * 4)) % 2 ? C.sodiumLight : C.sodium;
        a.px(FL + 2 + i * 15, 10, on).px(FL + 2 + i * 15, 25, on);
      }
      // the base: stick, GRAB button, the price, what's happening
      a.rect(FL - 4, FB + 2, FR - FL + 8, 42, C.red, C.ink).rect(FL - 4, FB + 2, FR - FL + 8, 2, C.skin);
      a.poly([[FR + 4, FB + 2], [BR + 4, BB + 2], [BR + 4, BB + 44], [FR + 4, FB + 44]], C.brick, C.ink);
      a.rect(FL + 6, FB + 8, 90, 14, C.asphalt, C.ink);
      const lean = phase === 'aim' ? Math.max(-4, Math.min(4, (x - 39) / 6)) : 0;
      a.ell(FL + 22, FB + 18, 6, 3, C.ink).line(FL + 22, FB + 18, FL + 22 + lean, FB + 9, C.stone, 2).ell(FL + 22 + lean, FB + 9, 3, 3, C.red, C.ink);
      const pressed = phase !== 'aim' ? 1 : 0;
      a.ell(FL + 50, FB + 16, 5, 3, C.ink).ell(FL + 50, FB + 15 + pressed, 5, 3, C.sodiumLight, C.ink).text('GRAB', FL + 60, FB + 13, C.paper);
      a.coinslot(FR - 70, FB + 7, '50 TICKETS');
      const msg = phase === 'aim' ? 'HOVER A PRIZE, THEN GRAB' : got ? 'GOT ONE!' : slipping ? 'SLIP!' : phase === 'done' ? 'MISS' : '';
      a.text(msg, FL + 4, FB + 30, C.sodiumLight, 1, C.ink);
      // the hover card
      if (hover && phase === 'aim') {
        const [sx, sy] = spot(hover), name = BUFFS[hover.id].name.toUpperCase(), w = Math.max(name.length, 11) * 4 + 8;
        const tx = Math.min(FR - w, Math.max(FL, sx - w / 2)), ty = sy - 52;
        a.rect(tx, ty, w, 26, C.night, C.sodiumLight).poly([[sx - 4, ty + 26], [sx + 4, ty + 26], [sx, ty + 32]], C.sodiumLight);
        a.text(name, tx + 4, ty + 3, C.sodiumLight).text(SHORT[hover.id] ?? '', tx + 4, ty + 10, C.paper).text(hover.easy ? 'GRIP EASY' : 'GRIP HARD', tx + 4, ty + 17, hover.easy ? C.mint : C.stone);
      }
    },
    move(mx, my) {
      if (phase !== 'aim') return;
      x = fromScreen(mx);
      const vx = mx / S, vy = my / S;
      hover = null;
      let bd = 16;
      for (const it of items) {
        if (it.gone) continue;
        const [sx, sy] = spot(it), d = Math.hypot(sx - vx, sy - 4 - vy);
        if (d < bd) ((bd = d), (hover = it));
      }
    },
    down(mx) {
      if (phase !== 'aim') return;
      if (mx) x = fromScreen(mx);
      phase = 'down';
    },
    up() {},
  };
  return g;
}

// ---- Cyclone: the ring of 24 lies back on the cabinet face, after Toad's mockup; stop it on the jackpot lamp ----
export function cyclone(speed: number, jackpot: string): Game {
  let t = Math.random() * 3, stopped = -1, hold = 0;
  const TRAIL = [C.paper, C.sodiumLight, C.sodium, C.tan, C.umber];
  const g: Game = {
    over: false, q: 0,
    update(dt) {
      if (stopped < 0) t += dt;
      else if ((hold -= dt) <= 0) g.over = true;
    },
    draw(p, now) {
      const a = new Sketch(p);
      a.rect(0, 0, 320, 200, C.night);
      a.rect(40, 0, 240, 200, C.plum, C.ink).poly([[40, 0], [54, 0], [54, 200], [40, 200]], C.violet).poly([[266, 0], [280, 0], [280, 200], [266, 200]], C.ink);
      a.rect(60, 4, 200, 24, C.ink).ctext('CYCLONE', 160, 8, Math.floor(now * 2) % 2 ? C.sodiumLight : C.sodium, 3, C.brick);
      const cx = 160, cy = 92, rx = 84, ry = 52;
      a.ell(cx, cy, rx + 10, ry + 8, C.night, C.ink).ell(cx, cy + 3, rx + 10, ry + 8, null, C.violet);
      const at = stopped >= 0 ? stopped : Math.floor(t * speed) % 24;
      for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2 - Math.PI / 2, x = Math.round(cx + Math.cos(ang) * rx), y = Math.round(cy + Math.sin(ang) * ry);
        const back = (at - i + 24) % 24, blink = stopped >= 0 && Math.floor(now * 6) % 2;
        let c = i === 0 ? C.red : C.asphalt;
        if (back === 0) c = blink ? (i === 0 ? C.red : C.asphalt) : C.paper;
        else if (stopped < 0 && back < TRAIL.length) c = TRAIL[back];
        const r = i === 0 ? 4 : 3;
        a.ell(x, y + 1, r, r - 1, C.ink).ell(x, y, r, r - 1, c, C.ink);
        if (back < 2 && c !== C.asphalt) a.px(x - 1, y - 1, C.paper);
      }
      // the jackpot lamp's rays, lit when it's the one
      if (at === 0 && !(stopped >= 0 && Math.floor(now * 6) % 2)) for (const [dx, dy] of [[-9, -3], [9, -3], [0, -9], [-6, -8], [6, -8]]) a.px(cx + dx, cy - ry + dy, C.sodiumLight);
      a.ctext('JACKPOT', cx, cy - 22, C.red, 2, C.ink);
      const k = jackpot.length > 4 ? 2 : 3, w = jackpot.length * 4 * k + 10;
      a.rect(cx - w / 2, cy - 6, w, 18, C.ink).ctext(jackpot, cx, cy - (k === 3 ? 4 : 1), C.sodiumLight, k);
      if (stopped >= 0) a.ctext(stopped === 0 ? 'JACKPOT!' : stopped === 1 || stopped === 23 ? 'SO CLOSE' : 'NOPE', cx, cy + 20, C.mint).ctext(stopped === 0 ? 'RIGHT ON IT' : `${Math.min(stopped, 24 - stopped)} LIGHT${Math.min(stopped, 24 - stopped) > 1 ? 'S' : ''} OFF`, cx, cy + 28, C.bone);
      else a.ctext('CLICK TO STOP', cx, cy + 20, C.mint);
      // the shelf: the big STOP button, the coin door, the ticket spout
      a.rect(52, 158, 216, 42, C.violet, C.ink).rect(52, 158, 216, 2, C.paper);
      const down = stopped >= 0 ? 2 : 0;
      a.ell(160, 176, 18, 9, C.ink).ell(160, 173 + down, 18, 9, C.red, C.ink).ell(156, 171 + down, 8, 3, C.skin).ctext('STOP', 160, 172 + down, C.paper);
      a.coinslot(64, 166, 'PLAY');
      a.tickets(222, 176, stopped >= 0 && g.q > 0 ? (g.q >= 1 ? 6 : 3) : 1);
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

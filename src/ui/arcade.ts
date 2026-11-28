// Fun Zone v2 playfields (Toad's 2.5D mockups), drawn in the existing cabinet screen, plus the YOU WON slip.
import { C } from '../art/palette';
import { BUFFS, type BuffKind } from '../game/room';
import { circle, type Game, type Pen } from './machines';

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

// ---- Whac-a-Shoplifter v2: flat 3x3 brick slab, bandits vs shoppers ----
export function whacV2(): Game {
  let t = 0, bonks = 0, next = 0.6, flash = 0, pop: { i: number; n: number; left: number } | null = null;
  const holes: { kind: 'thief' | 'shopper' | null; left: number; hit: number; up: number }[] = Array.from({ length: 9 }, () => ({ kind: null, left: 0, hit: 0, up: 0 }));
  const spot = (i: number) => [6 + (i % 3) * 24, 12 + Math.floor(i / 3) * 18] as const;
  let seed = 7;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const g: Game = {
    over: false, q: 0,
    update(dt) {
      t += dt;
      flash = Math.max(0, flash - dt);
      if (pop) pop.left -= dt;
      if (pop && pop.left <= 0) pop = null;
      for (const h of holes) {
        h.hit = Math.max(0, h.hit - dt);
        if (h.kind) {
          h.up = Math.min(1, h.up + dt * 4);
          if ((h.left -= dt) <= 0) ((h.kind = null), (h.up = 0));
        }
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
    draw(p) {
      p.rect(0, 0, p.w, p.h, C.bone);
      p.rect(0, 0, p.w, 9, C.brick);
      p.text(`${Math.max(0, Math.ceil(30 - t))}S`, 2, 2, C.paper);
      p.text(`${bonks}`, p.w - 4 * String(bonks).length - 2, 2, flash ? C.red : C.mint);
      p.rect(0, 9, p.w, 2, C.concrete);
      // shelf row
      p.rect(0, 11, p.w, 1, C.stone);
      p.rect(0, 12, p.w, p.h - 20, C.brick);
      p.rect(0, 12, p.w, 2, C.red);
      holes.forEach((h, i) => {
        const [x, y] = spot(i);
        const lit = h.hit ? (h.hit && bonks >= 0 && !flash ? C.sodiumLight : C.red) : C.brick;
        // hole rim
        p.rect(x, y + 8, 20, 5, C.umber);
        p.rect(x + 1, y + 9, 18, 3, C.ink);
        if (h.kind) {
          const top = y + 8 - Math.round(10 * h.up);
          const thief = h.kind === 'thief';
          p.rect(x + 6, top + 5, 8, y + 9 - (top + 5), thief ? C.navy : C.teal);
          if (thief) p.rect(x + 6, top + 6, 8, 1, C.blue);
          p.rect(x + 7, top, 6, 6, C.skin);
          p.rect(x + 7, top, 6, 2, thief ? C.ink : C.umber);
          if (thief) {
            p.rect(x + 7, top + 3, 6, 1, C.ink);
            p.rect(x + 14, top + 4, 3, 3, C.bone); // sack
          } else {
            p.rect(x + 3, top + 6, 4, 3, C.red); // basket
          }
          if (h.hit) p.rect(x + 7, top + 2, 6, 1, C.ink);
        }
        p.rect(x + 2, y + 11, 16, 1, lit);
      });
      if (pop) {
        const [x, y] = spot(pop.i);
        p.text(pop.n > 0 ? '+1' : '-2', x + 6, y, pop.n > 0 ? C.sodiumLight : C.red);
      }
      p.rect(0, p.h - 8, p.w, 8, C.red);
      p.center('BONK BEANIES', p.h - 7, C.paper);
    },
    down(x, y) {
      holes.forEach((h, i) => {
        const [hx, hy] = spot(i);
        if (x >= hx && x < hx + 20 && y >= hy && y < hy + 16 && h.kind) {
          const n = h.kind === 'thief' ? 1 : -2;
          bonks += n;
          if (h.kind === 'shopper') flash = 0.4;
          h.kind = null;
          h.hit = 0.3;
          pop = { i, n, left: 0.4 };
        }
      });
    },
    up() {},
  };
  return g;
}

const TOYS: { id: BuffKind; x: number; y: number; r: number; easy: boolean }[] = [
  { id: 'bat', x: 22, y: 50, r: 7, easy: true },
  { id: 'duck', x: 39, y: 50, r: 7, easy: true },
  { id: 'ball', x: 56, y: 50, r: 6, easy: true },
  { id: 'troll', x: 28, y: 64, r: 6, easy: true },
  { id: 'slap', x: 50, y: 64, r: 5, easy: false },
];

function toyIcon(p: Pen, id: BuffKind, x: number, y: number) {
  if (id === 'bat') (circle(p, x, y, 4, C.violet), p.rect(x - 6, y - 2, 4, 2, C.plum), p.rect(x + 3, y - 2, 4, 2, C.plum));
  else if (id === 'duck') (circle(p, x, y, 4, C.sodiumLight), p.rect(x + 3, y - 1, 3, 2, C.sodium));
  else if (id === 'troll') (p.rect(x - 3, y - 2, 6, 6, C.green), p.rect(x - 2, y - 5, 4, 3, C.skin), p.rect(x, y - 8, 1, 4, C.neon));
  else if (id === 'slap') (p.rect(x - 5, y - 1, 11, 3, C.neon), p.rect(x - 3, y - 1, 2, 3, C.ink), p.rect(x + 1, y - 1, 2, 3, C.sodium), p.rect(x - 6, y - 2, 1, 2, C.neon), p.rect(x + 6, y - 2, 1, 2, C.neon));
  else (circle(p, x, y, 4, C.teal), p.rect(x - 3, y, 6, 1, C.mint));
}

// ---- Claw v2: spots with gaps, hover to read, miss / slip / lift ----
export function clawV2(onGrab: (q: number, prize?: BuffKind) => boolean, grip = 0): Game {
  const items = TOYS.map((t) => ({ ...t, gone: false }));
  let x = 10, y = 8, phase: 'aim' | 'down' | 'up' | 'done' = 'aim';
  let hover: (typeof items)[number] | null = null;
  let got: BuffKind | null = null;
  let slipping: BuffKind | null = null;
  let hold = 0, slipY = 0;
  const g: Game = {
    over: false, q: 0,
    update(dt) {
      if (phase === 'down') {
        y += dt * 36;
        if (y >= 48) {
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
          } else {
            g.q = 0;
            onGrab(0);
          }
          phase = 'up';
        }
      }
      if (phase === 'up') {
        y -= dt * 28;
        if (slipping) slipY += dt * 40;
        if (y <= 8) ((phase = 'done'), (hold = 0.7));
      }
      if (phase === 'done' && (hold -= dt) <= 0) {
        g.over = true;
        g.label = got ? 'GOT ONE' : slipping ? 'SLIPPED' : 'MISS';
      }
    },
    draw(p) {
      p.rect(0, 0, p.w, p.h, C.navy);
      for (let i = 0; i < p.w; i += 8) p.rect(i, 0, 1, p.h, C.night);
      p.rect(0, 2, p.w, 2, C.stone);
      p.rect(0, 70, p.w, p.h - 70, C.plum);
      p.rect(1, 58, 12, 16, C.concrete);
      p.text('PRIZE', 1, 71, C.paper);
      for (const it of items) if (!it.gone) {
        circle(p, it.x, it.y + 1, it.r + 1, C.plum);
        toyIcon(p, it.id, it.x, it.y);
      }
      // claw
      const cx = Math.round(x), cy = Math.round(y);
      p.rect(cx, 4, 1, cy - 4, C.bone);
      p.rect(cx - 3, cy, 7, 2, C.stone);
      const open = phase === 'aim' || (phase === 'down' && y < 44);
      if (open) {
        p.rect(cx - 6, cy + 2, 2, 4, C.stone);
        p.rect(cx + 5, cy + 2, 2, 4, C.stone);
      } else {
        p.rect(cx - 2, cy + 2, 2, 5, C.stone);
        p.rect(cx + 1, cy + 2, 2, 5, C.stone);
      }
      if (got && (phase === 'up' || phase === 'done')) toyIcon(p, got, cx, cy + 8);
      if (slipping && phase !== 'done') toyIcon(p, slipping, cx + 4, Math.round(slipY));
      if (hover && phase === 'aim') {
        const tx = Math.min(p.w - 44, Math.max(2, hover.x - 8));
        const ty = Math.max(8, hover.y - 22);
        p.rect(tx, ty, 42, 16, C.night);
        p.rect(tx, ty, 42, 1, C.sodiumLight);
        p.text(BUFFS[hover.id].name.split(' ').slice(-1)[0], tx + 1, ty + 1, C.sodiumLight);
        p.text(hover.easy ? 'GRIP EASY' : 'GRIP HARD', tx + 1, ty + 8, hover.easy ? C.mint : C.stone);
      }
      p.rect(0, p.h - 7, p.w, 7, C.brick);
      p.center(phase === 'aim' ? 'HOVER, THEN GRAB' : got ? 'GOT ONE' : slipping ? 'SLIP!' : phase === 'done' ? 'MISS' : '', p.h - 6, C.paper);
    },
    move(mx, my) {
      if (phase !== 'aim') return;
      x = Math.max(8, Math.min(70, mx));
      hover = items.filter((it) => !it.gone).reduce((a, b) => (Math.hypot(b.x - mx, b.y - my) < Math.hypot((a?.x ?? 999) - mx, (a?.y ?? 999) - my) ? b : a), null as (typeof items)[number] | null);
      if (hover && Math.hypot(hover.x - mx, hover.y - my) > 12) hover = null;
    },
    down(mx) {
      if (phase !== 'aim') return;
      if (mx) x = Math.max(8, Math.min(70, mx));
      phase = 'down';
    },
    up() {},
  };
  return g;
}


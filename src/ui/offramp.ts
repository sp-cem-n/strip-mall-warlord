// The Off-Ramp's darts, pool and video poker at 280x176, seen in 2.5D. Rules and payouts unchanged from the 78-wide versions.
import { C } from '../art/palette';
import { oval, zoom } from './barscene';
import { circle, type Game, type Pen } from './machines';

// ---- Darts: the hand drifts; click when it's over the bull. Three darts. ----
// Darts: the board on the bar's back wall, under its own lamp, with the chalkboard beside it.
const BX0 = 140 - 39 * 2, BY0 = 92 - 37 * 2; // the board's old 78-wide space, drawn 2x
function dartsWall(p: Pen, now: number) {
  p.rect(0, 0, p.w, p.h, C.umber);
  for (let x = 0; x < p.w; x += 14) p.rect(x, 0, 1, p.h, C.ink);
  // the cabinet around the board, and its lamp
  p.rect(64, 6, 152, 166, C.ink).rect(66, 8, 148, 162, C.night);
  p.rect(64, 2, 152, 10, C.red).center('DARTS', 4, Math.floor(now * 2) % 2 ? C.paper : C.sodiumLight);
  for (let y = 12; y < 172; y += 4) (p.rect(68, y, 3, 2, C.plum), p.rect(209, y, 3, 2, C.plum));
  oval(p, 140, 92, 74, 74, C.asphalt);
  // the oche rail and a brass dart cup on the left
  p.rect(10, 120, 44, 6, C.tan).rect(10, 120, 44, 1, C.sodiumLight);
  p.rect(22, 104, 18, 16, C.sodium).rect(22, 104, 18, 2, C.sodiumLight);
  for (let k = 0; k < 3; k++) p.rect(26 + k * 5, 92, 1, 12, C.stone).rect(25 + k * 5, 88, 3, 5, [C.red, C.blue, C.green][k]);
}
// a dart: stuck = the flight end facing you; held = the whole dart, pointed in, in the hand
function dart(p: Pen, x: number, y: number, stuck: boolean) {
  x = Math.round(x), y = Math.round(y);
  if (stuck) return void p.rect(x, y, 2, 2, C.paper).rect(x + 2, y + 2, 3, 3, C.stone).rect(x + 5, y + 5, 3, 3, C.concrete).rect(x + 7, y + 4, 6, 2, C.neon).rect(x + 4, y + 7, 2, 6, C.neon).rect(x + 8, y + 8, 3, 3, C.red);
  p.rect(x - 2, y - 2, 2, 2, C.stone).rect(x, y, 6, 3, C.stone).rect(x + 6, y + 2, 5, 5, C.red).rect(x + 9, y + 1, 4, 2, C.neon);
  p.rect(x + 4, y + 4, 14, 12, C.skin).rect(x + 4, y + 4, 14, 2, C.tan); // the hand
}
function chalk(p: Pen, throws: string[], left: number, label: string) {
  p.rect(226, 24, 46, 92, C.umber).rect(228, 26, 42, 88, C.forest);
  p.text('DARTS', 238, 30, C.paper);
  p.rect(232, 37, 34, 1, C.bone);
  throws.forEach((t, i) => p.text(t, 236, 44 + i * 10, C.paper));
  for (let i = 0; i < left; i++) p.rect(236 + i * 9, 100, 6, 2, C.bone);
  if (label) (p.rect(0, p.h - 12, p.w, 12, C.ink), p.center(label, p.h - 9, C.sodiumLight, 1));
}
const DART_NUMS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const BOARD_R = 31;
function dartAt(dx: number, dy: number) {
  const d = Math.hypot(dx, dy);
  const seg = Math.floor(((Math.atan2(dx, -dy) / (2 * Math.PI) + 1) * 20 + 0.5)) % 20;
  if (d < 2.5) return { ring: 'bull' as const, d, seg, pts: 50, color: C.red };
  if (d < 5) return { ring: 'outer' as const, d, seg, pts: 25, color: C.green };
  const odd = seg % 2 === 1;
  if (d < 16) return { ring: 'single' as const, d, seg, pts: DART_NUMS[seg], color: odd ? C.bone : C.ink };
  if (d < 18.5) return { ring: 'treble' as const, d, seg, pts: DART_NUMS[seg] * 3, color: odd ? C.green : C.red };
  if (d < 25) return { ring: 'single' as const, d, seg, pts: DART_NUMS[seg], color: odd ? C.bone : C.ink };
  if (d < 27.5) return { ring: 'double' as const, d, seg, pts: DART_NUMS[seg] * 2, color: odd ? C.green : C.red };
  if (d < BOARD_R) return { ring: 'wire' as const, d, seg, pts: 0, color: C.night };
  return null;
}
// the board as horizontal runs of one color, worked out once
const BOARD_RUNS: [number, number, number, number][] = (() => {
  const out: [number, number, number, number][] = [];
  for (let y = -BOARD_R; y <= BOARD_R; y++) {
    let start = 0, col = -1;
    for (let x = -BOARD_R; x <= BOARD_R + 1; x++) {
      const c = x <= BOARD_R ? (dartAt(x, y)?.color ?? -1) : -1;
      if (c !== col) {
        if (col >= 0) out.push([start, y, x - start, col]);
        start = x;
        col = c;
      }
    }
  }
  return out;
})();
function drawBoard(p: Pen, cx: number, cy: number) {
  circle(p, cx, cy, BOARD_R + 2, C.umber);
  for (const [x, y, w, c] of BOARD_RUNS) p.rect(cx + x, cy + y, w, 1, c);
  for (let i = 0; i < 20; i += 5) {
    const a = (i / 20) * 2 * Math.PI;
    const n = String(DART_NUMS[i]);
    p.text(n, cx + Math.round(Math.sin(a) * 29) - n.length * 2, cy - Math.round(Math.cos(a) * 29) - 2, C.paper);
  }
}
export function darts(): Game {
  let t = 0, done = -1;
  const thrown: { x: number; y: number; pts: number; q: number; bull: boolean }[] = [];
  const CX = 39, CY = 37;
  const hand = () => [CX + Math.sin(t * 1.3) * 17 + Math.sin(t * 3.7) * 6, CY + Math.cos(t * 1.7) * 13 + Math.sin(t * 2.9) * 5] as const;
  const g: Game = {
    over: false, q: 0,
    update(dt) {
      t += dt;
      if (done >= 0 && (done += dt) > 1.2) g.over = true;
    },
    draw(p, now) {
      dartsWall(p, now);
      const z = zoom(p, BX0, BY0, 2);
      drawBoard(z, CX, CY);
      for (const d of thrown) dart(p, BX0 + d.x * 2, BY0 + d.y * 2, true);
      if (done < 0) {
        const [x, y] = hand();
        const sx = BX0 + x * 2, sy = BY0 + y * 2;
        p.rect(sx - 6, sy, 4, 1, C.sodiumLight).rect(sx + 3, sy, 4, 1, C.sodiumLight).rect(sx, sy - 6, 1, 4, C.sodiumLight).rect(sx, sy + 3, 1, 4, C.sodiumLight);
        dart(p, sx + 14, sy + 22, false);
      }
      chalk(p, thrown.map((d) => (d.bull ? 'BULL' : String(d.pts))), 3 - thrown.length, done >= 0 ? (g.label ?? '') : '');
    },
    down() {
      if (done >= 0) return;
      const [x, y] = hand();
      const hit = dartAt(x - CX, y - CY);
      const q = !hit ? 0 : hit.ring === 'bull' ? 1 : hit.ring === 'outer' ? 0.8 : hit.ring === 'treble' ? 0.7 : Math.max(0, 1 - hit.d / BOARD_R) * 0.5;
      thrown.push({ x, y, pts: hit?.pts ?? 0, q, bull: hit?.ring === 'bull' });
      if (thrown.length === 3) {
        const bulls = thrown.filter((d) => d.bull).length;
        g.q = bulls === 3 ? 1 : Math.min(0.95, thrown.reduce((a, d) => a + d.q, 0) / 3);
        g.score = thrown.reduce((a, d) => a + d.pts, 0);
        g.label = bulls === 3 ? 'TON-FIFTY' : `${g.score} SCORED`;
        done = 0;
      }
    },
    up() {},
  };
  return g;
}

// ---- Pool: six balls racked, six shots. Press on the table, pull back, let go. ----
// Pool: the table from the foot rail, under the green shade. The physics stay in the old 78x101 space; the screen projects it.
const PW = 78, PH = 101, TOP = 30, BOT = 154;
const half = (y: number) => 72 + (y / PH) * 46;
const SX = (x: number, y: number) => Math.round(140 + ((x - PW / 2) / (PW / 2)) * half(y));
const SY = (y: number) => Math.round(TOP + (y / PH) * (BOT - TOP));
const back = (sx: number, sy: number) => {
  const y = ((sy - TOP) / (BOT - TOP)) * PH;
  return [PW / 2 + ((sx - 140) / half(y)) * (PW / 2), y] as const;
};
function poolTable(p: Pen) {
  p.rect(0, 0, p.w, p.h, C.ink);
  for (let y = 0; y < p.h; y += 2) for (let x = (y % 4) * 2; x < p.w; x += 8) p.rect(x, y, 1, 1, C.night);
  // rails, felt, the diamonds on the rails
  for (let y = TOP - 8; y < BOT + 10; y++) {
    const f = (y - TOP) / (BOT - TOP), h = 72 + f * 46;
    p.rect(140 - h - 10 - f * 4, y, (h + 10 + f * 4) * 2, 1, y > BOT + 4 ? C.ink : C.umber);
    if (y >= TOP && y <= BOT) p.rect(140 - h, y, h * 2, 1, C.teal);
  }
  p.rect(140 - 82, TOP - 8, 164, 1, C.tan);
  for (let y = TOP + 2; y < BOT; y += 2) for (let x = 140 - half(((y - TOP) / (BOT - TOP)) * PH) + ((y / 2) % 2) * 3; x < 140 + half(((y - TOP) / (BOT - TOP)) * PH); x += 6) p.rect(x, y, 1, 1, C.forest);
  for (let k = 1; k < 4; k++) (p.rect(SX(PW * k / 4, -6), TOP - 5, 2, 1, C.bone), p.rect(SX(PW * k / 4, PH + 6), BOT + 6, 3, 1, C.bone));
  // the shade, hanging into the top of the frame
  p.rect(90, 0, 100, 5, C.forest).rect(96, 5, 88, 3, C.green).rect(90, 0, 100, 1, C.mint);
  for (let k = 0; k < 9; k++) p.rect(98 + k * 10, 8, 4, 2, C.sodiumLight);
}
const POCKETS = (w: number, h: number) => [[1, 1], [w - 2, 1], [0, h / 2], [w - 1, h / 2], [1, h - 2], [w - 2, h - 2]] as const;
const BALL_COLORS = [C.sodiumLight, C.blue, C.red, C.violet, C.sodium, C.ink];
export function pool(): Game {
  const W = PW, H = PH, R = 2.5;
  type Ball = { x: number; y: number; vx: number; vy: number; c: number; in: boolean; cue?: boolean };
  const balls: Ball[] = [];
  const rows = [[39], [36.4, 41.6], [33.8, 39, 44.2]];
  let k = 0;
  rows.forEach((row, i) => row.forEach((x) => balls.push({ x, y: 30 - i * 4.6, vx: 0, vy: 0, c: BALL_COLORS[k++], in: false })));
  const cue: Ball = { x: 39, y: 80, vx: 0, vy: 0, c: C.paper, in: false, cue: true };
  balls.push(cue);
  let shots = 6, aim: { x: number; y: number } | null = null, pull: { x: number; y: number } | null = null, end = -1, msg = '';
  const moving = () => balls.some((b) => !b.in && Math.hypot(b.vx, b.vy) > 0.5);
  const sunk = () => balls.filter((b) => b.in && !b.cue).length;
  const g: Game = {
    over: false, q: 0,
    update(dt) {
      for (let n = 0; n < 6; n++) {
        const h = dt / 6;
        for (const b of balls) {
          if (b.in) continue;
          b.x += b.vx * h;
          b.y += b.vy * h;
          const sp = Math.hypot(b.vx, b.vy);
          const f = Math.max(0, sp - 30 * h) / (sp || 1);
          b.vx *= f * (1 - 0.4 * h);
          b.vy *= f * (1 - 0.4 * h);
          for (const [px, py] of POCKETS(W, H)) if (Math.hypot(b.x - px, b.y - py) < 4.6) ((b.in = true), (b.vx = b.vy = 0), (msg = b.cue ? 'SCRATCH' : 'IN'));
          if (b.in) continue;
          if (b.x < R + 1) ((b.x = R + 1), (b.vx = Math.abs(b.vx) * 0.8));
          if (b.x > W - R - 1) ((b.x = W - R - 1), (b.vx = -Math.abs(b.vx) * 0.8));
          if (b.y < R + 1) ((b.y = R + 1), (b.vy = Math.abs(b.vy) * 0.8));
          if (b.y > H - R - 1) ((b.y = H - R - 1), (b.vy = -Math.abs(b.vy) * 0.8));
        }
        for (let i = 0; i < balls.length; i++)
          for (let j = i + 1; j < balls.length; j++) {
            const a = balls[i], b = balls[j];
            if (a.in || b.in) continue;
            const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
            if (d >= 2 * R || d === 0) continue;
            const nx = dx / d, ny = dy / d;
            const push = (2 * R - d) / 2;
            a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
            const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
            if (rel <= 0) continue;
            a.vx -= rel * nx * 0.96; a.vy -= rel * ny * 0.96; b.vx += rel * nx * 0.96; b.vy += rel * ny * 0.96;
          }
      }
      if (!moving()) {
        for (const b of balls) if (Math.hypot(b.vx, b.vy) <= 0.5) b.vx = b.vy = 0;
        if (cue.in && sunk() < 6) Object.assign(cue, { in: false, x: 39, y: 80, vx: 0, vy: 0 });
        if (end < 0 && (sunk() === 6 || shots === 0)) {
          end = 0;
          g.q = sunk() / 6;
          g.label = sunk() === 6 ? 'RAN THE RACK' : `${sunk()} DOWN`;
        }
      }
      if (end >= 0 && (end += dt) > 1.4) g.over = true;
    },
    draw(p) {
      poolTable(p);
      for (const [px, py] of POCKETS(W, H)) oval(p, SX(px, py), SY(py), 5 + (py / H) * 3, 3 + (py / H) * 2, C.ink);
      p.rect(SX(31, 74), SY(74), SX(47, 74) - SX(31, 74), 1, C.mint); // the head string
      for (const b of [...balls].sort((a, c) => a.y - c.y)) {
        if (b.in) continue;
        const x = SX(b.x, b.y), y = SY(b.y), r = Math.round(3 + (b.y / H) * 2);
        oval(p, x + 1, y + r - 1, r, 1, C.forest);
        circle(p, x, y, r, b.c);
        p.rect(x - 1, y - r + 1, 2, 1, b.c === C.ink ? C.concrete : C.paper);
      }
      if (aim && pull && !moving() && !cue.in) {
        const dx = aim.x - pull.x, dy = aim.y - pull.y, len = Math.min(36, Math.hypot(dx, dy));
        const ux = dx / (Math.hypot(dx, dy) || 1), uy = dy / (Math.hypot(dx, dy) || 1);
        const dot = (x: number, y: number, c: number, w = 1) => x >= 2 && y >= 2 && x < W - 2 && y < H - 2 && p.rect(SX(x, y), SY(y), w, w, c);
        for (let i = 4; i < 40; i += 3) dot(cue.x + ux * i, cue.y + uy * i, C.paper);
        for (let i = 0; i < 30; i++) dot(cue.x - ux * (4 + len / 2 + i), cue.y - uy * (4 + len / 2 + i), i < 3 ? C.blue : C.tan, 2);
        p.rect(258, 160 - Math.round(len * 2.4), 6, Math.round(len * 2.4), C.red);
      }
      p.rect(96, 160, 88, 13, C.ink).rect(98, 162, 84, 9, C.asphalt);
      p.text(`SHOTS ${shots}  ${sunk()}/6`, 104, 164, C.sodiumLight);
      if (msg && moving()) p.center(msg, 18, C.sodiumLight, 2);
      if (end >= 0) p.center(g.label ?? '', 18, C.sodiumLight, 2);
      else if (shots === 6 && !aim && !moving()) p.center('PRESS, PULL BACK, LET GO', 20, C.mint);
    },
    down(sx, sy) {
      const [x, y] = back(sx, sy);
      if (moving() || end >= 0 || shots <= 0) return;
      aim = { x, y };
      pull = { x, y };
    },
    move(sx, sy) {
      const [x, y] = back(sx, sy);
      if (aim) pull = { x, y };
    },
    up(sx, sy) {
      const [x, y] = back(sx, sy);
      if (!aim) return;
      const dx = aim.x - x, dy = aim.y - y, len = Math.min(36, Math.hypot(dx, dy));
      aim = pull = null;
      if (len < 3 || moving()) return;
      cue.vx = (dx / Math.hypot(dx, dy)) * len * 7;
      cue.vy = (dy / Math.hypot(dx, dy)) * len * 7;
      shots--;
      msg = '';
    },
  };
  return g;
}

// ---- Video Poker: Jacks or Better. Click cards to hold, then DRAW. ----
const SUITS = [
  [0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 0, 0, 1, 0, 0], // hearts
  [0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0], // diamonds, hollow so it can't read as a cross
  [0, 1, 1, 1, 0, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 0, 0], // clubs
  [0, 0, 1, 0, 0, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0], // spades
];
// Four-color deck: hearts red, diamonds blue, clubs green, spades black.
const SUIT_INK = [C.red, C.blue, C.forest, C.ink];
// The paytable shows what each payout tier covers, so a flush doesn't light up THREE OF A KIND.
const PAYTABLE = ['STR/ROYAL FLUSH', 'FULL HOUSE/QUADS', 'TRIPS/STR/FLUSH', 'JACKS/TWO PAIR'];
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export function handTier(cards: number[]): [number, string] {
  const r = cards.map((c) => c % 13).sort((a, b) => a - b);
  const flush = cards.every((c) => Math.floor(c / 13) === Math.floor(cards[0] / 13));
  const uniq = new Set(r).size === 5;
  const straight = uniq && (r[4] - r[0] === 4 || r.join() === '0,1,2,3,12');
  const counts = Object.values(r.reduce<Record<number, number>>((a, x) => ((a[x] = (a[x] ?? 0) + 1), a), {})).sort((a, b) => b - a);
  if (straight && flush) return [4, r[0] === 8 ? 'ROYAL FLUSH' : 'STRAIGHT FLUSH'];
  if (counts[0] === 4) return [3, 'FOUR OF A KIND'];
  if (counts[0] === 3 && counts[1] === 2) return [3, 'FULL HOUSE'];
  if (flush) return [2, 'FLUSH'];
  if (straight) return [2, 'STRAIGHT'];
  if (counts[0] === 3) return [2, 'THREE OF A KIND'];
  if (counts[0] === 2 && counts[1] === 2) return [1, 'TWO PAIR'];
  if (counts[0] === 2 && r.some((x, i) => x >= 9 && r[i + 1] === x)) return [1, 'JACKS OR BETTER'];
  return [0, 'NOTHING'];
}
// Video Poker: the bartop machine, glass up top with the paytable and five cards, the button deck along the bottom.
function pokerScreen(p: Pen, now: number, hand: number[] | null, held: boolean[], drawn: boolean, flip: number) {
  p.rect(0, 0, p.w, p.h, C.ink);
  p.rect(4, 2, 272, 146, C.asphalt).rect(10, 6, 260, 138, C.navy);
  for (let y = 6; y < 144; y += 2) p.rect(10, y, 260, 1, y % 4 ? C.navy : C.night);
  const [tier, name] = hand ? handTier(hand) : [-1, ''];
  PAYTABLE.forEach((n, i) => {
    const lit = drawn && tier === 4 - i;
    p.text(n, 24 + (i % 2) * 120, 12 + Math.floor(i / 2) * 9, lit ? (Math.floor(now * 6) % 2 ? C.sodiumLight : C.paper) : C.sodium);
    p.text(['X4', 'X3', 'X2', 'X1'][i], 100 + (i % 2) * 120, 12 + Math.floor(i / 2) * 9, lit ? C.paper : C.bone);
  });
  p.rect(20, 32, 240, 1, C.blue);
  for (let i = 0; i < 5; i++) {
    const x = 22 + i * 48, y = 46;
    if (!hand || (flip > 0 && !held[i] && drawn)) {
      p.rect(x, y, 40, 56, C.paper).rect(x + 2, y + 2, 36, 52, C.red);
      for (let k = 0; k < 6; k++) p.rect(x + 5, y + 6 + k * 8, 30, 3, C.brick);
      continue;
    }
    const c = hand[i], suit = Math.floor(c / 13), ink = SUIT_INK[suit];
    p.rect(x, y, 40, 56, C.paper).rect(x, y + 55, 40, 1, C.stone);
    p.text(RANKS[c % 13], x + 3, y + 3, ink, 2);
    const bits = SUITS[suit];
    for (let j = 0; j < 25; j++) if (bits[j]) p.rect(x + 10 + (j % 5) * 4, y + 24 + Math.floor(j / 5) * 4, 4, 4, ink);
    if (held[i]) p.rect(x + 2, y - 10, 36, 8, C.sodiumLight), p.text('HELD', x + 12, y - 9, C.ink);
  }
  p.center(drawn ? name : hand ? 'CLICK CARDS TO HOLD' : 'DEAL ME IN', 116, drawn ? C.sodiumLight : C.paper, drawn ? 2 : 1);
  // the button deck, tipped toward you
  for (let y = 150; y < 176; y++) p.rect(0 + (176 - y) / 3, y, p.w - (176 - y) / 1.5, 1, y === 150 ? C.stone : C.concrete);
  for (let i = 0; i < 5; i++) {
    const x = 24 + i * 34, on = !!hand && !drawn;
    p.rect(x, 156, 28, 12, C.ink).rect(x + 1, 157, 26, 9, held[i] ? C.sodiumLight : on ? C.paper : C.stone);
    p.text('HOLD', x + 6, 159, C.ink);
  }
  p.rect(200, 154, 60, 16, C.ink).rect(201, 155, 58, 12, hand && !drawn ? C.red : C.brick);
  p.text(drawn ? 'DONE' : 'DRAW', 222, 159, C.paper);
}
export function pokerIdle(p: Pen, t: number, extra: string) {
  pokerScreen(p, t, null, [false, false, false, false, false], false, 0);
  if (extra) p.center(extra, 130, C.mint);
}
export function poker(): Game {
  const deck = Array.from({ length: 52 }, (_, i) => i);
  for (let i = 51; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const hand = deck.splice(0, 5);
  const held = [false, false, false, false, false];
  let drawn = false, end = 0, flip = 0;
  const g: Game = {
    over: false, q: 0,
    update(dt) {
      flip = Math.max(0, flip - dt);
      if (drawn && (end += dt) > 1.8) g.over = true;
    },
    draw(p, now) {
      pokerScreen(p, now, hand, held, drawn, flip);
    },
    down(x, y) {
      if (drawn) return;
      const i = Math.floor((x - 22) / 48);
      const b = Math.floor((x - 24) / 34);
      if (y >= 154 && x < 194 && b >= 0 && b < 5) held[b] = !held[b];
      else if (y >= 36 && y < 104 && i >= 0 && i < 5 && x >= 22 + i * 48 && x < 62 + i * 48) held[i] = !held[i];
      else if (y >= 150 && x >= 200) {
        for (let i = 0; i < 5; i++) if (!held[i]) hand[i] = deck.shift()!;
        drawn = true;
        flip = 0.3;
        const [tier, name] = handTier(hand);
        g.q = tier / 4;
        g.label = name;
      }
    },
    up() {},
  };
  return g;
}

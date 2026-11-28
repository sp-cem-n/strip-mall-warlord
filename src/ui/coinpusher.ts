// Coin Pusher, the full table at 280x176: a chute along the top, the pusher block sliding at the back, the pile on a
// glass-sided field, gutters down the sides at the front and the win tray under the lip. Physics in game/pusher.ts.
import { C } from '../art/palette';
import { blockAt, DROP_Y, GUTTER_Y, land, pushStep, R, type PusherCoin, type PusherField } from '../game/pusher';
import type { Game, Pen } from './machines';

const W = 280, FY0 = 64, FY1 = 150, LIFT = 7; // field back and front edge (screen y); the block's height
const HAND = 5;
const hw = (y: number) => 76 + (y / 100) * 46; // half the field's width at depth y
const sx = (x: number, y: number) => W / 2 + ((x - 50) / 50) * hw(y);
const sy = (y: number) => FY0 + (y / 100) * (FY1 - FY0);
const worldX = (px: number) => 50 + ((px - W / 2) / hw(DROP_Y)) * 50;
let T = 0; // the block keeps its place between games
const bonusAt = () => 50 + 38 * Math.sin(T * 0.8); // the BONUS window that drifts along the back wall
const lit = () => T % 6 < 1.2; // it lights for a moment every six seconds
const BONUS = 5; // coins a window drop showers onto the block

function ellipse(p: Pen, cx: number, cy: number, rx: number, ry: number, c: number) {
  for (let y = -ry; y <= ry; y++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / ((ry + 0.8) * (ry + 0.8)))));
    p.rect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1, c);
  }
}
function coin(p: Pen, c: PusherCoin, lift = 0) {
  const x = sx(c.x, c.y), y = sy(c.y) - lift, rx = Math.max(3, Math.round((R / 50) * hw(c.y))), ry = Math.max(1, Math.round(rx * 0.42));
  const [body, hi, rim] = c.kind === 'rent' ? [C.green, C.mint, C.forest] : [C.sodium, C.sodiumLight, C.tan];
  ellipse(p, x, y + 1, rx, ry, rim);
  ellipse(p, x, y, rx, ry, body);
  p.rect(Math.round(x - rx / 2), Math.round(y - ry / 2), Math.max(1, Math.round(rx / 2)), 1, hi);
  if (c.kind === 'rent') p.rect(Math.round(x - 1), Math.round(y - 1), 2, 2, C.paper);
}
function rows(p: Pen, y0: number, y1: number, lift: number, color: (y: number) => number, x0 = 0, x1 = 100) {
  for (let py = Math.round(sy(y0) - lift); py < Math.round(sy(y1) - lift); py++) {
    const wy = ((py + lift - FY0) / (FY1 - FY0)) * 100;
    const a = sx(x0, wy), b = sx(x1, wy);
    p.rect(Math.round(a), py, Math.round(b - a), 1, color(wy));
  }
}

export function coinPusher(f: PusherField): Game {
  let hand = HAND, aim = 50, vx = 0, since = 9, rest = 0, off = 0, shower = 0;
  const air: { x: number; t: number }[] = []; // coins on their way down the chute
  const falling: { x: number; t: number; kind: PusherCoin['kind'] }[] = []; // coins tumbling into the tray
  const drop = () => {
    if (!hand || since < 0.28 || g.over) return;
    hand--, (since = 0), f.inn++;
    air.push({ x: aim, t: 0 });
    // dropped right in front of the BONUS window: a shower of house coins onto the block
    if (lit() && Math.abs(aim - bonusAt()) < 4) {
      for (let k = 0; k < BONUS; k++) f.coins.push({ x: Math.max(12, Math.min(88, aim + (k - 2) * 7)), y: 5 + (k % 2) * 6, top: true, kind: 'coin' });
      shower = 1;
    }
  };
  const g: Game = {
    over: false,
    q: 0,
    update(dt) {
      since += dt;
      shower = Math.max(0, shower - dt);
      aim = Math.max(8, Math.min(92, aim + vx * dt));
      const n = Math.ceil(dt / (1 / 60));
      for (let i = 0; i < n; i++) {
        const p0 = blockAt(T);
        T += dt / n;
        const p1 = blockAt(T);
        for (let k = air.length - 1; k >= 0; k--) if ((air[k].t += dt / n) >= 0.3) f.coins.push(land(air[k].x, p1)), air.splice(k, 1);
        const r = pushStep(f.coins, p0, p1);
        for (const c of r.off) (off++, f.out++, falling.push({ x: c.x, t: 0, kind: c.kind })), c.kind === 'rent' && (f.rentOut = true);
      }
      for (let k = falling.length - 1; k >= 0; k--) if ((falling[k].t += dt) > 0.5) falling.splice(k, 1);
      if (!hand && !air.length && (rest += dt) > 2.5 && !g.over) {
        g.over = true;
        g.q = Math.min(1, off / 8);
        g.label = f.rentOut ? 'THE RENT CHECK!' : `${off} OFF THE EDGE`;
        f.rentOut ??= false;
      }
    },
    draw(p, t) {
      const P = blockAt(T);
      p.rect(0, 0, W, p.h, C.ink);
      // marquee
      p.rect(0, 0, W, 13, C.plum);
      for (let i = 0; i < 34; i++) p.rect(4 + i * 8, 1, 3, 2, (i + Math.floor(t * 5)) % 3 ? C.violet : C.sodiumLight).rect(4 + i * 8, 10, 3, 2, (i + Math.floor(t * 5)) % 3 ? C.sodiumLight : C.violet);
      p.center('COIN PUSHER', 4, C.paper);
      // back wall, chute rail, the chute
      p.rect(0, 13, W, FY0 - 13, C.night);
      for (let i = 0; i < 7; i++) p.rect(30 + i * 38, 30, 20, FY0 - 34, C.navy);
      const bx = Math.round(sx(bonusAt(), DROP_Y));
      p.rect(bx - 12, 32, 25, 12, shower > 0 && Math.floor(t * 10) % 2 ? C.paper : lit() ? C.sodium : C.umber).rect(bx - 11, 33, 23, 10, C.ink).text('BONUS', bx - 9, 35, shower > 0 ? C.paper : lit() ? C.sodiumLight : C.asphalt);
      p.rect(36, 19, W - 72, 3, C.concrete).rect(36, 19, W - 72, 1, C.stone);
      const cx = Math.round(sx(aim, DROP_Y));
      p.rect(cx - 8, 15, 17, 10, C.tan).rect(cx - 7, 16, 15, 8, C.sodium).rect(cx - 4, 22, 9, 2, C.ink);
      if (hand) ellipse(p, cx, 19, 3, 1, C.sodiumLight);
      // where a drop lands, a faint sodium line across the field
      // field: walls at the back half, gutters at the front
      rows(p, 0, 100, 0, (y) => (Math.floor(y / 8) % 2 ? C.navy : C.blue));
      rows(p, GUTTER_Y, 100, 0, () => C.ink, 0, 7);
      rows(p, GUTTER_Y, 100, 0, () => C.ink, 93, 100);
      rows(p, 0, GUTTER_Y, 0, () => C.concrete, 0, 7);
      rows(p, 0, GUTTER_Y, 0, () => C.concrete, 93, 100);
      const ly = Math.round(sy(DROP_Y + R));
      if (P < DROP_Y - R) p.rect(Math.round(sx(8, DROP_Y + R)), ly, Math.round(sx(92, DROP_Y + R) - sx(8, DROP_Y + R)), 1, C.teal);
      // the block: its top, the coins riding it, its face
      rows(p, 0, P, LIFT, (y) => (Math.floor(y / 5) % 2 ? C.stone : C.bone), 7, 93);
      const top = f.coins.filter((c) => c.top).sort((a, b) => a.y - b.y);
      for (const c of top) coin(p, c, LIFT);
      const fy = Math.round(sy(P));
      p.rect(Math.round(sx(7, P)), fy - LIFT, Math.round(sx(93, P) - sx(7, P)), LIFT, C.asphalt).rect(Math.round(sx(7, P)), fy - LIFT, Math.round(sx(93, P) - sx(7, P)), 1, C.sodium);
      // the pile, back to front
      for (const c of f.coins.filter((c) => !c.top).sort((a, b) => a.y - b.y)) coin(p, c);
      // coins in the air
      for (const a of air) {
        const k = a.t / 0.3, x = sx(a.x, DROP_Y), y = 20 + k * (sy(DROP_Y) - 20);
        ellipse(p, x, y, 3 + Math.round(k * 3), 1 + Math.round(k), C.sodiumLight);
      }
      // the lip and the win tray
      p.rect(sx(0, 100) - 2, FY1, sx(100, 100) - sx(0, 100) + 4, 3, C.stone).rect(sx(0, 100) - 2, FY1, sx(100, 100) - sx(0, 100) + 4, 1, C.paper);
      p.rect(0, FY1 + 3, W, p.h - FY1 - 3, C.brick);
      p.rect(90, FY1 + 7, 100, p.h - FY1 - 9, C.ink).center('WIN', FY1 + 12, C.umber);
      for (const fl of falling) ellipse(p, sx(fl.x, 100), FY1 + 4 + fl.t * 30, 6, 2, fl.kind === 'rent' ? C.green : C.sodiumLight);
      p.text('COINS', 8, FY1 + 9, C.bone);
      for (let i = 0; i < HAND; i++) ellipse(p, 12 + i * 12, FY1 + 19, 4, 2, i < hand ? C.sodiumLight : C.umber);
      p.text(`${off} OFF THE EDGE`, 196, FY1 + 9, off ? C.mint : C.bone);
      if (!f.coins.some((c) => c.kind === 'rent')) p.text('RENT CHECK SOON', 196, FY1 + 17, C.stone);
    },
    down(x) {
      aim = Math.max(8, Math.min(92, worldX(x)));
      drop();
    },
    up() {},
    move(x) {
      aim = Math.max(8, Math.min(92, worldX(x)));
    },
    key(k, down) {
      const d = k === 'ArrowLeft' || k === 'a' || k === 'A' ? -1 : k === 'ArrowRight' || k === 'd' || k === 'D' ? 1 : 0;
      if (d) vx = down ? d * 70 : vx === d * 70 ? 0 : vx;
      else if (down && (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W')) drop();
    },
  };
  return g;
}

// Night Shift, the full table at 280x176: the backglass on the left, a 2.5D playfield in the middle, the rule card on the right.
// Table units: x 0..100, y 0..170 (the drain at the bottom). Ball r 2.5. Flippers on A/D, the arrows, or a click either side.
// The shots: three top lanes (9 TO 5: light all three for a bonus multiplier and OVERTIME, the lit left orbit), three pops,
// the SHIFT standups (all five light the lock), the time-clock ramp (punch in: 20s of double scoring; with the lock lit, multiball).
import { C } from '../art/palette';
import { HOUSE_SCORES, PINBALL_TOP } from '../game/room';
import { circle, type Game, type Pen } from './machines';

type V = [number, number];
type Seg = [number, number, number, number];
const BR = 2.5, G = 150, MAXV = 320;
const proj = (x: number, y: number): V => {
  const k = 0.82 + (0.18 * y) / 170;
  return [140 + (x - 47) * 1.36 * k, 3 + y * 1.0];
};
// the walls
const WALLS: Seg[] = [
  [4, 30, 10, 14], [10, 14, 22, 5], [22, 5, 40, 2], [40, 2, 70, 2], [70, 2, 84, 6], [84, 6, 92, 14], [92, 14, 97, 26], [97, 26, 97, 170],
  [4, 30, 4, 170], [90, 30, 90, 166],
  [10, 118, 10, 138], [10, 138, 28, 145.8], [84, 118, 84, 138], [84, 138, 66, 145.8], // inlane guides
  [17, 112, 17, 128], [17, 128, 27, 134], [77, 112, 77, 128], [77, 128, 67, 134], // slingshot backs
  [28, 10, 28, 18], [40, 10, 40, 18], [52, 10, 52, 18], [64, 10, 64, 18], // top lane posts
  [12, 76, 12, 104], // behind the SHIFT bank
  [74, 70, 74, 84], [84, 66, 84, 84], // the ramp's mouth
];
const SLINGS: Seg[] = [[17, 112, 27, 134], [77, 112, 67, 134]];
const POPS = [[36, 40], [56, 36], [46, 54]] as const;
const LANES = [34, 46, 58];
const LANE_NAMES = ['9', 'TO', '5'];
const SHIFT = 'SHIFT';
const RAMP_PATH: V[] = [[79, 66], [80, 40], [74, 20], [58, 14], [30, 18], [16, 34], [10, 70], [13.5, 112]]; // up the right, round the top, down to the left inlane
const ORBIT_PATH: V[] = [[8, 58], [7, 30], [16, 10], [40, 4], [70, 5], [86, 14], [86, 40]];
const FLIPPERS = [{ px: 30, py: 147, side: -1 }, { px: 64, py: 147, side: 1 }] as const;
const FLEN = 16;

function line(p: Pen, a: V, b: V, c: number, w = 1) {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
  for (let i = 0; i <= n; i++) p.rect(Math.round(a[0] + ((b[0] - a[0]) * i) / n - w / 2), Math.round(a[1] + ((b[1] - a[1]) * i) / n - w / 2), w, w, c);
}
const along = (path: V[], k: number): V => {
  const lens = path.slice(1).map((q, i) => Math.hypot(q[0] - path[i][0], q[1] - path[i][1]));
  let d = k * lens.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i]) return [path[i][0] + ((path[i + 1][0] - path[i][0]) * d) / lens[i], path[i][1] + ((path[i + 1][1] - path[i][1]) * d) / lens[i]];
    d -= lens[i];
  }
  return path[path.length - 1];
};

interface Ball { x: number; y: number; vx: number; vy: number; still?: number; ride?: { path: V[]; t: number; dur: number; out: V; then: () => void } }

export function nightShift(): Game {
  const balls: Ball[] = [];
  let left = 3, score = 0, wait = 0.6, queue = 1, clock = 0, overtime = 0, mult = 1, flash = '', flashT = 0, multiball = false;
  const lanes = [false, false, false], letters = [false, false, false, false, false];
  let lock = false;
  const pops = POPS.map(() => 0);
  const fl = FLIPPERS.map(() => ({ on: false, a: 0, w: 0 })); // a: 0 down .. 1 up
  const add = (n: number) => (score += n * (clock > 0 ? 2 : 1));
  const said: Record<string, number> = {}; // what the table called out, for the headless test
  const say = (s: string) => ((flash = s), (flashT = 1.6), (said[s.split(' ')[0]] = (said[s.split(' ')[0]] ?? 0) + 1));
  const launch = () => balls.push({ x: 93.5, y: 160, vx: 0, vy: -245 - Math.random() * 20 });
  const flipSeg = (i: number): Seg => {
    const f = FLIPPERS[i], a = fl[i].a;
    const ang = f.side < 0 ? 0.52 - a * 1.0 : Math.PI - 0.52 + a * 1.0;
    return [f.px, f.py, f.px + Math.cos(ang) * FLEN, f.py + Math.sin(ang) * FLEN];
  };
  const hitSeg = (b: Ball, s: Seg, e: number, kick = 0, sv?: (cx: number, cy: number) => V) => {
    const ex = s[2] - s[0], ey = s[3] - s[1], l2 = ex * ex + ey * ey;
    const u = Math.max(0, Math.min(1, ((b.x - s[0]) * ex + (b.y - s[1]) * ey) / l2));
    const cx = s[0] + ex * u, cy = s[1] + ey * u, dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy);
    if (d >= BR || d === 0) return false;
    const nx = dx / d, ny = dy / d;
    b.x = cx + nx * BR, b.y = cy + ny * BR;
    const [svx, svy] = sv ? sv(cx, cy) : [0, 0];
    const rvx = b.vx - svx, rvy = b.vy - svy, vn = rvx * nx + rvy * ny;
    if (vn < 0) (b.vx -= (1 + e) * vn * nx), (b.vy -= (1 + e) * vn * ny);
    if (kick) (b.vx += nx * kick), (b.vy += ny * kick);
    return true;
  };
  const ride = (b: Ball, path: V[], dur: number, out: V, then: () => void) => (b.ride = { path, t: 0, dur, out, then });
  const g: Game = {
    over: false,
    q: 0,
    score: 0,
    update(dt) {
      flashT = Math.max(0, flashT - dt);
      clock = Math.max(0, clock - dt);
      overtime = Math.max(0, overtime - dt);
      for (let i = 0; i < 3; i++) pops[i] = Math.max(0, pops[i] - dt);
      if (queue > 0 && (wait -= dt) <= 0) (launch(), queue--, (wait = 0.5));
      const sub = 8, h = dt / sub;
      for (let k = 0; k < sub; k++) {
        for (const f of fl) {
          const a0 = f.a;
          f.a = Math.max(0, Math.min(1, f.a + (f.on ? 14 : -9) * h));
          f.w = (f.a - a0) / h; // radians a second (the stroke is 1 radian), for the hit
        }
        for (let bi = balls.length - 1; bi >= 0; bi--) {
          const b = balls[bi];
          if (b.ride) {
            const r = b.ride;
            if ((r.t += h) >= r.dur) {
              const [x, y] = r.path[r.path.length - 1];
              (b.x = x), (b.y = y), (b.vx = r.out[0]), (b.vy = r.out[1]);
              b.ride = undefined;
              r.then();
            } else [b.x, b.y] = along(r.path, r.t / r.dur);
            continue;
          }
          b.vy += G * h;
          // a ball balanced dead still on a post gets the cabinet's shake
          b.still = Math.hypot(b.vx, b.vy) < 4 ? (b.still ?? 0) + h : 0;
          if (b.still > 1.2) (b.vx += (Math.random() < 0.5 ? -1 : 1) * 15), (b.still = 0);
          const sp = Math.hypot(b.vx, b.vy);
          if (sp > MAXV) (b.vx *= MAXV / sp), (b.vy *= MAXV / sp);
          b.x += b.vx * h;
          b.y += b.vy * h;
          for (const w of WALLS) hitSeg(b, w, 0.45);
          SLINGS.forEach((s) => hitSeg(b, s, 0.5, 70) && add(10));
          POPS.forEach(([px, py], i) => {
            const dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy);
            if (d < 5 + BR && d > 0) {
              const nx = dx / d, ny = dy / d;
              (b.x = px + nx * (5 + BR)), (b.y = py + ny * (5 + BR));
              const s2 = Math.max(110, Math.hypot(b.vx, b.vy));
              (b.vx = nx * s2), (b.vy = ny * s2);
              if (pops[i] <= 0) add(300);
              pops[i] = 0.15;
            }
          });
          fl.forEach((f, i) => {
            const F = FLIPPERS[i];
            hitSeg(b, flipSeg(i), 0.25, 0, (cx, cy) => {
              const w = f.w * F.side; // rad/s, screen coords (y down)
              const rx = cx - F.px, ry = cy - F.py;
              return [-w * ry, w * rx];
            });
          });
          // the SHIFT bank: five standups on the left wall
          if (b.x < 12 + BR + 0.5 && b.y > 77 && b.y < 103 && b.vx < 0.1) {
            const i = Math.min(4, Math.floor((b.y - 77) / 5.2));
            if (!letters[i]) {
              letters[i] = true;
              add(750);
              if (letters.every(Boolean)) (letters.fill(false), (lock = true), add(3000), say('LOCK IS LIT'));
            } else add(100);
          }
          // the top lanes
          if (b.y > 10 && b.y < 18 && b.vy > 0) {
            const i = LANES.findIndex((x) => Math.abs(b.x - x) < 5);
            if (i >= 0 && !lanes[i]) {
              lanes[i] = true;
              add(500);
              if (lanes.every(Boolean)) (lanes.fill(false), (mult = Math.min(5, mult + 1)), (overtime = 25), add(2000), say(`OVERTIME  BONUS ${mult}X`));
            }
          }
          // the time-clock ramp
          if (b.x > 74 && b.x < 84 && b.y > 66 && b.y < 74 && b.vy < -50) {
            ride(b, RAMP_PATH, 0.9, [8, 60], () => {
              add(multiball ? 10000 : 2500);
              if (lock && !multiball) (lock = false), (multiball = true), (queue += 2), (wait = 0.3), say('MULTIBALL');
              else if (multiball) say('JACKPOT');
              else if (clock <= 0) say('CLOCKED IN  2X');
              clock = 20;
            });
          }
          // the left orbit
          else if (b.x < 12 && b.y > 56 && b.y < 66 && b.vy < -60) {
            ride(b, ORBIT_PATH, 0.7, [-30, 40], () => {
              add(overtime > 0 ? 5000 : 1000);
              if (overtime > 0) say('OVERTIME 5000');
            });
          }
          if (b.y > 174) {
            balls.splice(bi, 1);
            if (!balls.length && queue === 0) {
              add(1000 * mult * (letters.filter(Boolean).length + lanes.filter(Boolean).length));
              (multiball = false), (clock = 0), (mult = 1);
              if (--left <= 0) {
                (g.over = true), (g.score = score), (g.q = Math.min(1, score / PINBALL_TOP)), (g.label = `${score}`);
              } else (queue = 1), (wait = 1);
            } else if (balls.length === 1 && multiball && queue === 0) multiball = false;
          }
        }
      }
    },
    draw(p, t) {
      p.rect(0, 0, p.w, p.h, C.ink);
      // backglass
      p.rect(2, 2, 72, 172, C.plum).rect(4, 4, 68, 168, C.night);
      p.text('NIGHT', 14, 10, C.neon, 2);
      p.text('SHIFT', 14, 22, C.sodiumLight, 2);
      // the time clock
      circle(p, 38, 52, 13, C.bone);
      circle(p, 38, 52, 11, C.paper);
      const ang = t * (clock > 0 ? 3 : 0.4);
      line(p, [38, 52], [38 + Math.cos(ang) * 9, 52 + Math.sin(ang) * 9], C.ink);
      line(p, [38, 52], [38 + Math.cos(ang / 12) * 6, 52 + Math.sin(ang / 12) * 6], C.red);
      p.text(String(score), 38 - String(score).length * 4 + 1, 74, C.sodiumLight, 2);
      p.text(`BALL ${Math.min(3, 4 - left)}`, 8, 92, C.bone);
      p.text(`BONUS ${mult}X`, 8, 100, C.bone);
      p.text(clock > 0 ? `2X ${Math.ceil(clock)}` : 'ON THE CLOCK', 8, 110, clock > 0 ? C.sodiumLight : C.concrete);
      p.text(overtime > 0 ? `OVERTIME ${Math.ceil(overtime)}` : 'OVERTIME', 8, 118, overtime > 0 ? C.mint : C.concrete);
      p.text(lock ? 'LOCK LIT' : multiball ? 'MULTIBALL' : 'LOCK', 8, 126, lock || multiball ? C.neon : C.concrete);
      if (flashT > 0 && Math.floor(t * 6) % 2) p.rect(6, 138, 64, 12, C.ink).text(flash.slice(0, 15), 8, 142, C.sodiumLight);
      p.text('A D OR TAP', 10, 160, C.asphalt);
      // the playfield
      for (let y = 0; y < 172; y++) {
        const [a] = proj(2, y), [b] = proj(99, y), [c] = proj(90, y);
        p.rect(Math.round(a) - 2, Math.round(3 + y), Math.round(b - a) + 4, 1, C.umber); // the cabinet rails
        p.rect(Math.round(a), Math.round(3 + y), Math.round(b - a), 1, C.navy);
        if (y > 28) p.rect(Math.round(c) + 1, Math.round(3 + y), Math.round(b - c) - 1, 1, C.night); // the shooter lane
        if (y % 8 === 0) for (let x = 8; x < 88; x += 8) p.rect(Math.round(proj(x, y)[0]), Math.round(3 + y), 1, 1, C.blue);
      }
      const L = (s: Seg, c: number, w = 1) => line(p, proj(s[0], s[1]), proj(s[2], s[3]), c, w);
      // the lane and the clock-face art on the glass
      const [ccx, ccy] = proj(46, 92);
      circle(p, Math.round(ccx), Math.round(ccy), 14, C.plum);
      circle(p, Math.round(ccx), Math.round(ccy), 12, C.night);
      for (let i = 0; i < 12; i++) p.rect(Math.round(ccx + Math.cos((i * Math.PI) / 6) * 10), Math.round(ccy + Math.sin((i * Math.PI) / 6) * 10), 1, 1, C.violet);
      // the ramp (raised, a plum track) and the orbit lane
      for (const [w, hgt, c] of [[8, 5, C.stone], [6, 3, clock > 0 ? C.violet : C.plum]] as const)
        for (let i = 0; i <= 80; i++) {
          const [x, y] = proj(...along(RAMP_PATH, i / 80));
          p.rect(Math.round(x - w / 2), Math.round(y) - 6 + (5 - hgt) / 2, w, hgt, c);
        }
      for (let i = 0; i < 30; i++) {
        const [x, y] = proj(...along(ORBIT_PATH, i / 30));
        p.rect(Math.round(x), Math.round(y), 2, 1, overtime > 0 ? C.mint : C.asphalt);
      }
      for (const w of WALLS) L(w, C.stone, 2);
      for (const s of SLINGS) L(s, C.red, 2);
      // top lanes
      LANES.forEach((x, i) => {
        const [lx, ly] = proj(x, 14);
        p.text(LANE_NAMES[i], Math.round(lx) - LANE_NAMES[i].length * 2, Math.round(ly) - 2, lanes[i] ? C.sodiumLight : C.concrete);
      });
      // SHIFT standups
      for (let i = 0; i < 5; i++) {
        const [sx, sy] = proj(13, 79 + i * 5.2);
        p.rect(Math.round(sx), Math.round(sy) - 2, 3, 4, letters[i] ? C.mint : C.bone);
        p.text(SHIFT[i], Math.round(sx) + 5, Math.round(sy) - 2, letters[i] ? C.mint : C.concrete);
      }
      // ramp mouth sign
      const [rx, ry] = proj(79, 82);
      p.rect(Math.round(rx) - 7, Math.round(ry), 15, 6, lock ? C.neon : clock > 0 ? C.sodiumLight : C.sodium).text(lock ? 'LOK' : 'IN', Math.round(rx) - (lock ? 5 : 3), Math.round(ry) + 1, C.ink);
      // pops: raised drums
      POPS.forEach(([x, y], i) => {
        const [px, py] = proj(x, y);
        circle(p, Math.round(px), Math.round(py), 6, C.brick);
        circle(p, Math.round(px), Math.round(py) - 2, 6, pops[i] > 0 ? C.paper : C.red);
        circle(p, Math.round(px), Math.round(py) - 2, 3, pops[i] > 0 ? C.sodiumLight : C.neon);
      });
      // flippers
      fl.forEach((_, i) => {
        const s = flipSeg(i);
        L(s, C.paper, 3);
        const [ax, ay] = proj(s[0], s[1]);
        p.rect(Math.round(ax) - 1, Math.round(ay) - 1, 3, 3, C.red);
      });
      // balls (a shadow, then the ball; riding the ramp, it's up off the glass)
      for (const b of balls) {
        const [x, y] = proj(b.x, b.y), up = b.ride && b.ride.path === RAMP_PATH ? 4 : 0;
        circle(p, Math.round(x) + 1, Math.round(y) + 1, 3, C.ink);
        circle(p, Math.round(x), Math.round(y) - up, 3, C.stone);
        circle(p, Math.round(x), Math.round(y) - up, 2, C.paper);
        p.rect(Math.round(x) - 1, Math.round(y) - up - 1, 1, 1, C.paper);
      }
      // rule card and the house scores
      p.rect(206, 2, 72, 172, C.umber).rect(208, 4, 68, 168, C.bone);
      p.text('RULES', 222, 8, C.brick);
      ['RAMP: CLOCK', 'IN, 2X 20S', '9 TO 5: BONUS', 'UP, OVERTIME', 'ORBIT 5000', 'SHIFT: LOCK', 'LOCK + RAMP:', 'MULTIBALL'].forEach((s, i) => p.text(s, 211, 18 + i * 8, C.ink));
      p.text('HIGH SCORES', 211, 92, C.brick);
      HOUSE_SCORES.slice().reverse().forEach(([n, v], i) => p.text(`${n} ${v / 1000}K`, 213, 102 + i * 8, C.ink));
      p.text('3 BALLS', 222, 158, C.tan);
    },
    down(x) {
      fl[x < 140 ? 0 : 1].on = true;
      rotate();
    },
    up() {
      fl[0].on = fl[1].on = false;
    },
    key(k, down) {
      const low = k.toLowerCase();
      if (low === 'a' || k === 'ArrowLeft') ((fl[0].on = down), down && rotate());
      if (low === 'd' || k === 'ArrowRight') ((fl[1].on = down), down && rotate());
    },
  };
  Object.assign(g, { _dbg: () => balls, _said: said }); // for the headless table test
  // a flipper press shifts the lit top lanes, like the real thing
  function rotate() {
    if (lanes.every(Boolean) || !lanes.some(Boolean)) return;
    lanes.unshift(lanes.pop()!);
  }
  return g;
}

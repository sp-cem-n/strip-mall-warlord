// The Off-Ramp's Foosball (the table from your end, first to five) and Bar Trivia (a countertop touchscreen, five questions), at 280x176.
import { C } from '../art/palette';
import { backBar } from './barscene';
import { type Game, type Pen } from './machines';

// ---- Foosball: rows from the top are their goalie, your forwards, their forwards, your goalie. Move to slide your rods, click to shoot. ----
const ROWS = [
  { y: 10, red: true, xs: [27, 51] },
  { y: 30, red: false, xs: [13, 39, 65] },
  { y: 70, red: true, xs: [13, 39, 65] },
  { y: 90, red: false, xs: [27, 51] },
];
const MOUTH = [27, 51];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
// 2.5D at 280x176: the far end (their goal) is narrower; the near rods are bigger. Logic stays in flat table units (78 x 100).
const S = 2.7; // screen pixels per table unit at the near end
const T = (x: number, y: number) => {
  const k = (0.66 + 0.34 * (y / 100)) * S;
  return { x: 140 + (x - 39) * k, y: 22 + y * 1.46, k };
};
function table(p: Pen) {
  p.rect(0, 0, p.w, p.h, C.ink);
  for (let y = 0; y < p.h; y += 2) for (let x = (y % 4) * 2; x < p.w; x += 8) p.rect(x, y, 1, 1, C.night);
  for (let y = -6; y <= 106; y++) {
    const l = T(0, y), r = T(78, y), row = Math.round(l.y), wall = 5 + y / 25;
    p.rect(Math.round(l.x - wall), row, Math.round(r.x - l.x + wall * 2), 2, y < 0 || y > 100 ? C.umber : C.tan); // the cabinet
    if (y >= 0 && y <= 100) p.rect(Math.round(l.x), row, Math.round(r.x - l.x), 2, y % 10 < 5 ? C.forest : C.green); // mowed stripes
  }
  p.rect(Math.round(T(0, -6).x - 5), Math.round(T(0, -6).y), Math.round(T(78, -6).x - T(0, -6).x + 10), 1, C.sodium);
  const mid = T(0, 50), midR = T(78, 50);
  p.rect(Math.round(mid.x), Math.round(mid.y), Math.round(midR.x - mid.x), 1, C.paper);
  for (let a = 0; a < 48; a++) {
    const c = T(39 + Math.cos((a / 48) * Math.PI * 2) * 8, 50 + Math.sin((a / 48) * Math.PI * 2) * 8);
    p.rect(Math.round(c.x), Math.round(c.y), 1, 1, C.paper);
  }
  const g0 = T(MOUTH[0], 0), g1 = T(MOUTH[1], 0), n0 = T(MOUTH[0], 100), n1 = T(MOUTH[1], 100);
  p.rect(Math.round(g0.x), Math.round(g0.y) - 6, Math.round(g1.x - g0.x), 7, C.ink).rect(Math.round(n0.x), Math.round(n0.y), Math.round(n1.x - n0.x), 9, C.ink);
}
// the bead counters over each end: blue slid across for you, red for them
function beads(p: Pen, me: number, them: number) {
  for (const [y, n, c] of [[30, them, C.red], [150, me, C.blue]] as const) {
    p.rect(8, y + 3, 58, 1, C.stone);
    for (let i = 0; i < 5; i++) p.rect(i < n ? 56 - i * 8 : 10 + i * 8, y, 6, 7, c).rect(i < n ? 56 - i * 8 : 10 + i * 8, y, 6, 1, C.paper);
  }
}
function rods(p: Pen, blue: number, red: number) {
  for (const r of ROWS) {
    const off = r.red ? red : blue, l = T(-14 + off, r.y), rr = T(92 + off, r.y), th = Math.max(1, Math.round(r.y / 50));
    p.rect(Math.round(l.x), Math.round(l.y) - 1, Math.round(rr.x - l.x), th, C.stone); // the rod, through the walls
    const hx = r.red ? Math.round(l.x) - 12 : Math.round(rr.x); // handles: theirs out the left, yours out the right
    p.rect(hx, Math.round(rr.y) - 3, 12, 5 + th, C.ink).rect(hx + 1, Math.round(rr.y) - 2, 10, 3 + th, r.red ? C.brick : C.navy);
    for (const x of r.xs) {
      const m = T(x + off, r.y);
      const w = Math.round(2.4 * m.k), h = Math.round(5.5 * m.k), top = Math.round(m.y) - h + 2;
      p.rect(Math.round(m.x) - Math.floor(w / 2), top + 3, w, h - 3, r.red ? C.red : C.blue).rect(Math.round(m.x) - Math.floor(w / 2), top + 3, w, 1, r.red ? C.neon : C.paper);
      p.rect(Math.round(m.x) - Math.floor(w / 2) + 1, top - 1, w - 2, 4, C.skin).rect(Math.round(m.x) - Math.floor(w / 2) + 1, top - 1, w - 2, 1, r.red ? C.ink : C.umber); // head
      p.rect(Math.round(m.x) - Math.floor(w / 2), Math.round(m.y) + 2, w, 2, C.ink); // the foot
    }
  }
}
export function foos(): Game {
  let me = 0, them = 0, blue = 0, red = 0, kick = 0, pause = 1, end = -1, msg = 'FIRST TO 5', keyL = false, keyR = false;
  const ball = { x: 39, y: 50, vx: 0, vy: 0 };
  const hitCool = [0, 0, 0, 0];
  const serve = (down: boolean) => {
    Object.assign(ball, { x: 39, y: 50, vx: (Math.random() - 0.5) * 40, vy: down ? 30 : -30 });
    pause = 0.8;
  };
  serve(Math.random() < 0.5);
  const goal = (mine: boolean) => {
    if (mine) me++;
    else them++;
    msg = mine ? 'GOAL' : 'THEIRS';
    if (me >= 5 || them >= 5) {
      g.q = me >= 5 ? 1 - them * 0.1 : me * 0.1;
      g.score = me;
      g.label = `${me}-${them}${me >= 5 ? ' WIN' : ''}`;
      end = 0;
    } else serve(mine);
  };
  const g: Game = {
    over: false, q: 0,
    update(dt) {
      if (end >= 0) return void ((end += dt) > 1.5 && (g.over = true));
      kick = Math.max(0, kick - dt);
      if (keyL || keyR) blue = clamp(blue + (keyR ? 40 : -40) * dt, -12, 12);
      // their rods chase the ball, not quite fast enough
      const near = ROWS[ball.vy < 0 ? 0 : 2].xs.reduce((a, x) => (Math.abs(x + red - ball.x) < Math.abs(a + red - ball.x) ? x : a));
      red += clamp(ball.x - (near + red), -32 * dt, 32 * dt);
      red = clamp(red, -12, 12);
      if (pause > 0) return void (pause -= dt);
      if (pause <= 0) msg = '';
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      if (ball.x < 2 || ball.x > 76) ((ball.vx = -ball.vx), (ball.x = clamp(ball.x, 2, 76)));
      if (ball.y <= 1) {
        if (ball.x >= MOUTH[0] && ball.x <= MOUTH[1]) return goal(true);
        ((ball.vy = Math.abs(ball.vy)), (ball.y = 1));
      }
      if (ball.y >= 99) {
        if (ball.x >= MOUTH[0] && ball.x <= MOUTH[1]) return goal(false);
        ((ball.vy = -Math.abs(ball.vy)), (ball.y = 99));
      }
      ROWS.forEach((r, i) => {
        hitCool[i] = Math.max(0, hitCool[i] - dt);
        if (hitCool[i] || Math.abs(ball.y - r.y) > 2.5) return;
        const off = r.red ? red : blue;
        const man = r.xs.find((x) => Math.abs(x + off - ball.x) <= 2.5);
        if (man === undefined) return;
        hitCool[i] = 0.25;
        const aim = 39 + (Math.random() - 0.5) * 30;
        if (r.red) ((ball.vy = 46 + Math.random() * 14), (ball.vx = ((aim - ball.x) / (100 - ball.y)) * ball.vy));
        else if (kick > 0) ((ball.vy = -78), (ball.vx = ((aim - ball.x) / ball.y) * 78), (kick = 0));
        else ((ball.vy = -Math.max(25, Math.abs(ball.vy) * 0.7)), (ball.vx += (ball.x - (man + off)) * 8));
      });
      ball.vx = clamp(ball.vx, -60, 60);
    },
    draw(p) {
      table(p);
      rods(p, blue, red);
      if (end < 0) {
        const b = T(ball.x, ball.y), r = Math.max(2, Math.round(b.k * 1.3));
        p.rect(Math.round(b.x) - r, Math.round(b.y) + 1, r * 2, 2, C.forest); // its shadow
        p.rect(Math.round(b.x) - r, Math.round(b.y) - r * 2 + 1, r * 2, r * 2, C.paper).rect(Math.round(b.x) - r, Math.round(b.y) - r * 2 + 1, r, 1, C.bone);
      }
      beads(p, me, them);
      if (end >= 0) (p.rect(60, 82, 160, 16, C.ink), p.center(g.label ?? '', 86, C.sodiumLight, 2));
      else if (msg) p.center(msg, 82, C.sodiumLight, 2);
    },
    move(x) {
      blue = clamp((x - 140) / T(0, 90).k, -12, 12);
    },
    down(x) {
      blue = clamp((x - 140) / T(0, 90).k, -12, 12);
      kick = 0.22;
    },
    up() {},
    // A/D or the arrows slide your rods; Space, W or Up shoots
    key(k, down) {
      const low = k.toLowerCase();
      if (low === 'a' || k === 'ArrowLeft') keyL = down;
      if (low === 'd' || k === 'ArrowRight') keyR = down;
      if (down && (k === ' ' || low === 'w' || k === 'ArrowUp')) kick = 0.22;
    },
  };
  return g;
}
export function foosIdle(p: Pen, t: number, extra: string) {
  table(p);
  rods(p, Math.sin(t) * 6, -Math.sin(t * 1.3) * 6);
  beads(p, 0, 0);
  p.rect(70, 74, 140, extra ? 30 : 20, C.ink);
  p.center('QUARTERS', 78, Math.floor(t * 2) % 2 ? C.sodiumLight : C.sodium, 2);
  if (extra) p.center(extra, 94, C.mint);
}

// ---- Bar Trivia: five questions, ten seconds each. Faster right answers score more. ----
// [question, right answer, wrong, wrong, wrong]. Nothing after 1997.
export const QUESTIONS: [string, string, string, string, string][] = [
  ['What year did the Berlin Wall fall?', '1989', '1991', '1987', '1985'],
  ['How many holes on a regulation golf course?', '18', '9', '12', '24'],
  ['Who sang Thriller?', 'Michael Jackson', 'Prince', 'Lionel Richie', 'Billy Ocean'],
  ['Capital of Australia?', 'Canberra', 'Sydney', 'Melbourne', 'Perth'],
  ['VCR: Video Cassette what?', 'Recorder', 'Receiver', 'Rewinder', 'Rotator'],
  ['Players on the field for one baseball team?', '9', '11', '10', '8'],
  ['Which planet is the Red Planet?', 'Mars', 'Venus', 'Jupiter', 'Mercury'],
  ['Who was President in 1985?', 'Reagan', 'Carter', 'Bush', 'Ford'],
  ['How many sides on a stop sign?', '8', '6', '10', '12'],
  ['Who painted the Mona Lisa?', 'Da Vinci', 'Michelangelo', 'Raphael', 'Rembrandt'],
  ['How many ounces in a pound?', '16', '12', '8', '20'],
  ['Who won Super Bowl XXXI, January 1997?', 'Packers', 'Patriots', 'Cowboys', 'Broncos'],
  ['First man on the moon?', 'Armstrong', 'Aldrin', 'Glenn', 'Collins'],
  ['Largest ocean?', 'Pacific', 'Atlantic', 'Indian', 'Arctic'],
  ['How many states in the USA?', '50', '48', '52', '51'],
  ['Who wrote Romeo and Juliet?', 'Shakespeare', 'Dickens', 'Chaucer', 'Marlowe'],
  ['Blackjack pays what on a natural?', '3 to 2', 'Even money', '2 to 1', '6 to 5'],
  ['How many pins in ten-pin bowling?', '10', '9', '12', '8'],
  ['What year did the Titanic sink?', '1912', '1905', '1921', '1898'],
  ['Longest river in the world?', 'Nile', 'Amazon', 'Mississippi', 'Yangtze'],
  ['Who had a hit with Like a Virgin?', 'Madonna', 'Cyndi Lauper', 'Paula Abdul', 'Cher'],
  ['Water freezes at how many degrees F?', '32', '0', '100', '12'],
  ['Cards in a deck, no jokers?', '52', '54', '48', '56'],
  ['Who gave the US the Statue of Liberty?', 'France', 'England', 'Spain', 'Italy'],
  ['Jordan won the 1997 title with which team?', 'Bulls', 'Lakers', 'Celtics', 'Knicks'],
  ['Hardest natural stone?', 'Diamond', 'Granite', 'Quartz', 'Ruby'],
  ['Minutes in an NHL period?', '20', '15', '30', '25'],
  ['Monopoly: pass Go, collect how much?', '$200', '$100', '$500', '$50'],
  ['Who sang Born in the U.S.A.?', 'Springsteen', 'Bon Jovi', 'Mellencamp', 'Bob Seger'],
  ['What city has the Space Needle?', 'Seattle', 'Portland', 'Denver', 'Tacoma'],
  ['Most you can score with one dart?', '60', '50', '20', '100'],
  ['A perfect game of bowling scores?', '300', '200', '250', '360'],
  ['Balls racked for eight-ball?', '15', '16', '10', '9'],
  ['How many strings on a standard guitar?', '6', '4', '7', '8'],
  ['What does a barometer measure?', 'Air pressure', 'Humidity', 'Wind speed', 'Rainfall'],
  ['How many dots on a pair of dice?', '42', '36', '21', '48'],
];
const WRAP = 44;
const wrap = (s: string) => {
  const out: string[] = [];
  for (const w of s.split(' ')) {
    const last = out[out.length - 1];
    if (last !== undefined && last.length + 1 + w.length <= WRAP) out[out.length - 1] = `${last} ${w}`;
    else out.push(w);
  }
  return out;
};
const shuffled = <T,>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};
const LIMIT = 10;
// the countertop touchscreen: a bezel tipped back on the bar, the screen inside it
const SX0 = 46, SY0 = 22, SW = 188, SH = 120, BW = 90, BH = 20;
const btn = (k: number) => [SX0 + 2 + (k % 2) * (BW + 4), SY0 + 54 + Math.floor(k / 2) * (BH + 6)] as const;
function megatouch(p: Pen, now: number) {
  backBar(p, 40);
  p.rect(30, 156, 220, 20, C.ink); // the base on the bar
  for (let y = 10; y < 160; y++) {
    const f = (y - 10) / 150, inset = 8 - f * 8;
    p.rect(34 + inset, y, 212 - inset * 2, 1, y < 12 ? C.stone : C.asphalt);
  }
  p.rect(SX0 - 2, SY0 - 2, SW + 4, SH + 4, C.ink).rect(SX0, SY0, SW, SH, C.night);
  for (let y = SY0; y < SY0 + SH; y += 3) p.rect(SX0, y, SW, 1, C.ink);
  p.text('MEGA TOUCH', 120, 13, Math.floor(now * 2) % 2 ? C.neon : C.violet);
  for (let k = 0; k < 3; k++) p.rect(90 + k * 40, 148, 20, 4, [C.red, C.sodium, C.green][k]);
}
export function trivia(): Game {
  const qs = shuffled(QUESTIONS).slice(0, 5).map(([q, ...a]) => ({ lines: wrap(q), right: a[0], opts: shuffled(a) }));
  let i = 0, left = LIMIT, picked = -1, reveal = 0, right = 0, score = 0, end = -1;
  const answer = (k: number) => {
    picked = k;
    reveal = 0.9;
    if (k >= 0 && qs[i].opts[k] === qs[i].right) ((right += 1), (score += Math.round(100 + (900 * left) / LIMIT)));
  };
  const g: Game = {
    over: false, q: 0,
    update(dt) {
      if (end >= 0) return void ((end += dt) > 1.8 && (g.over = true));
      if (reveal > 0) {
        if ((reveal -= dt) > 0) return;
        ((picked = -1), (left = LIMIT));
        if (++i === qs.length) ((g.q = right / 5), (g.score = score), (g.label = `${right}/5  ${score}`), (end = 0));
        return;
      }
      if ((left -= dt) <= 0) answer(-1);
    },
    draw(p, now) {
      megatouch(p, now);
      if (end >= 0) {
        p.center('FINAL', 50, C.neon, 2);
        p.center(`${right}/5 RIGHT`, 74, C.paper, 2);
        p.center(`${score}`, 96, C.sodiumLight, 3);
        return;
      }
      const cur = qs[i];
      p.rect(SX0, SY0, Math.round((SW * Math.max(0, left)) / LIMIT), 4, left < 3 ? C.red : C.violet);
      p.text(`Q${i + 1}/5`, SX0 + 2, SY0 + 8, C.concrete);
      p.text(`${score}`, SX0 + SW - 2 - 4 * String(score).length, SY0 + 8, C.sodiumLight);
      cur.lines.slice(0, 3).forEach((l, k) => p.text(l, SX0 + 8, SY0 + 20 + k * 9, C.paper));
      cur.opts.forEach((o, k) => {
        const [x, y] = btn(k);
        const good = reveal > 0 && o === cur.right, bad = reveal > 0 && k === picked && o !== cur.right;
        p.rect(x, y + 2, BW, BH, C.ink).rect(x, y, BW, BH, good ? C.green : bad ? C.red : C.navy).rect(x, y, BW, 1, good ? C.mint : bad ? C.neon : C.blue);
        p.text('ABCD'[k], x + 4, y + 7, C.violet);
        p.text(o, x + 14, y + 7, good || bad ? C.paper : C.sodiumLight);
      });
    },
    down(x, y) {
      if (reveal > 0 || end >= 0) return;
      for (let k = 0; k < 4; k++) {
        const [bx, by] = btn(k);
        if (x >= bx && x < bx + BW && y >= by && y < by + BH) return answer(k);
      }
    },
    up() {},
  };
  return g;
}
export function triviaIdle(p: Pen, t: number, extra: string) {
  megatouch(p, t);
  for (let i = 0; i < 30; i++) p.rect(SX0 + 6 + i * 6, SY0 + 6, 4, 2, (i + Math.floor(t * 6)) % 3 ? C.asphalt : C.violet);
  p.center('BAR TRIVIA', SY0 + 24, C.neon, 3);
  p.center('FIVE QUESTIONS. FASTER PAYS MORE.', SY0 + 56, C.bone);
  p.center(extra || 'TOUCH TO PLAY', SY0 + 84, extra ? C.mint : Math.floor(t * 2) % 2 ? C.paper : C.violet);
}

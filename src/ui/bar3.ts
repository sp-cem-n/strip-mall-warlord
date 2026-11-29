// The Off-Ramp's three new games: Pull-Tabs (bartop luck), Blackjack (a dealer, H / S / D / P) and Fairway 9 (a trackball golf cabinet).
// Like every cabinet they only report q (0..1); room.ts pays. In-game money only.
import { C } from '../art/palette';
import { BJ_Q } from '../game/room';
import { backBar, clamp, oval, tri, zoom } from './barscene';
import { type Game, type Pen } from './machines';
import { Sketch } from './sketch';

// a suit pip, 5 rows: diamond, heart, club, spade
export function pip(p: Pen, suit: number, cx: number, cy: number, c: number) {
  const rows = [[1, 2, 3, 2, 1], [2, 3, 3, 2, 1], [1, 2, 3, 1, 1], [1, 2, 3, 3, 1]][suit];
  rows.forEach((w, k) => p.rect(cx - w, cy - 2 + k, w * 2, 1, c));
}


// ---- Pull-Tabs: one BIG RIG BUCKS ticket from the jar. Five perforated tabs on the back, three symbols under each;
// three alike in a row pays the line on the key. Three of the rows are live draws (the house odds below), two are blanks.
type Sym = 'truck' | 'seven' | 'bell' | 'shoe' | 'bar' | 'cherry';
const KEY: [Sym, string][] = [['truck', '$100'], ['seven', '$50'], ['bell', '$10'], ['shoe', '$5'], ['bar', '$2'], ['cherry', '$1']];
// a live row: [chance, symbol, share of a perfect play]; the rest of the time it misses
const ODDS: [number, Sym, number][] = [[0.01, 'truck', 1], [0.03, 'seven', 1], [0.08, 'bell', 0.6], [0.06, 'shoe', 0.4], [0.06, 'bar', 0.4], [0.16, 'cherry', 0.3]];
const SYMS = KEY.map(([k]) => k);
const symArt: Record<Sym, (d: Sketch, x: number, y: number) => void> = {
  cherry: (d, x, y) => {
    d.line(x + 3, y + 6, x + 7, y + 1, C.forest).line(x + 9, y + 6, x + 7, y + 1, C.forest).poly([[x + 7, y + 1], [x + 11, y], [x + 10, y + 3]], C.green);
    d.ell(x + 3, y + 8, 2.5, 2.5, C.red, C.brick).ell(x + 9, y + 8, 2.5, 2.5, C.red, C.brick).px(x + 2, y + 7, C.paper).px(x + 8, y + 7, C.paper);
  },
  bell: (d, x, y) => {
    d.poly([[x + 6, y + 1], [x + 9, y + 3], [x + 10, y + 9], [x + 2, y + 9], [x + 3, y + 3]], C.sodium, C.tan);
    d.rect(x + 1, y + 9, 10, 1, C.tan).rect(x + 5, y + 10, 2, 2, C.umber).px(x + 5, y + 3, C.sodiumLight).px(x + 4, y + 5, C.sodiumLight);
  },
  bar: (d, x, y) => void d.rect(x, y + 3, 12, 6, C.ink).text('BAR', x, y + 4, C.paper),
  // a compact seven: it stays inside its own row on the key
  seven: (d, x, y) => void d.rect(x + 2, y + 2, 8, 2, C.red).poly([[x + 10, y + 2], [x + 10, y + 4], [x + 6, y + 10], [x + 4, y + 10], [x + 8, y + 4]], C.red).px(x + 2, y + 2, C.neon),
  shoe: (d, x, y) => {
    d.ell(x + 6, y + 6, 5, 5, C.stone).ell(x + 6, y + 5, 2.5, 3, C.paper).rect(x + 3, y + 1, 6, 5, C.paper);
    d.px(x + 1, y + 6, C.ink).px(x + 10, y + 6, C.ink);
  },
  truck: (d, x, y) => {
    d.rect(x, y + 3, 8, 6, C.bone, C.concrete).rect(x + 8, y + 4, 4, 5, C.red, C.brick).rect(x + 9, y + 5, 2, 2, C.blue);
    d.rect(x + 7, y + 1, 1, 3, C.stone).ell(x + 2, y + 10, 1.5, 1.5, C.ink).ell(x + 9, y + 10, 1.5, 1.5, C.ink);
  },
};
const BACK = { x: 162, y: 36, w: 64 }; // the ticket's back, where the tabs are
const tabY = (i: number) => BACK.y + 15 + i * 22;
export function pullTabs(): Game {
  const live = new Set<number>();
  while (live.size < 3) live.add(Math.floor(Math.random() * 5));
  const miss = (): Sym[] => {
    const a = Math.floor(Math.random() * 6);
    const b = (a + 1 + Math.floor(Math.random() * 5)) % 6;
    return [SYMS[a], SYMS[b], SYMS[Math.floor(Math.random() * 6)]].sort(() => Math.random() - 0.5);
  };
  const rows = [0, 1, 2, 3, 4].map((i) => {
    if (!live.has(i)) return { syms: miss(), q: 0 };
    let r = Math.random();
    for (const [p, sym, q] of ODDS) if ((r -= p) < 0) return { syms: [sym, sym, sym], q };
    return { syms: miss(), q: 0 };
  });
  const open = [false, false, false, false, false];
  let end = -1, msg = 'PULL A TAB', line = '', won = 0;
  const hit = (i: number) => open[i] && rows[i].q > 0;
  const pull = (i: number) => {
    if (i < 0 || open[i]) return;
    open[i] = true;
    if (rows[i].q) {
      won += rows[i].q;
      const sym = rows[i].syms[0];
      line = `${sym === 'cherry' ? 'CHERRIES' : sym.toUpperCase()} X3  ${KEY.find(([k]) => k === sym)![1]}!`;
    }
    const left = open.filter((o) => !o).length;
    msg = left === 1 ? '1 TAB LEFT' : `${left} TABS LEFT`;
    if (open.every(Boolean)) ((end = 0), (g.q = clamp(won, 0, 1)), (g.label = won > 0 ? 'WINNER' : 'NO LUCK'));
  };
  const front = (d: Sketch, x: number, y: number, w = 88, h = 124) => {
    d.rect(x + 2, y + 2, w, h, C.ink).rect(x, y, w, h, C.paper, C.ink).rect(x + 2, y + 2, w - 4, 30, C.red);
    d.ditherPoly([[x + 2, y + 2], [x + w - 2, y + 2], [x + w - 2, y + 32], [x + 2, y + 32]], C.brick, 0, true);
    d.ctext('BIG RIG', x + w / 2, y + 4, C.sodiumLight, 2, C.ink).ctext('BUCKS', x + w / 2, y + 16, C.paper, 2, C.ink);
    symArt.truck(d, x + 4, y + 18);
    symArt.truck(d, x + w - 16, y + 18);
    d.ctext('168 WINNERS', x + w / 2, y + 35, C.ink).rect(x + 4, y + 42, w - 8, 1, C.ink);
    const lit = new Set(rows.filter((_, i) => hit(i)).map((r) => r.syms[0]));
    KEY.forEach(([sym, prize], i) => {
      const yy = y + 46 + i * 10;
      for (let k = 0; k < 3; k++) symArt[sym](d, x + 6 + k * 13, yy - 1);
      d.text(prize, x + w - 6 - prize.length * 4, yy + 3, i < 2 ? C.red : C.ink);
      if (i < KEY.length - 1) d.dots(x + 6, yy + 10, x + w - 6, yy + 10, C.bone, 2);
      if (lit.has(sym)) d.rect(x + 2, yy - 2, w - 4, 12, null, C.red);
    });
    d.ctext('3 IN A ROW PAYS', x + w / 2, y + h - 16, C.brick).ctext("DALE CAN'T PLAY", x + w / 2, y + h - 8, C.concrete);
  };
  const back = (d: Sketch) => {
    const { x, y, w } = BACK, h = 128;
    d.rect(x + 2, y + 2, w, h, C.ink).rect(x, y, w, h, C.sodiumLight, C.ink).rect(x + 2, y + 2, w - 4, 9, C.red).ctext('PULL TABS', x + w / 2, y + 4, C.paper);
    for (let i = 0; i < 5; i++) {
      const wx = x + 5, wy = tabY(i), ww = w - 10;
      if (open[i]) {
        d.rect(wx, wy, ww, 18, C.paper, C.ink);
        rows[i].syms.forEach((sym, k) => symArt[sym](d, wx + 5 + k * 15, wy + 3));
        // the peeled tab, folded up over the window's top edge
        d.poly([[wx, wy], [wx + ww, wy], [wx + ww - 2, wy - 5], [wx + 2, wy - 5]], C.teal, C.ink).line(wx + 3, wy - 2, wx + ww - 3, wy - 2, C.mint);
        if (hit(i)) d.ell(wx + ww / 2, wy + 9, ww / 2 + 3, 12, null, C.red).ell(wx + ww / 2, wy + 9, ww / 2 + 2, 11, null, C.red);
      } else {
        d.rect(wx, wy, ww, 18, C.teal, C.ink);
        for (let k = 0; k < ww - 2; k += 3) d.px(wx + 1 + k, wy + 1, C.mint).px(wx + 1 + k, wy + 16, C.navy);
        d.ctext('PULL', wx + ww / 2, wy + 7, C.paper).rect(wx + ww - 6, wy + 6, 4, 6, C.mint);
      }
    }
    d.ctext('FORM 1997-B', x + w / 2, y + h - 7, C.tan);
  };
  const g: Game = {
    over: false, q: 0,
    update(dt) {
      if (end >= 0 && (end += dt) > 1.6) g.over = true;
    },
    draw(p) {
      const d = new Sketch(p, 1);
      backBar(p);
      // the jar of folded tickets
      d.rect(8, 84, 44, 70, C.ink).rect(10, 86, 40, 66, C.night);
      for (let k = 0; k < 40; k++) d.rect(12 + ((k * 7) % 34), 110 + ((k * 5) % 40), 5, 3, k % 3 ? C.sodiumLight : C.red).px(12 + ((k * 7) % 34), 110 + ((k * 5) % 40), C.paper);
      d.rect(10, 86, 2, 66, C.stone).rect(6, 80, 52, 6, C.concrete, C.ink).rect(16, 74, 32, 7, C.sodiumLight, C.ink).ctext('TABS $1', 32, 75, C.ink);
      front(d, 64, 38);
      back(d);
      // the bucket: every pulled tab goes in
      d.ctext('BLANKS', 253, 122, C.stone).rect(236, 128, 34, 36, C.ink).rect(238, 130, 30, 32, C.concrete).rect(238, 130, 30, 2, C.stone);
      open.forEach((o, k) => o && d.rect(241 + k * 5, 127 + (k % 2) * 3, 4, 10, C.sodiumLight, C.tan));
      if (line) d.rect(8, 8, 120, 14, C.ink).ctext(line, 68, 12, C.sodiumLight);
      p.rect(0, p.h - 10, p.w, 10, C.ink).center(end >= 0 ? (g.label ?? '') : msg, p.h - 8, end >= 0 && won > 0 ? C.sodiumLight : C.bone);
    },
    down(x, y) {
      if (end >= 0) return;
      const i = x >= BACK.x && x < BACK.x + BACK.w ? [0, 1, 2, 3, 4].find((k) => y >= tabY(k) - 2 && y < tabY(k) + 20) : undefined;
      pull(i !== undefined && !open[i] ? i : open.indexOf(false));
    },
    up() {},
    key(k, down) {
      if (!down || end >= 0) return;
      if (k === ' ') pull(open.indexOf(false));
      if ('12345'.includes(k) && k.length === 1) pull(Number(k) - 1);
    },
  };
  return g;
}

// ---- Blackjack: the bartender deals from a six-deck shoe. Hit, Stand, Double, sPlit; dealer stands on 17. ----
// q is hands won over two (BJ_Q for a natural), so a double or a split that wins both is a 1.
const RANK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const valueOf = (hand: number[]) => {
  let v = 0, aces = 0;
  for (const c of hand) {
    const r = c % 13;
    v += r === 0 ? 11 : Math.min(10, r + 1);
    if (r === 0) aces++;
  }
  while (v > 21 && aces--) v -= 10;
  return v;
};
const BUTTONS = ['HIT', 'STD', 'DBL', 'SPL'];
// the felt, the bartender and the shoe, with no hand dealt (also the screen between hands)
export function bjTable(p: Pen) {
  backBar(p, 54);
  // the bartender, behind the felt
  p.rect(126, 14, 28, 26, C.skin).rect(126, 12, 28, 5, C.ink).rect(133, 24, 3, 3, C.ink).rect(144, 24, 3, 3, C.ink).rect(134, 33, 12, 2, C.tan);
  p.rect(118, 40, 44, 16, C.paper).rect(137, 40, 6, 16, C.brick);
  p.rect(10, 56, 260, 116, C.umber).rect(14, 58, 252, 112, C.forest).rect(16, 60, 248, 108, C.green);
  for (let y = 62; y < 166; y += 2) for (let x = 18 + (y % 4); x < 262; x += 4) p.rect(x, y, 1, 1, C.forest);
  for (let i = 0; i <= 40; i++) p.rect(40 + i * 5, Math.round(112 - Math.sin((i / 40) * Math.PI) * 18), 3, 1, C.sodium);
  p.center('DEALER STANDS ON 17', 116, C.sodiumLight);
}
export function blackjack(): Game {
  const shoe: number[] = [];
  for (let d = 0; d < 6; d++) for (let c = 0; c < 52; c++) shoe.push(c);
  for (let i = shoe.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shoe[i], shoe[j]] = [shoe[j], shoe[i]];
  }
  const hands = [{ cards: [shoe.pop()!, shoe.pop()!], bet: 1 }];
  const house = [shoe.pop()!, shoe.pop()!];
  let at = 0, phase: 'you' | 'dealer' | 'done' = 'you', clock = 0, end = -1;
  const hand = () => hands[at];
  const natural = (h: number[]) => h.length === 2 && valueOf(h) === 21;
  const settle = () => {
    const b = valueOf(house);
    let won = 0;
    for (const h of hands) {
      const a = valueOf(h.cards);
      if (a <= 21 && (b > 21 || a > b)) won += h.bet;
    }
    const nat = hands.length === 1 && natural(hands[0].cards) && !natural(house);
    g.q = nat ? BJ_Q : Math.min(1, won / 2);
    g.label = nat ? 'BLACKJACK' : won ? (won > 1 ? `WON ${won}` : 'YOU WIN') : hands.every((h) => valueOf(h.cards) > 21) ? 'BUST' : 'HOUSE WINS';
    g.score = valueOf(hands[0].cards);
    phase = 'done';
    end = 0;
  };
  // the next hand, or the dealer once every hand is played
  const next = () => {
    if (at < hands.length - 1) return void at++;
    phase = hands.every((h) => valueOf(h.cards) > 21) ? (settle(), 'done') : 'dealer';
  };
  if (natural(hands[0].cards)) phase = 'dealer';
  const canDouble = () => phase === 'you' && hand().cards.length === 2 && hands.length === 1;
  const canSplit = () => phase === 'you' && hands.length === 1 && hand().cards.length === 2 && hand().cards[0] % 13 === hand().cards[1] % 13;
  const act = (i: number) => {
    if (phase !== 'you') return;
    if (i === 0) {
      hand().cards.push(shoe.pop()!);
      if (valueOf(hand().cards) >= 21) next();
    } else if (i === 1) next();
    else if (i === 2 && canDouble()) {
      hand().bet = 2;
      hand().cards.push(shoe.pop()!);
      next();
    } else if (i === 3 && canSplit()) {
      const [c1, c2] = hand().cards;
      hands.splice(0, 1, { cards: [c1, shoe.pop()!], bet: 1 }, { cards: [c2, shoe.pop()!], bet: 1 });
    }
  };
  const card = (p: Pen, c: number, x: number, y: number, down = false) => {
    p.rect(x + 1, y + 1, 22, 30, C.ink).rect(x, y, 22, 30, C.ink);
    if (down) return void p.rect(x + 1, y + 1, 20, 28, C.navy).rect(x + 3, y + 3, 16, 24, C.blue);
    const red = Math.floor(c / 13) % 4 < 2, col = red ? C.red : C.ink;
    p.rect(x + 1, y + 1, 20, 28, C.paper);
    p.text(RANK[c % 13], x + 2, y + 2, col);
    pip(p, Math.floor(c / 13) % 4, x + 11, y + 15, col);
  };
  const live = (i: number) => (i === 0 ? true : i === 1 ? true : i === 2 ? canDouble() : canSplit());
  const g: Game = {
    over: false, q: 0,
    update(dt) {
      if (end >= 0) return void ((end += dt) > 1.8 && (g.over = true));
      if (phase !== 'dealer') return;
      if ((clock += dt) < 0.55) return;
      clock = 0;
      if (valueOf(house) < 17) house.push(shoe.pop()!);
      else settle();
    },
    draw(p) {
      bjTable(p);
      house.forEach((c, i) => card(p, c, 112 + i * 26, 64, phase === 'you' && i === 1));
      if (phase !== 'you') p.rect(112 + house.length * 26, 70, 14, 9, C.ink).text(`${valueOf(house)}`, 114 + house.length * 26, 72, C.paper);
      const split = hands.length > 1;
      hands.forEach((h, k) => {
        const x0 = split ? 70 + k * 90 : 112, step = split ? 12 : 16;
        h.cards.forEach((c, i) => card(p, c, x0 + i * step, 124 - i * 2));
        const v = `${valueOf(h.cards)}${h.bet > 1 ? ' X2' : ''}`, vx = x0 + 24 + (h.cards.length - 1) * step;
        p.rect(vx, 130, v.length * 4 + 4, 9, phase === 'you' && k === at ? C.sodium : C.ink).text(v, vx + 2, 132, phase === 'you' && k === at ? C.ink : C.paper);
      });
      for (let k = 0; k < 4; k++) p.rect(40, 140 - k * 3, 14, 3, [C.sodium, C.blue, C.red, C.sodiumLight][k]).rect(40, 140 - k * 3, 14, 1, C.paper);
      if (phase === 'you')
        BUTTONS.forEach((_, i) => {
          const x = 20 + i * 62, lab = `${['HIT', 'STAND', 'DOUBLE', 'SPLIT'][i]} ${'HSDP'[i]}`;
          p.rect(x, p.h - 15, 58, 12, C.ink).rect(x + 1, p.h - 14, 56, 10, live(i) ? C.sodiumLight : C.asphalt);
          p.text(lab, x + 29 - lab.length * 2, p.h - 11, live(i) ? C.ink : C.concrete);
        });
      else p.rect(0, p.h - 12, p.w, 12, C.ink).center(end >= 0 ? (g.label ?? '') : 'DEALER DRAWS', p.h - 9, C.sodiumLight);
    },
    down(x, y) {
      if (y >= 176 - 16) act(clamp(Math.floor((x - 20) / 62), 0, 3));
    },
    up() {},
    key(k, down) {
      if (!down) return;
      const i = 'hsdp'.indexOf(k.toLowerCase());
      if (i >= 0) act(i);
    },
  };
  return g;
}

// ---- Fairway 9: an upright trackball golf cabinet. Par 36, seen from behind the golfer. ----
// Aim with the mouse (or A/D), hold to pull the trackball back, let go to roll through. The red notch on the meter
// is the sweet spot: it carries the club's full yardage dead straight; off it, the ball comes up short and sprays.
interface Hole { par: number; yards: number; water?: [number, number]; bunker?: number; dogleg: number }
const COURSE: Hole[] = [
  { par: 4, yards: 360, bunker: 230, dogleg: 0 },
  { par: 3, yards: 165, water: [60, 130], dogleg: 0 },
  { par: 5, yards: 510, bunker: 260, dogleg: 12 },
  { par: 4, yards: 312, water: [180, 215], dogleg: -10 },
  { par: 4, yards: 395, bunker: 250, dogleg: 8 },
  { par: 3, yards: 180, bunker: 165, dogleg: 0 },
  { par: 4, yards: 340, water: [200, 240], dogleg: 0 },
  { par: 5, yards: 525, water: [300, 340], dogleg: -12 },
  { par: 4, yards: 420, bunker: 270, dogleg: 6 },
];
export const FAIRWAY_PAR = COURSE.reduce((n, h) => n + h.par, 0);
const SWEET = 0.86;
export function fairway(): Game {
  let hole = 0, strokes = 0, total = 0, togo = COURSE[0].yards, lat = 0, aim = 0, hold = -1, keyL = false, keyR = false;
  let end = -1, msg = 'HOLE 1 PAR 4', pause = 1.2, flight = -1, shot = { from: 0, to: 0, lat0: 0, lat1: 0 };
  const H = () => COURSE[Math.min(hole, 8)];
  const wind = () => ((hole * 7) % 5) - 2; // mph, + is to the right
  const club = () => (strokes === 0 && H().par > 3 ? 250 : Math.min(230, togo)); // the cabinet picks the club
  const done = (n: number, text: string) => {
    total += n - H().par;
    strokes = 0;
    msg = text;
    pause = 1.3;
    hole++;
    if (hole >= 9) {
      end = 0;
      g.score = FAIRWAY_PAR + total;
      g.q = clamp((9 - total) / 13, 0, 1); // -4 is a perfect card, +9 pays nothing
      g.label = `${FAIRWAY_PAR + total} (${total > 0 ? '+' : total < 0 ? '' : 'E'}${total || ''})`;
      return;
    }
    togo = H().yards;
    lat = aim = 0;
  };
  const land = () => {
    const h = H();
    togo = Math.abs(shot.to);
    lat = shot.lat1;
    const along = h.yards - togo;
    if (h.water && along > h.water[0] && along < h.water[1] && Math.abs(lat) < 40) {
      strokes++;
      togo = h.yards - shot.from;
      lat = shot.lat0;
      msg = 'WATER +1';
      pause = 0.9;
    } else if (togo < 14 && Math.abs(lat) < 14) {
      const putts = togo + Math.abs(lat) < 6 ? 1 : 2;
      const n = strokes + putts;
      return done(n, n === 1 ? 'ACE!' : `${putts} PUTT${putts > 1 ? 'S' : ''}`);
    } else msg = h.bunker && Math.abs(along - h.bunker) < 15 ? 'BUNKER' : Math.abs(lat) > 30 ? 'ROUGH' : '';
    if (strokes >= H().par + 3) done(H().par + 3, 'PICKED UP');
  };
  const swing = (pow: number) => {
    const h = H();
    const miss = pow - SWEET;
    const rough = Math.abs(lat) > 30 || (h.bunker && Math.abs(h.yards - togo - h.bunker) < 15) ? 0.7 : 1;
    const carry = club() * Math.min(pow, SWEET) / SWEET * (1 - Math.abs(miss) * 0.8) * rough;
    const spray = miss * 90 + wind() * 4 + aim * 40;
    strokes++;
    shot = { from: h.yards - togo, to: togo - carry, lat0: lat, lat1: lat + spray + h.dogleg * (carry / h.yards) };
    flight = 0;
  };
  const H0 = 46, D = 112; // the horizon line and the drop to your feet, in screen pixels
  const yAt = (r: number) => H0 + (D * 40) / (40 + r); // screen y for r yards ahead
  const kAt = (r: number) => 40 / (40 + r);
  const g: Game = {
    over: false, q: 0,
    update(dt) {
      if (end >= 0) return void ((end += dt) > 1.8 && (g.over = true));
      if (flight >= 0) return void ((flight += dt) >= 1.1 && ((flight = -1), land()));
      if (pause > 0) return void ((pause -= dt) <= 0 && (msg = ''));
      if (hold >= 0) hold += dt;
      if (keyL) aim = clamp(aim - 0.8 * dt, -1, 1);
      if (keyR) aim = clamp(aim + 0.8 * dt, -1, 1);
    },
    draw(p, t) {
      const h = H();
      // sky, hills, the tree line; then the hole laid out from the ball to the green
      for (let y = 0; y < H0; y++) p.rect(0, y, p.w, 1, y < 16 ? C.navy : y < 30 ? C.blue : C.teal);
      for (let x = 0; x < p.w; x += 2) p.rect(x, H0 - 10 - Math.round(4 * Math.sin(x / 23) + 3 * Math.sin(x / 9)), 2, 14, C.forest);
      for (let x = 0; x < p.w; x += 5) p.rect(x, H0 - 6 - ((x * 7) % 5), 4, 6, C.ink);
      p.rect(0, H0, p.w, p.h - H0, C.forest);
      for (let y = H0; y < p.h; y++) {
        const r = (40 * D) / (y - H0 || 0.5) - 40;
        const k = kAt(r);
        const cx = 140 - lat * k * 3.2 + ((h.dogleg * Math.min(r, togo)) / togo) * k * 2.2;
        const w = 104 * k;
        if (r < togo + 10) p.rect(Math.round(cx - w), y, Math.round(w * 2), 1, Math.floor(r / 12) % 2 ? C.green : C.mint);
        if (h.water) {
          const along = h.yards - togo + r;
          if (along > h.water[0] && along < h.water[1]) p.rect(Math.round(cx - w * 1.4), y, Math.round(w * 2.8), 1, y % 3 ? C.blue : C.teal);
        }
        if (h.bunker && Math.abs(h.yards - togo + r - h.bunker) < 12) p.rect(Math.round(cx + w * 0.3), y, Math.round(w * 0.6), 1, C.tan);
      }
      const gy = Math.round(yAt(togo)), gk = kAt(togo);
      const gx = Math.round(140 - lat * gk * 3.2 + h.dogleg * gk * 2.2);
      oval(p, gx, gy, Math.max(3, Math.round(32 * gk)), Math.max(1, Math.round(10 * gk)), C.mint);
      p.rect(gx, gy - 16, 1, 16, C.paper).rect(gx + 1, gy - 16, 6, 4, C.red);
      // the ball in the air, and the golfer from behind
      if (flight >= 0) {
        const f = flight / 1.1;
        const r = (shot.from === h.yards - togo ? togo - shot.to : 0) * f;
        const y = yAt(r) - Math.sin(f * Math.PI) * 60;
        p.rect(Math.round(140 + (shot.lat1 - shot.lat0) * kAt(r) * f * 3.2), Math.round(y), 2, 2, C.paper);
      } else p.rect(140, 160, 3, 3, C.paper);
      const gz = zoom(p, 140 - 3 * 12, 136, 3);
      gz.rect(1, 3, 6, 10, C.paper).rect(1, 9, 6, 4, C.navy).rect(2, 0, 4, 3, C.skin).rect(1, 0, 6, 1, C.red);
      gz.rect(7 - (hold >= 0 ? 6 : 0), 4, 1, 9, C.stone); // the club, back when you pull
      if (flight < 0 && end < 0 && pause <= 0) for (let k = 0; k < 5; k++) p.rect(Math.round(141 + aim * 40 * (k + 1) / 5), 150 - k * 14, 2, 4, C.sodiumLight);
      // HUD, and the power meter (the red notch is the sweet spot)
      p.rect(0, 0, p.w, 13, C.ink);
      p.text(`HOLE ${Math.min(9, hole + 1)}  PAR ${h.par}  ${Math.round(togo)} YDS`, 4, 4, C.paper);
      p.text(`${total > 0 ? '+' : ''}${total || 'E'}   WIND ${wind() > 0 ? 'R' : wind() < 0 ? 'L' : ''}${Math.abs(wind())}`, 180, 4, C.mint);
      const m = hold >= 0 ? tri(hold, 1.6) : 0;
      p.rect(p.w - 18, 80, 12, 84, C.ink).rect(p.w - 16, 162 - Math.round(m * 80), 8, Math.round(m * 80), C.sodium);
      p.rect(p.w - 20, 162 - Math.round(SWEET * 80), 16, 2, C.red);
      p.text(hold >= 0 ? 'ROLL' : 'BACK', p.w - 20, 168, C.stone);
      // the cabinet's bezel
      p.rect(0, 13, 3, p.h - 13, C.ink).rect(p.w - 3, 13, 3, p.h - 13, C.ink);
      if (end >= 0) (p.rect(50, 72, 180, 18, C.ink), p.center(g.label ?? '', 76, C.sodiumLight, 2));
      else if (msg) (p.rect(50, 72, 180, 18, C.ink), p.center(msg, 76, Math.floor(t * 4) % 2 ? C.sodiumLight : C.paper, 2));
    },
    move(x) {
      if (hold < 0 && flight < 0) aim = clamp((x - 140) / 100, -1, 1);
    },
    down(x, y) {
      if (end >= 0 || pause > 0 || flight >= 0) return;
      if (x > -900) g.move?.(x, y);
      hold = 0;
    },
    up() {
      if (hold < 0) return;
      const pow = tri(hold, 1.6);
      hold = -1;
      swing(pow);
    },
    key(k, down) {
      const low = k.toLowerCase();
      if (low === 'a' || k === 'ArrowLeft') keyL = down;
      if (low === 'd' || k === 'ArrowRight') keyR = down;
      if (k === ' ') down ? hold < 0 && g.down(-999, -999) : g.up(0, 0);
    },
  };
  return g;
}

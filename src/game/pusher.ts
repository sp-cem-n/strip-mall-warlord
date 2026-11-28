// The coin pusher's table, as physics: coins are discs on a flat field, the pusher block slides in and out at the back,
// coins on the block ride it and get scraped off by the back wall, coins push coins, and a coin over the front lip pays.
// Over a side gutter it is the house's. World units: x 0..100 across, y 0..100 from the back wall to the front lip.
export interface PusherCoin { x: number; y: number; top?: boolean; kind: 'coin' | 'rent' }
export interface PusherField { v: 2; coins: PusherCoin[]; hopper: number; inn: number; out: number; rng?: number; rentOut?: boolean }

export const R = 3.4; // coin radius
export const DROP_Y = 27; // where a dropped coin lands: on the field when the block is back, on the block when it's out
export const GUTTER_Y = 62; // past this the side walls stop: off the side is the house's
const WALL = 7; // the side walls (and the gutters past them)
const SIDE = 0.3; // a shoved coin mostly goes forward: friction against the glass keeps the sideways part small
export const blockAt = (t: number) => 21 + 10 * Math.sin(t * 1.7); // the block's front face

// Where a coin dropped at x lands right now: on the field in front of the block (pushed next stroke, the good drop),
// on the block's top (it rides, gets scraped off by the back wall and tumbles off the front somewhere), or on the block's edge (it kicks sideways).
export function land(x: number, face: number): PusherCoin {
  if (Math.abs(face - DROP_Y) < R) return { x: x + (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 6), y: DROP_Y + R, kind: 'coin' };
  return { x, y: DROP_Y, top: face > DROP_Y, kind: 'coin' };
}

export function seedPusher(): PusherField {
  const coins: PusherCoin[] = [];
  for (let row = 0; row < 10; row++) for (let col = 0; col < 12; col++) if ((row * 7 + col * 5) % 11) coins.push({ x: 13 + col * 6.8 + (row % 2) * 3.4, y: 34 + row * 6.2, kind: 'coin' });
  for (let i = 0; i < 6; i++) coins.push({ x: 20 + ((i * 29) % 60), y: 6 + (i % 3) * 5, top: true, kind: 'coin' });
  coins.push({ x: 50, y: 70, kind: 'rent' });
  const f: PusherField = { v: 2, coins, hopper: 40, inn: 0, out: 0 };
  for (let i = 0; i < 40; i++) settle(f.coins, blockAt(0));
  return f;
}

// One push of the block from p0 to p1. Returns what went over the front lip and what went down a gutter.
export function pushStep(coins: PusherCoin[], p0: number, p1: number): { off: PusherCoin[]; lost: PusherCoin[] } {
  const dp = p1 - p0;
  for (const c of coins) {
    if (!c.top) continue;
    if (dp > 0) c.y += dp; // riding the block
    c.y = Math.max(R, c.y); // the back wall holds them as it pulls back
    if (c.y > p1) (c.top = false), (c.x += (Math.random() - 0.5) * 22); // tumbles off the block's front, onto the field, somewhere
  }
  // the block's face only shoves coins while it moves out; pulling back leaves them where they are
  if (dp > 0) for (const c of coins) if (!c.top && c.y < p1 + R) c.y = p1 + R;
  settle(coins, p1);
  const off: PusherCoin[] = [], lost: PusherCoin[] = [];
  for (let i = coins.length - 1; i >= 0; i--) {
    const c = coins[i];
    if (c.y > 100) off.push(...coins.splice(i, 1));
    else if (!c.top && c.y > GUTTER_Y && (c.x < WALL - R || c.x > 100 - WALL + R)) lost.push(...coins.splice(i, 1));
  }
  return { off, lost };
}

// Coins don't overlap: each overlapping pair moves apart, and a coin pinned against the block's face doesn't give,
// so the shove travels down the pile. Friction: nothing moves unless something pushed it.
function settle(coins: PusherCoin[], face: number) {
  for (let it = 0; it < 4; it++) {
    for (let i = 0; i < coins.length; i++) {
      const a = coins[i];
      for (let j = i + 1; j < coins.length; j++) {
        const b = coins[j];
        if (!!a.top !== !!b.top) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
        if (d2 >= 4 * R * R) continue;
        const d = Math.sqrt(d2) || 0.01, over = 2 * R - d, nx = (d2 ? dx / d : 0.3) * SIDE, ny = d2 ? dy / d : 1;
        const pa = !a.top && a.y <= face + R + 0.01, pb = !b.top && b.y <= face + R + 0.01;
        const wa = pa && !pb ? 0 : pb && !pa ? 1 : 0.5;
        a.x -= nx * over * wa, a.y -= ny * over * wa;
        b.x += nx * over * (1 - wa), b.y += ny * over * (1 - wa);
      }
    }
    for (const c of coins) {
      if (c.top) (c.x = Math.max(WALL + R, Math.min(100 - WALL - R, c.x)));
      else {
        if (c.y < face + R) c.y = face + R;
        if (c.y <= GUTTER_Y) c.x = Math.max(WALL + R, Math.min(100 - WALL - R, c.x));
      }
    }
  }
}

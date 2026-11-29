import { DAWN } from './content/dawn';
import { enemyLineup, statsOf } from './battle';
import { ASPHALT_BONUS, EARLY_PAVE, CURRENCY_NAME, type Currency, BATTLERS, FIGHTS, fightIndex, GOODWILL_PER_EQUITY, MAX_SLOTS, REGIONS, RENO_GROWTH, RENT_GROWTH, ROLES, SMOKE_BREAK_SECONDS, SHOPS, SLOT_PRICES, START_SLOTS, SHOP_LIST, START_CASH, TRAIN_BASE, TRAIN_GROWTH, type RegionId, type Role, type ShopDef, LOG_KEEP, MGMT_RENT, PATROL_WINS } from './defs';
import { AD, landmarkBuff } from './sinks';
import type { Crew, GameState, LogLine, Track } from './state';
import { newRoom, perk } from './room';
import { RATE_WINDOW } from './knobs';

export const SAVE_VERSION = 5;
const zeroTrack = (): Track => ({ tank: 0, damage: 0, heal: 0, control: 0, buffer: 0 });
export const newCrew = (r: RegionId): Crew => ({ cash: START_CASH, shops: { [REGIONS[r].start]: 1 }, train: zeroTrack(), frontier: 0, at: 0, kills: 0, farmed: 0, tries: 0, wounds: {}, battle: null, regroup: 2, smoke: 0, lineup: null, contracts: [], slotBuys: 0, rally: 0, wins: 0, losses: 0, queueEnter: -1, deck: 0, parked: false, rec: {}, lastEnd: -1 });

export function newGame(seed = Date.now() % 2147483647): GameState {
  return {
    version: SAVE_VERSION,
    seed,
    time: 0,
    totalTime: 0,
    goodwill: 0,
    equity: 0,
    tickets: 0,
    room: newRoom(),
    asphalt: 0,
    paves: 0,
    paved: 0,
    crews: [newCrew(0), newCrew(1)],
    view: 0,
    bypass: false,
    ending: 0,
    log: [{ t: 0, r: 0, text: "Lease transferred: Pinewood Plaza, Unit A (Uncle Sal's pawn shop) and the rest of the row (as is).", tone: 'info' }],
    stats: { earned: 0, goodwill: 0, equity: 0, banked: 0 },
    savedAt: Date.now(),
    nextUid: 1,
    find: null,
    findClock: 30,
    consultants: [[], []],
    landmarks: [],
    ads: 0,
  };
}

// The purse: every currency is read, spent and earned through these three.
export const bal = (s: GameState, r: RegionId, cur: Currency) => (cur === 'cash' ? s.crews[r].cash : s[cur]);
export function earn(s: GameState, r: RegionId, cur: Currency, n: number, lump = false) {
  if (cur === 'cash') s.crews[r].cash += n;
  else s[cur] += n;
  credit(s, cur === 'cash' ? (r ? 'cash1' : 'cash0') : cur, n, lump);
}
export function spend(s: GameState, r: RegionId, cur: Currency, n: number): string | null {
  if (bal(s, r, cur) < n) return `Not enough ${CURRENCY_NAME[cur]}`;
  earn(s, r, cur, -n);
  return null;
}
export const currencyOf = (r: RegionId) => CURRENCY_NAME[REGIONS[r].pay];
export const purse = (s: GameState, r: RegionId) => bal(s, r, REGIONS[r].pay);

// Paving Route 9: the Route 9 crew starts over with more asphalt under it. The Bypass is untouched.
// Asphalt pays for progress once: 1 per Route 9 fight cleared, 10 per lot, the first time you get there (from lot 1 on).
// A full clear pays the rest of the 144, and every full clear after that pays all 144; an early repave after one pays nothing.
export const PAVE_ASPHALT = FIGHTS[0].length + 10 * REGIONS[0].lots.length;
const worth = (fights: number) => fights + 10 * FIGHTS[0].slice(0, fights).filter((f) => f.boss).length;
export const dawned = (s: GameState) => s.paved >= FIGHTS[0].length; // a repave at dawn has happened
export function asphaltGain(s: GameState) {
  if (regionDone(s, 0)) return dawned(s) ? PAVE_ASPHALT : PAVE_ASPHALT - worth(s.paved);
  if (dawned(s) || lotsTaken(s, 0) < 1) return 0;
  return Math.max(0, Math.floor(EARLY_PAVE * (worth(s.crews[0].frontier) - worth(s.paved))));
}
export function pave(s: GameState): GameState {
  const gain = asphaltGain(s);
  if (!gain) return s;
  s.paved = regionDone(s, 0) ? FIGHTS[0].length : Math.max(s.paved, s.crews[0].frontier);
  s.crews[0] = newCrew(0);
  s.goodwill = 0;
  s.asphalt += gain;
  s.paves++;
  s.time = 0;
  s.view = 0;
  s.ending = 0;
  s.find = null;
  log(s, 0, `Route 9 repaved: +${gain} asphalt. Uncle Sal's pawn shop opens at 9, same as always.`);
  return s;
}
// The gate: after the first repave at dawn a man waits by the Fun Zone pay phone. Hearing him out opens the new road, its sign still closed.
export const strangerHere = (s: GameState) => dawned(s) && !s.bypass;
export function hearHimOut(s: GameState) {
  if (!strangerHere(s)) return;
  s.bypass = true;
  s.crews[1].closed = true;
}
// Asphalt is Route 9's: +2% rent, stats and Goodwill each. The Bypass only gets Route 9 through Equity.
// Plaza buys (sinks.ts) are Route 9's too: billboards and ad runs raise rent, pylons stats, water towers HP.
export const sinkRentMult = (s: GameState) => 1 + landmarkBuff(s, 'billboard') + AD.rent * s.ads;
export const sinkStatMult = (s: GameState, r: RegionId) => (r === 0 ? 1 + landmarkBuff(s, 'pylon') : 1);
export const sinkHpBonus = (s: GameState) => landmarkBuff(s, 'tower');
export const asphaltMult = (s: GameState, r: RegionId) => (r === 0 ? 1 + ASPHALT_BONUS * s.asphalt : 1) * sinkStatMult(s, r);


export const regionDone = (s: GameState, r: RegionId) => s.crews[r].frontier >= FIGHTS[r].length;
export function cleared(s: GameState, r: RegionId, zone: number, i: number) {
  const idx = fightIndex(r, zone, i);
  return idx >= 0 && s.crews[r].frontier > idx;
}
export const lotsTaken = (s: GameState, r: RegionId) => REGIONS[r].lots.filter((l, z) => cleared(s, r, z, l.fights)).length;
// Once a region is done its last boss is on your crew, so the crew farms the fight before him.
export const topFight = (s: GameState, r: RegionId) => Math.min(s.crews[r].frontier, FIGHTS[r].length - 1);
export const fightOf = (s: GameState, r: RegionId) => FIGHTS[r][Math.min(s.crews[r].at, FIGHTS[r].length - 1)];

// Shops arrive in a fixed order as fights are cleared.
export function available(s: GameState, sh: ShopDef) {
  if (sh.dawn) return s.bypass;
  return sh.fight === -1 || cleared(s, sh.region, sh.zone, sh.fight);
}
export const leaseCur = (sh: ShopDef): Currency => REGIONS[sh.dawn ? 1 : sh.region].leaseIn;
export const leased = (s: GameState, r: RegionId) => SHOP_LIST.filter((x) => x.region === r && s.crews[r].shops[x.id]);
export const forLease = (s: GameState, r: RegionId) => SHOP_LIST.filter((x) => x.region === r && !s.crews[r].shops[x.id] && available(s, x));

// A shop's hire fights at its renovation level plus the shop's tier: pricier storefronts send better people,
// so a dollar of renovation buys about the same strength anywhere on the strip.
export const tierOf = (id: string) => Math.max(0, Math.round(Math.log(SHOPS[id].reno / 5) / Math.log(RENO_GROWTH)));
export function powerLevel(s: GameState, id: string): number {
  const sh = SHOPS[id];
  const lv = s.crews[sh.region].shops[id] ?? 0;
  if (!sh.dawn) return lv + tierOf(id);
  // Plaza Management: Sal fights at the best storefront's level, plus his own renovations
  const top = Math.max(1, ...SHOP_LIST.filter((x) => x.region === sh.region && !x.dawn && s.crews[sh.region].shops[x.id]).map((x) => powerLevel(s, x.id)));
  return top + lv - 1;
}
// Plaza Management's renovations: +MGMT_RENT rent per level on both roads
export const mgmtMult = (s: GameState) => 1 + MGMT_RENT * (s.crews[0].shops.mgmt ?? 0);
// Bosses who quit and joined that region's crew; they fight at the crew's average power level.
export const joined = (s: GameState, r: RegionId) => REGIONS[r].lots.filter((l, z) => cleared(s, r, z, l.fights)).map((l) => l.boss.joins);
export function bossLevel(s: GameState, r: RegionId): number {
  const lv = leased(s, r).map((x) => powerLevel(s, x.id));
  return Math.max(1, Math.round(lv.reduce((a, b) => a + b, 0) / Math.max(1, lv.length)));
}
// The whole crew, front to back: [battler id, level]
export function roster(s: GameState, r: RegionId): [string, number][] {
  const out: [string, number][] = leased(s, r).map((x) => [x.battler, powerLevel(s, x.id)]);
  const bl = bossLevel(s, r);
  for (const id of joined(s, r)) out.push([id, bl]);
  return out.sort((a, b) => ROLES.indexOf(BATTLERS[a[0]].role) - ROLES.indexOf(BATTLERS[b[0]].role));
}

export const rentOf = (s: GameState, id: string, level = s.crews[SHOPS[id].region].shops[id] ?? 0) => (level ? SHOPS[id].rent * RENT_GROWTH ** (level - 1) * asphaltMult(s, SHOPS[id].region) * mgmtMult(s) : 0);
export const rentPerSec = (s: GameState, r: RegionId) => leased(s, r).reduce((a, x) => a + rentOf(s, x.id), 0) * (r === 0 ? sinkRentMult(s) : 1);
export const renovateCost = (id: string, level: number) => Math.round(SHOPS[id].reno * RENO_GROWTH ** (level - 1));
export const trainCost = (r: RegionId, level: number) => Math.round(TRAIN_BASE[r] * TRAIN_GROWTH ** level);

export function log(s: GameState, r: RegionId, text: string, tone: LogLine['tone'] = 'info', live = false) {
  if (live) {
    const last = [...s.log].reverse().find((l) => l.r === r);
    if (last?.live) return void Object.assign(last, { t: s.time, text, tone, n: undefined });
    return void s.log.push({ t: s.time, r, text, tone, live });
  }
  for (let i = s.log.length - 1; i >= Math.max(0, s.log.length - 3); i--) {
    const l = s.log[i];
    if (l.r === r && l.text === text) {
      l.n = (l.n ?? 1) + 1; // collapse repeats ("x12")
      l.t = s.time;
      return;
    }
    if (l.r === r) break;
  }
  s.log.push({ t: s.time, r, text, tone });
  // keep the last LOG_KEEP lines per crew
  if (s.log.filter((l) => l.r === r).length > LOG_KEEP) s.log.splice(s.log.findIndex((l) => l.r === r), 1);
}

export function lease(s: GameState, id: string): string | null {
  const sh = SHOPS[id];
  const c = sh && s.crews[sh.region];
  if (!sh || c.shops[id]) return 'Already yours';
  if (!available(s, sh)) return 'Not available yet';
  const err = spend(s, sh.region, leaseCur(sh), sh.lease);
  if (err) return err;
  c.shops[id] = 1;
  log(s, sh.region, `${sh.name} leased. ${BATTLERS[sh.battler].name} joins the crew.`, 'capture');
  return null;
}

export function renovate(s: GameState, id: string): string | null {
  const sh = SHOPS[id];
  const c = s.crews[sh.region];
  const lv = c.shops[id];
  if (!lv) return 'Lease it first';
  const err = spend(s, sh.region, 'cash', renovateCost(id, lv));
  if (err) return err;
  c.shops[id] = lv + 1;
  return null;
}

export function train(s: GameState, r: RegionId, role: Role): string | null {
  const c = s.crews[r];
  const err = spend(s, r, REGIONS[r].trainIn, trainCost(r, c.train[role]));
  if (err) return err;
  c.train[role]++;
  return null;
}

// Goodwill -> Equity, whole Equity only. One way.
export function convert(s: GameState, equity = Infinity): string | null {
  if (!s.bypass) return 'Nothing to convert into';
  const n = Math.min(equity, Math.floor(s.goodwill / GOODWILL_PER_EQUITY));
  if (n < 1) return DAWN.convertShort;
  s.goodwill -= n * GOODWILL_PER_EQUITY;
  s.equity += n;
  s.stats.banked += n;
  log(s, 1, DAWN.converted(n * GOODWILL_PER_EQUITY, n));
  return null;
}

// ---- Patrols: hired one lot at a time from the lot track, in Goodwill (Equity on the Bypass), priced in farming time.
// A patrolled lot climbs back up after a few farmed wins, and a fresh loss there drops the crew back to a fight it can win.
export const autoCovers = (s: GameState, r: RegionId, zone: number) => s.crews[r].contracts.includes(zone);
export const patrolPrice = (_s: GameState, r: RegionId, zone: number) => Math.round(PATROL_WINS * FIGHTS[r].find((f) => f.zone === zone)!.pay);
// Everyone steps out back for a smoke. Full HP when they come back.
export function smokeBreak(s: GameState, r: RegionId) {
  const c = s.crews[r];
  c.wounds = {};
  c.regroup = c.smoke = SMOKE_BREAK_SECONDS;
  c.queueEnter = -1; // the line walks off
}
export const lotReached = (s: GameState, r: RegionId, zone: number) => zone <= FIGHTS[r][Math.min(s.crews[r].frontier, FIGHTS[r].length - 1)].zone;
export function patrolBlock(s: GameState, r: RegionId, zone: number): string | null {
  if (autoCovers(s, r, zone)) return 'Already patrolled';
  if (!lotReached(s, r, zone)) return 'Not open yet';
  return null;
}
export function buyPatrol(s: GameState, r: RegionId, zone: number): string | null {
  const err = patrolBlock(s, r, zone) ?? spend(s, r, REGIONS[r].trainIn, patrolPrice(s, r, zone));
  if (err) return err;
  const c = s.crews[r];
  c.contracts.push(zone);
  log(s, r, `Patrol hired: ${REGIONS[r].lots[zone].name}.`);
  return null;
}

// ---- fighter slots and the lineup. Buffers stand on the curb: always on, never in a slot. Bosses from the break room
// don't take a slot either: auto fields them all, and by hand they can be fielded or benched freely.
const inSlot = (s: GameState, r: RegionId, ids: string[]) => {
  const free = new Set(joined(s, r));
  return ids.filter((id) => !free.has(id));
};
export const slotsOf = (s: GameState, r: RegionId) => Math.min(MAX_SLOTS, START_SLOTS + s.crews[r].slotBuys + roomSlots(s, r));
export const slotPrice = (s: GameState, r: RegionId) => (slotsOf(s, r) >= MAX_SLOTS ? Infinity : (SLOT_PRICES[r][s.crews[r].slotBuys] ?? Infinity));
export function buySlot(s: GameState, r: RegionId): string | null {
  const price = slotPrice(s, r);
  if (!isFinite(price)) return 'No more slots for sale here';
  const err = spend(s, r, REGIONS[r].trainIn, price);
  if (err) return err;
  s.crews[r].slotBuys++;
  return null;
}
export const curb = (s: GameState, r: RegionId) => roster(s, r).filter(([id]) => BATTLERS[id].role === 'buffer');
export const fighters = (s: GameState, r: RegionId) => roster(s, r).filter(([id]) => BATTLERS[id].role !== 'buffer');

// The auto pick: best tank (two against hard hitters), a healer (two from 7 slots), counters for this fight, then raw power.
export function autoLineup(s: GameState, r: RegionId, fight = s.crews[r].at): string[] {
  const n = slotsOf(s, r);
  const free = joined(s, r).filter((id) => BATTLERS[id].role !== 'buffer');
  const pool = fighters(s, r).filter(([id]) => !free.includes(id)).map(([id, lv]) => {
    const st = statsOf(s, r, id, lv);
    return { id, role: BATTLERS[id].role, hp: st.hp, power: (st.hp * st.dmg) / st.interval };
  });
  const out: string[] = [];
  const take = (ids: string[]) => ids.forEach((id) => out.length < n && !out.includes(id) && out.push(id));
  const by = (role: Role, k: keyof (typeof pool)[number]) => pool.filter((p) => p.role === role).sort((a, b) => (b[k] as number) - (a[k] as number)).map((p) => p.id);
  const foes = enemyLineup(r, Math.min(fight, FIGHTS[r].length - 1));
  take(by('tank', 'hp').slice(0, foes.some((e) => e.def.tell === 'hard') && n >= 6 ? 2 : 1));
  take(by('heal', 'power').slice(0, n >= 7 ? 2 : 1));
  take([...new Set(foes.map((e) => e.def.weak))].filter((id) => pool.some((p) => p.id === id)).slice(0, 2));
  take(pool.filter((p) => p.role !== 'tank').sort((a, b) => b.power - a.power).map((p) => p.id));
  take(pool.map((p) => p.id));
  return [...out, ...free];
}
export function lineupOf(s: GameState, r: RegionId): string[] {
  const c = s.crews[r];
  if (!c.lineup) return autoLineup(s, r);
  const have = new Set(fighters(s, r).map(([id]) => id));
  const picked = c.lineup.filter((id) => have.has(id));
  const slotted = new Set(inSlot(s, r, picked).slice(0, slotsOf(s, r)));
  return picked.filter((id) => slotted.has(id) || !inSlot(s, r, [id]).length);
}
export const slotsUsed = (s: GameState, r: RegionId) => inSlot(s, r, lineupOf(s, r)).length;
export function toggleField(s: GameState, r: RegionId, id: string): string | null {
  const c = s.crews[r];
  const now = lineupOf(s, r);
  if (now.includes(id)) c.lineup = now.filter((x) => x !== id);
  else if (inSlot(s, r, [id]).length && inSlot(s, r, now).length >= slotsOf(s, r)) return fieldFull(s, r);
  else c.lineup = [...now, id];
  return null;
}
// Where more slots can still come from on this road. Empty once the lot is maxed or nothing is left to buy.
export function slotSources(s: GameState, r: RegionId): string[] {
  if (slotsOf(s, r) >= MAX_SLOTS) return [];
  const c = s.crews[r];
  const out: string[] = [];
  const officeLeft = SLOT_PRICES[r].length - c.slotBuys > 0;
  if (r === 0) {
    if (officeLeft) out.push('the Back Office (Goodwill)');
    if (perk(s, 'slot') < 2) out.push('the Fun Zone prize counter');
  } else {
    if (officeLeft) out.push(DAWN.slotWhere.office);
    if (perk(s, 'bpSlot') < 1) out.push(DAWN.slotWhere.stool);
    if (s.room.shuffle < 3) out.push(DAWN.slotWhere.shuffle);
  }
  return out;
}
export function fieldFull(s: GameState, r: RegionId): string {
  const n = slotsOf(s, r);
  const where = slotSources(s, r);
  const head = `The field is full (${n}/${n}). Bench someone first.`;
  return where.length ? `${head} Or buy another slot: ${where.join(' or ')}.` : head;
}
export const autoPick = (s: GameState, r: RegionId) => (s.crews[r].lineup = null);
// Arcade and bar perks that add slots (the prize counter, the shuffleboard board). Filled in by the Game Room.
export const roomSlots = (s: GameState, r: RegionId) => (r === 0 ? perk(s, 'slot') : perk(s, 'bpSlot') + (s.room.shuffle >= 3 ? 1 : 0));

export function advance(s: GameState, r: RegionId, dir: 1 | -1): string | null {
  const c = s.crews[r];
  const to = c.at + dir;
  if (to < 0 || to > topFight(s, r)) return dir > 0 ? 'Win this one first' : 'Already at the first fight';
  c.at = to;
  c.farmed = 0;
  c.parked = dir < 0; // stepping down by hand holds the patrol until ▸ or the next clear
  // A fight you haven't cleared: smoke break first. A cleared one gets in line behind whoever is already out there.
  if (to === c.frontier) (c.battle = null), smokeBreak(s, r);
  return null;
}

export function view(s: GameState, r: RegionId): string | null {
  if (r === 1 && !s.bypass) return 'No such road';
  s.view = r;
  s.find = null;
  return null;
}

// Live earning rates: what actually came in over the last few seconds of game time, per currency.
// Goodwill and Equity arrive in lumps after fights, so they use a 60-second window and may display as /m.

export type RateKey = 'cash0' | 'cash1' | 'goodwill' | 'equity' | 'tickets';
export const rateWindow = (key: RateKey) => (key === 'goodwill' || key === 'equity' ? 60 : RATE_WINDOW);
const MAX = 61;
const books = new Map<RateKey, { sec: number[]; amt: number[] }>();
export const lumps = new Map<RateKey, { n: number; at: number }>();
const unitHeld = new Map<RateKey, 's' | 'm'>();

export function credit(s: GameState, key: RateKey, n: number, lump = false) {
  if (!(n > 0)) return;
  const sec = Math.floor(s.totalTime);
  const N = rateWindow(key) + 1;
  let b = books.get(key);
  if (!b) books.set(key, (b = { sec: Array(MAX).fill(-1), amt: Array(MAX).fill(0) }));
  const i = sec % N;
  if (b.sec[i] !== sec) (b.sec[i] = sec), (b.amt[i] = 0);
  b.amt[i] += n;
  if (lump) lumps.set(key, { n, at: s.totalTime });
}

export function rate(s: GameState, key: RateKey): number {
  const b = books.get(key);
  if (!b) return 0;
  const win = rateWindow(key);
  const now = Math.floor(s.totalTime);
  let sum = 0;
  const N = win + 1;
  for (let i = 0; i < N; i++) if (b.sec[i] > now - win && b.sec[i] <= now) sum += b.amt[i];
  return sum / Math.max(1, Math.min(win - 1 + (s.totalTime - now), s.totalTime));
}

// /m when under 1/s, /s at or above 1.5/s, hold in the band so the label doesn't flicker.
export function rateLabel(s: GameState, key: RateKey): { n: number; unit: 's' | 'm' } {
  const rps = rate(s, key);
  let u = unitHeld.get(key) ?? (rps >= 1.5 ? 's' : 'm');
  if (rps >= 1.5) u = 's';
  else if (rps < 1) u = 'm';
  unitHeld.set(key, u);
  return { n: u === 'm' ? rps * 60 : rps, unit: u };
}

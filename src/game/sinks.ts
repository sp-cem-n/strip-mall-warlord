// Plaza buys: consultants, landmarks and the ad buy. Prices are minutes of that road's rent; the buffs live in economy.ts.
// The official balance bot does not buy these, so Route 9 pacing stays on the fights.
import { REGIONS, SHOP_LIST, STEP, type RegionId } from './defs';
import { lotsTaken, log, rentPerSec, renovate, renovateCost, spend } from './economy';
import type { GameState } from './state';

const rentMinutes = (s: GameState, r: RegionId, minutes: number) => Math.max(100, Math.round(rentPerSec(s, r) * minutes * 60));

// A consultant renovates one captured lot's shops on their own once the night is over: one hire per lot.
export const CONSULT_MIN = 45;
export const CONSULT_DOES = "Renovates this lot's cheapest shop whenever the till could pay twice.";
export const consultCost = (s: GameState, r: RegionId) => rentMinutes(s, r, CONSULT_MIN);
export const hasConsultant = (s: GameState, r: RegionId, z: number) => s.consultants[r].includes(z);
export const consultOpen = (s: GameState, r: RegionId, z: number) => s.bypass && lotsTaken(s, r) > z && !hasConsultant(s, r, z);

export function hireConsultant(s: GameState, r: RegionId, z: number): string | null {
  if (!consultOpen(s, r, z)) return 'Not available';
  const err = spend(s, r, 'cash', consultCost(s, r));
  if (err) return err;
  s.consultants[r] = [...s.consultants[r], z];
  log(s, r, `Hired a consultant for ${REGIONS[r].lots[z].name}. They renovate when the till allows.`, 'info');
  return null;
}

// Landmarks stack: each copy adds half the first one's buff and costs half again as much.
export const LANDMARKS = [
  { id: 'billboard', name: 'Billboard', after: 1, minutes: 30, buff: 0.02, does: 'Route 9 rent', art: 'A faded 1991 ad over the lot.' },
  { id: 'tower', name: 'Water tower', after: 2, minutes: 50, buff: 0.03, does: 'crew HP on Route 9', art: 'PINEWOOD, in rusted letters.' },
  { id: 'pylon', name: 'Neon pylon', after: 4, minutes: 90, buff: 0.04, does: 'Route 9 crew stats', art: 'A second, quieter sign by the entrance.' },
] as const;
export type LandmarkId = (typeof LANDMARKS)[number]['id'];

export const landmarkCount = (s: GameState, id: LandmarkId) => s.landmarks.filter((x) => x === id).length;
export const landmarkBuff = (s: GameState, id: LandmarkId) => {
  const n = landmarkCount(s, id);
  return n ? LANDMARKS.find((d) => d.id === id)!.buff * (1 + (n - 1) / 2) : 0;
};
export const hasLandmark = (s: GameState, id: LandmarkId) => landmarkCount(s, id) > 0;
export const landmarkOpen = (s: GameState, id: LandmarkId) => lotsTaken(s, 0) >= LANDMARKS.find((x) => x.id === id)!.after;
export const landmarkCost = (s: GameState, id: LandmarkId) => Math.round(rentMinutes(s, 0, LANDMARKS.find((x) => x.id === id)!.minutes) * 1.5 ** landmarkCount(s, id));

export function buyLandmark(s: GameState, id: LandmarkId): string | null {
  if (!landmarkOpen(s, id)) return 'Not available';
  const err = spend(s, 0, 'cash', landmarkCost(s, id));
  if (err) return err;
  s.landmarks = [...s.landmarks, id];
  const d = LANDMARKS.find((x) => x.id === id)!;
  log(s, 0, `Put up a ${d.name.toLowerCase()} (${landmarkCount(s, id)}). +${Math.round(landmarkBuff(s, id) * 1000) / 10}% ${d.does}.`, 'capture');
  return null;
}

// The ad buy: each run is a permanent bump to Route 9 rent and brings walk-ins sooner; the reprint costs half again as much.
export const AD = { after: 1, minutes: 20, rent: 0.02, walkin: 0.04 } as const;
export const adOpen = (s: GameState) => lotsTaken(s, 0) >= AD.after;
export const adCost = (s: GameState) => Math.round(rentMinutes(s, 0, AD.minutes) * 1.5 ** s.ads);

export function buyAd(s: GameState): string | null {
  if (!adOpen(s)) return 'Not available';
  const err = spend(s, 0, 'cash', adCost(s));
  if (err) return err;
  s.ads += 1;
  log(s, 0, `Ran the ad again, run ${s.ads}.`, 'info');
  return null;
}

// Consultants at work: every 10 seconds, the cheapest renovation on their lots, if the till could pay for it twice.
export function tickSinks(s: GameState) {
  if (Math.floor(s.totalTime / 10) === Math.floor((s.totalTime - STEP) / 10)) return;
  for (const r of s.bypass ? ([0, 1] as const) : ([0] as const)) {
    let best: { id: string; cost: number } | null = null;
    for (const sh of SHOP_LIST) {
      const lv = s.crews[r].shops[sh.id];
      if (sh.region !== r || !lv || !hasConsultant(s, r, sh.zone)) continue;
      const cost = renovateCost(sh.id, lv);
      if (!best || cost < best.cost) best = { id: sh.id, cost };
    }
    if (best && s.crews[r].cash >= best.cost * 2) renovate(s, best.id);
  }
}

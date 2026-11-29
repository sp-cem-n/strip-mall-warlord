// The Back Office: a back room off the plaza. Training is a rack of time cards by the clock; consultants and landmarks are
// pinned to the corkboard; the ad buy is the radio on the floor; after dawn the safe takes Goodwill for the other till.
import { DAWN } from '../game/content/dawn';
import { app, tip, toast } from '../app';
import { BATTLERS, CURRENCY_SHORT, GOODWILL_PER_EQUITY, REGIONS, ROLES, TRAIN_STEP, type RegionId, type Role } from '../game/defs';
import { convert, currencyOf, lotsTaken, purse, roster, train, trainCost } from '../game/economy';
import { AD, LANDMARKS, adCost, adOpen, buyAd, buyLandmark, consultCost, consultOpen, hasConsultant, hireConsultant, landmarkBuff, landmarkCost, landmarkCount, landmarkOpen } from '../game/sinks';
import { icon, landmarkURL } from './art';
import { fmt } from './format';
import type { GameState } from '../game/state';

export const TRACKS: Record<Role, [string, string]> = {
  tank: ['Conditioning', 'tank HP'],
  damage: ['Sparring', 'damage dealer hits'],
  heal: ['First Aid', 'heals'],
  control: ['Paperwork', 'control effects and hits'],
  buffer: ['Team Building', 'buffer auras'],
};

// For hovers: the Back Office track that lifts this role, and where it stands.
export function trainedBy(s: GameState, r: RegionId, role: Role) {
  const lv = s.crews[r].train[role];
  return `${TRACKS[role][0]} (${currencyOf(r)}) Lv ${lv}: +${Math.round(lv * TRAIN_STEP * 100)}% ${TRACKS[role][1]}`;
}

const act = (msg: string | null, done: string) => (toast(msg ?? done), app.refresh());
const pct = (x: number) => `${Math.round(x * 1000) / 10}%`;

// the time cards: one per role, the level lives in the hover
function Rack({ r }: { r: RegionId }) {
  const s = app.s;
  const c = s.crews[r];
  const have = purse(s, r);
  const team = roster(s, r);
  return (
    <div class="bo-rack">
      {ROLES.map((role) => {
        const [name, what] = TRACKS[role];
        const lv = c.train[role];
        const cost = trainCost(r, lv);
        const who = team.filter(([id]) => BATTLERS[id].role === role).length;
        return (
          <div key={role} class={`bo-card role-edge-${role}`} {...tip(name, `Lv ${lv}: +${Math.round(lv * TRAIN_STEP * 100)}% ${what}.`, `+${TRAIN_STEP * 100}% per level.`, `${who} on the crew.`)}>
            <b>{name}</b>
            <span>+{Math.round(lv * TRAIN_STEP * 100)}%</span>
            <button class="btn small" disabled={have < cost} onClick={() => act(train(s, r, role), `${name} Lv ${lv + 1}`)}>
              {fmt(cost)} {CURRENCY_SHORT[REGIONS[r].trainIn]}
            </button>
          </div>
        );
      })}
    </div>
  );
}

// the corkboard: one consultants note with a box per captured lot, then a note per landmark (Route 9 only)
function Cork({ r }: { r: RegionId }) {
  const s = app.s;
  const cash = s.crews[r].cash;
  const lots = REGIONS[r].lots;
  const taken = lotsTaken(s, r);
  const boxes = s.bypass ? lots.map((lot, z) => ({ lot, z, hired: hasConsultant(s, r, z), open: consultOpen(s, r, z) })).filter((x) => x.hired || x.open) : [];
  const marks = r === 0 ? LANDMARKS.filter((d) => landmarkOpen(s, d.id)) : [];
  if (!boxes.length && !marks.length) return null;
  const price = consultCost(s, r);
  const later = lots.length - Math.max(taken, boxes.length);
  return (
    <div class="bo-cork">
      {boxes.length > 0 && (
        <div class="bo-note bo-consult" {...tip('Consultants', "Each one renovates its lot's cheapest shop whenever the till could pay twice.", 'They stay through a repave.')}>
          <header>
            <b>Consultants</b>
            <span>${fmt(price)} a lot</span>
          </header>
          <div class="bo-boxes">
            {boxes.map(({ lot, z, hired }) => (
              <button key={z} class={`bo-box${hired ? ' on' : ''}`} disabled={hired || cash < price} onClick={() => act(hireConsultant(s, r, z), `${lot.short} consultant hired`)}>
                <i />
                {lot.short}
              </button>
            ))}
          </div>
          {later > 0 && <span class="bo-later">{later} more as lots fall</span>}
        </div>
      )}
      {marks.map((d) => {
        const n = landmarkCount(s, d.id);
        const cost = landmarkCost(s, d.id);
        return (
          <div key={d.id} class="bo-note bo-mark" {...tip(n ? `${d.name} · ${n + 1}` : d.name, d.art, `+${pct(d.buff * (n ? 0.5 : 1))} ${d.does}${n ? `, ${pct(landmarkBuff(s, d.id))} now` : ''}.`, 'Each copy adds half and costs half again.')}>
            <img src={landmarkURL(d.id)} width={20} height={24} alt="" />
            <span>
              +{pct(d.buff * (n ? 0.5 : 1))} {d.does.replace(/^(Route 9 )?(crew )?/, '').replace(' on Route 9', '')}
              {n > 0 && <em> ×{n}</em>}
            </span>
            <button class="btn small" disabled={cash < cost} onClick={() => act(buyLandmark(s, d.id), d.name)}>
              ${fmt(cost)}
            </button>
          </div>
        );
      })}
    </div>
  );
}

// the floor: the radio (the ad buy, Route 9) and, once the night is over, the safe on both views
function Floor({ r }: { r: RegionId }) {
  const s = app.s;
  const ad = r === 0 && adOpen(s);
  if (!ad && !s.bypass) return null;
  const cost = adCost(s);
  const eq = Math.floor(s.goodwill / GOODWILL_PER_EQUITY);
  return (
    <div class="bo-floor">
      {ad && (
        <div class="bo-radio" {...tip('Ad buy', `+${pct(AD.rent)} Route 9 rent and walk-ins ${pct(AD.walkin)} sooner, every run.`, 'Each run costs half again. Walk-ins stop speeding up at twice as often.')}>
          <img src={icon('radio')} width={36} height={26} alt="" />
          <span>
            <b>Ad buy{s.ads ? ` · run ${s.ads + 1}` : ''}</b>
            <i>+{pct(AD.rent)} rent, walk-ins sooner</i>
          </span>
          <button class="btn small" disabled={s.crews[0].cash < cost} onClick={() => act(buyAd(s), 'Ad bought')}>
            ${fmt(cost)}
          </button>
        </div>
      )}
      {s.bypass && (
        <div class="bo-safe" {...tip('Night deposit', DAWN.bankTip)}>
          <img src={icon('dial')} width={18} height={18} alt="" />
          <span>
            <b>Night deposit</b>
            <i>
              {fmt(s.goodwill)} GW → {fmt(eq)} EQ
            </i>
          </span>
          <button class="btn small" disabled={s.goodwill < GOODWILL_PER_EQUITY} onClick={() => (convert(s, Math.max(1, Math.floor(eq / 2))), app.refresh())}>
            Half
          </button>
          <button class="btn small hot" disabled={s.goodwill < GOODWILL_PER_EQUITY} onClick={() => (convert(s), app.refresh())}>
            All
          </button>
        </div>
      )}
    </div>
  );
}

export function BackOffice() {
  const r = app.s.view;
  return (
    <section class="glass backoffice">
      <h2>Back Office</h2>
      <div class="bo-room">
        <div class="bo-wall">
          <img class="bo-clock" src={icon('clock')} width={28} height={40} alt="" />
          <Rack r={r} />
          <Cork r={r} />
        </div>
        <Floor r={r} />
      </div>
    </section>
  );
}

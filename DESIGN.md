# Strip Mall Warlord: design (v0.9)

What the game is, as it plays on `main`. The live plan is [docs/V10_PLAN.md](docs/V10_PLAN.md); the file map is [CONTEXT.md](CONTEXT.md). Older plan docs (v0.5 to v0.9) were folded in here on Nov 29, 2026; they are in git history before that commit.

## One night on Route 9
Fall 1997. Uncle Sal leaves you Unit A of Pinewood Plaza, a pawn shop, and a note: *Don't let them pave it.* Every storefront pays rent and sends one person to the parking lot. The crew fights its own way across six lots, each ending in a boss who quits and joins you. Route 9 ends with 25 battlers and the Developer. Then it's dawn.

Mood ("Sodium Night"): about 10:40 pm in a mall that peaked in 1991. One working lamp post, faded stall lines, a sign with one tube out. Dry, specific, a little sad, never cartoonish. Parody names only, no real brands.

## The loop
- **Fights.** Win a fight a few times to move up; a boss once. Damage sticks between fights. After a loss, a hurt win or a step into a new fight, the crew takes a 5-second smoke break and comes back full. Lose a new fight at full HP and they drop back one to farm. Enemies have a weakness (+25% from one battler) and a tell (tanky / hits hard). Everything runs offline too, up to 8 hours (12 on the Bypass).
- **Walls.** The design spine: you hit a wall, work out why, break it (Goodwill training, cash renovations, a lineup change), then hit the next. No overtime; walls are solved, not bullied. Every captured boss can be rematched at normal pay (25× only on the first capture).
- **Lineup.** Five fighters, up to nine with slot buys (Goodwill on Route 9, Equity on the Bypass). Buffers stand on the curb and never take a slot. The roster (click the lot or press R) shows stats and DPS; AUTO picks for you.
- **Patrols** cost Goodwill (about 40 of the lot's first-fight wins). On a patrolled lot the crew moves up on its own and drops back to the highest fight it can win when a new one is too much. ◂ parks them until ▸ or a new clear.
- **Walk-ins** show up in a shop on screen every 90 seconds while you watch: a little Goodwill (Equity on the Bypass), a shot at tickets (a rumor slip on the Bypass), or a 30-second rally. Never cash.

## Currencies
Talk about costs in play time, not raw dollars.
- **Cash**, one till per road (they never transfer). Rent is the engine. Buys leases, renovations (×1.1 stats, ×1.15 rent a level; Bypass renovations grow ×1.50), arcade plays and the plaza buys below.
- **Goodwill (GW)**, Route 9 fight pay. Buys the five Back Office training tracks (+5% a level, from 20 GW, ×1.3), patrols and slots. After dawn the night deposit turns it into Equity at 20 GW each, one way. Resets on a repave.
- **Equity (EQ)**, the Bypass wallet: leases, training (from 2 EQ), patrols, slots, Plaza Management (+3% rent on both roads a level). Bypass wins pay it thin on purpose; the night deposit tops it up. Kept through a repave.
- **Asphalt**, the repave reward. A full Route 9 clear pays 144 (84 fights + 10 a lot); each point is +2% Route 9 rent, stats and Goodwill, forever, stacking linearly. An early repave (any time after lot 1) pays 40% of new ground past the high-water mark; after dawn a full clear pays a flat 144 and an early repave pays 0. The plate under the scoreboard shows only when the pay is above 0.
- **Tickets**, the Fun Zone's prize currency (Skee-Ball, the Coin Pusher, the Cyclone jackpot, Night Shift). They buy the prize counter (fighter slots, perks, claw toys) and Attract levels 2–3. Global, kept through a repave.
- **Rumor slips (the Grapevine)**, the Off-Ramp's short boost: bar games drop napkins, video poker pays them by hand. One short-boost type per room: claw toys on Route 9, slips on the Bypass.

## The Back Office
A back room off the plaza (`src/ui/BackOffice.tsx`):
- **Time cards**: the five training tracks, one per role (Conditioning = tank HP, Sparring = damage dealers, First Aid = heals, Paperwork = control, Team Building = buffer auras). Paid in the road's currency.
- **Corkboard**: after dawn, one consultants note with a box per captured lot (about 45 minutes of rent each; that lot then renovates its cheapest shop whenever the till could pay twice, and keeps the consultant through a repave). On Route 9, the landmarks: billboard (+2% rent), water tower (+3% HP), neon pylon (+4% stats); each extra copy adds half and costs half again.
- **The radio**: the ad buy, Route 9. +2% rent and walk-ins 4% sooner per run (walk-ins floor at twice as often), 20 minutes of rent, ×1.5 per run.
- **The safe** (after dawn, both views): the night deposit, Goodwill into Equity.
The balance bot does not buy plaza items, so Route 9 pacing stays on the fights.

## The rooms
Two 2.5D rooms of big pixel cabinets; click a machine to play its 280×176 screen. Every game reports a quality q (0..1) and `room.ts` pays it in the room's currency (cash only as an occasional jackpot). Attract Mode (level 1 for 10 minutes of rent, 2–3 in tickets or Bypass cash) plays a machine badly every 5 / 3 / 2 minutes and leaves a YOU WON slip.
- **Fun Zone Arcade** (lease at Parking Lot fight 7, $20,000): Coin Pusher, Whac-a-Shoplifter, Skee-Ball, Claw Machine, Night Shift pinball, the Cyclone.
- **The Off-Ramp** (after dawn, at Exit 14 fight 4): Darts, Pool, Video Poker, Foosball, Shuffleboard, Bar Trivia, Pull-Tabs, Blackjack, Fairway 9.
- Quick games (Coin Pusher, Cyclone, Claw, Darts, Pull-Tabs, Video Poker, Blackjack) have no start or result screen; the rest show PRESS PLAY and a result. No machine ever closes after a win.

## Dawn and the Bypass
At the Developer's fall you keep the lights on or repave. After the first repave at dawn, a stranger by the Fun Zone pay phone (*"I know where there's more."*) opens the Bypass: a second crew, a second till, 21 units and 9 lots, timed for about twice Route 9 (~28h check-in). Both crews fight all the time; the highway button picks which one you manage. **The Bypass stays a surprise**: no pre-dawn copy may hint at it (see the leak rule in CONTEXT.md).

## Pacing targets (`bun scripts/balance.ts --guard`, six seeds)
| Player | Route 9 | Bypass after dawn | Climb losses |
|---|---|---|---|
| Check-in | 14–16h | 24–31h | 10–30% |
| Active | 11–15.5h | 21–29h | 10–30% |
| Skilled | 7–12h | 15–24h | walls only |

## Settled calls (do not reopen)
Fun Zone at Parking Lot fight 7 for $20,000; Off-Ramp at Exit 14 fight 4. Attract 5 / 3 / 2 minutes. Servicing is scrapped. Overtime and crew contracts are cut. Patrols cost Goodwill; consultants are post-dawn per-lot auto-renovation with no patrol effect. In-game currency only, no sweepstakes. Test mode (`?test=1`) stays on the live site. Bypass renovation growth 1.50, 20 GW per EQ, 12h offline cap after dawn, the Bypass hides until dawn on later runs, Bypass walls ≤60% frontier loss per lot and ≤30 boss tries. Saves get one clean wipe at 1.0. 2.5D rooms are desktop first.

## Planned, waiting on Josh
High-stakes tables (about 3× the ante, higher ceiling, after a machine is played a few times). Sell to the REIT and Uncle Sal's Rolodex (10–15 cards per sale, 12 permanent nodes including *Keep the Room*) and achievement points after the first sale. Sound (pinball voice, cabinet verbs, a hum toggle). A trivia bank of 1,200 pre-1998 questions (36 today). A "flip the sign" first-click start.

## Art rules
- **Palette:** 23 colors plus transparent (`src/art/palette.ts`). Crew role colors are fixed everywhere: tank red, damage sodium, control green, heal blue, buffer violet.
- **Grids:** people 16×24 (bosses at 2×), facades 64×56, the lot 320×150, game screens 280×176, all shown at integer scale with no smoothing. Sprite text uses a 3×5 pixel font; UI text is VT323 and headers Pixelify Sans.
- **Outline and light:** a 1px ink outline on every figure; one light source, the sodium lamp, upper left; shading is one step down the ramp; falloff is 50% or 25% checker dither, never gradients.
- **Decay:** one sign letter dimmer, grime on the stucco, empty units with a FOR LEASE card (an old shoe store, video store, tanning salon or soaped-over pizza place).
- **The page is the place:** the top bar is the roadside pylon sign with the receipt printer and a rented LED board; the plaza is cinderblock; the lot is storefront glass; the Back Office is a wood-paneled back room. Every frame and tile is a generated sprite installed as a CSS variable (`installFrames` in `src/ui/art.ts`). Nothing is hand-painted except the room backdrops and logos drawn from Toad's mockups.
- Every sprite is on `docs/spritesheet.png` (`bun scripts/spritesheet.ts`).

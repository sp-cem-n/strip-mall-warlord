# Code map

TypeScript (strict) + Preact + Vite. The simulation in `src/game` has no DOM (`step()` / `simulateAway()`); the UI is `src/ui`; art is code in `src/art`. Saves go to localStorage.

## Checks before every push to main
- `npx tsc --noEmit` and `npx vite build`.
- `bun scripts/check.ts`: invariants plus **the leak check**. Post-dawn words (Bypass, Equity, Exit 14, ...) may only appear in `src/game/content/dawn.ts`, `src/game/content/bypass.ts` and `src/debug.ts`, and no pre-dawn string or receipt line may hint at them.
- `bun scripts/balance.ts --guard`: the pacing targets in DESIGN.md, six seeds per player type (about 2 minutes). `--knob NAME=value` patches a knob from `knobs.ts`; Bypass runs need `--pave=0`; `--early` runs the early-repave bot.
- Layouts: 1280×800, 1366×768, 1440×900, 1920×1080 and 390×844.
- Commits are authored as Josh Durbin. Never commit `bun.lock` or screenshots. No force-push or history rewrite without Josh.

## src/game: the simulation
| File | What lives there |
|---|---|
| `knobs.ts` | Every balance number. The seam `balance.ts --knob` patches; re-exported by `defs.ts`. |
| `defs.ts` | Types, the assembled regions, shops, battlers and fights. |
| `content/route9.ts`, `battlers.ts`, `make.ts` | Route 9 lots, shops and the shared roster; `make.ts` holds the `B`/`S`/`E`/`W` constructors (kept apart from `defs.ts`: content files run them at import time). |
| `content/copy.ts` | Pre-dawn words: How to Play, the story, the stranger. Leak-checked. |
| `content/dawn.ts`, `content/bypass.ts` | Every post-dawn word and the Bypass content. The only files allowed to name it. |
| `state.ts` | `GameState`, crews, and the seeded rng (`rand`, `pick`). |
| `economy.ts` | Tills, leases, renovations, training, patrols, the night deposit, repaves and asphalt, and the live +/s rates for the top bar. |
| `sinks.ts` | Plaza buys: consultants, landmarks, the ad buy. |
| `battle.ts` | Combat, stats, weaknesses, tells. |
| `sim.ts` | The tick: fights, walk-ins, offline catch-up. |
| `room.ts` | The 15 machines: unlocks, prices, payouts (`pay(s, q)`), Attract, perks, claw toys, rumor slips. |
| `pusher.ts` | Coin Pusher physics. |
| `bot.ts` | The balance bots (check-in, active, skilled). |
| `save.ts` | Load/save and `fillIn`, which migrates older saves. |

## src/ui: the page
| File | What lives there |
|---|---|
| `App.tsx` | Screen layout: the pylon, the plaza and the side column (Lot, Back Office), overlays. |
| `Pylon.tsx` | The top bar: tenant panels, the receipt printer, the room doors, the LED board, the speaker. |
| `Shops.tsx` | The plaza storefronts, renovations, walk-ins, landmark art on the title. |
| `Lot.tsx`, `ZoneTrack.tsx`, `Field.tsx`, `Roster.tsx` | The Lot panel, lot signs, the battlefield canvas, the roster popup. |
| `BackOffice.tsx` | Time cards, the corkboard, the radio, the safe. |
| `GameRoom.tsx` | The two 2.5D rooms, the open-game panel, the YOU WON slip. |
| `machines.ts` | The `Game` / `Pen` interface, `newGame(id)`, idle screens. |
| `funzone.ts`, `coinpusher.ts`, `pinball.ts` | Fun Zone screens. |
| `offramp.ts`, `bargames.ts`, `bar3.ts`, `shuffle.ts` | Off-Ramp screens (Pull-Tabs, Blackjack and Fairway 9 are in `bar3.ts`). |
| `barscene.ts`, `sketch.ts` | Shared drawing: the back bar, cabinets, `clamp`/`tri`; `Sketch` draws polygons and ellipses in a mockup's coordinates. |
| `Screens.tsx` | Title, How to Play, story, saves. |
| `art.ts`, `lights.ts`, `audio.ts`, `format.ts` | Canvas/data-URL cache and CSS frames, the flicker, WebAudio, number formatting. |
| `TestPanel.tsx` | `?test=1` jump panel. |
| `styles.css` | All CSS; colors are the palette. |

## src/art
`palette.ts` (23 colors), `grid.ts` (the pixel grid and 3×5 font), `people.ts`, `storefronts.ts`, `field.ts`, `frames.ts` (UI frames, tiles, icons), `landmarks.ts`, `sign.ts` (title sign, night-sky tile), plus PNG room backdrops and logos.

## Debug URLs
`?fresh=1`, `?seed=N`, `?speed=N`, `?pause=1`, `?away=SEC`, `?oldsave=1`, `?test=1`, `?screen=boot|howto|story|game|room`. Scenario params live in `src/debug.ts` and load only when present: `advance=SEC` (`&active=1`), `roster=full` (Route 9 done), `region=1`, `lots=N`, `room=full`, `game=ID` (opens a machine), `asphalt=N`, `win=1`, `walkin=1`, `smoke=1`, `walkup=1`, `midbattle=1`, `story=all`.

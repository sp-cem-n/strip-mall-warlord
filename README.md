# Strip Mall Warlord

An idle tycoon about a dying 1990s strip mall on Route 9. Storefronts pay rent and each one sends a person to the crew, and the crew fights its own way across six parking lots. The Fun Zone arcade and the Off-Ramp bar are playable rooms of big pixel cabinets. What the game is: [DESIGN.md](DESIGN.md). Where the code is, and the checks to run before a push: [CONTEXT.md](CONTEXT.md). The live plan: [docs/V10_PLAN.md](docs/V10_PLAN.md). All art is generated pixel art in `src/art/`.

**One rule above the rest:** the Bypass is a surprise. `bun scripts/check.ts` fails if any pre-dawn file names it.

Stack: TypeScript (strict) + Preact + Vite. The simulation in `src/game` is DOM-free (`step()` / `simulateAway()`), the UI is in `src/ui`, and saves go to localStorage (a save from an older version resets, with a notice on the title screen).

```sh
npm ci
npm run dev            # play
npm run build          # tsc --noEmit + vite build
bun scripts/check.ts   # invariant checks
bun scripts/balance.ts 50 1991 [--active --every=10] [--room] [--idle] [--pave=H] [--convert=0.5] [--quiet] [--knob NAME=value]
bun scripts/balance.ts --guard   # pacing targets on 6 seeds per player type; run before pushing
bun scripts/spritesheet.ts   # docs/spritesheet.png: every sprite + the palette
```

Test mode: `?test=1` plays on its own save with a small panel to jump to any Route 9 fight, top up cash, Goodwill and tickets, unlock every machine and run time at 10× or 60×.

Debug URL params are listed in CONTEXT.md.

Audio is synthesized with WebAudio in `src/ui/audio.ts` (no sound files). It starts after the first click or key press; mute is saved in localStorage.

## GitHub Pages
`.github/workflows/deploy.yml` builds `main` at the site root, and every `v*` tag under `/vX.Y/` (each with its own save). Pushing a tag re-runs the deploy on `main` (the `github-pages` environment only accepts `main`), which rebuilds every tagged version. Local equivalent: `npm run build:pages`.

## Screenshots
`npm run build && npx vite preview &` then `node scripts/screenshots.mjs`, which needs `npx playwright install chromium` once. Output goes to `screenshots/v7/` (`OUT=` to change); v0.6's are in `screenshots/v6/`.

Live: https://sp-cem-n.github.io/strip-mall-warlord/ (older builds: `/v0.1/` … `/v0.6/`)

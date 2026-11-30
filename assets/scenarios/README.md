# Scenarios (`/scenarios`)

A 3D world of every GasFree4you feature. A hub island with the GasFree4you core and 11 floating
islands (one per scenario) joined by bridges. A small guide walks to the island you pick; inside it
he walks up to each actor while tokens (TRX, USDT, Energy, documents, API calls) fly between them.
Step list, variant switches, result card and CTA sit in the HUD.

- `/scenarios` — world map: drag to rotate, tap an island or a world in the bottom bar, filter by goal.
- `/scenarios#<id>` — the guide walks to that island and plays the scenario.
- `/scenarios#explore` — free walk game: walk the guide (WASD/arrows, click the ground, joystick on touch),
  Shift to run, Space (or the touch button) to jump. Collect 12 Energy crystals (each shows a fact) and find
  9 secrets: click the core 5 times, the Konami code, watch all 11 scenarios, stand idle until the guide
  falls asleep, 10 jumps within 15 s, a lap around the core, visit all 11 islands on foot, type "tron",
  click the comet that crosses the sky now and then. Progress is kept in the browser (`gf4u-world-v1`). A bonus for collecting
  every crystal is configured in `REWARD` in `world.js` (null = no bonus). `?debug` exposes internals as `window.__w`.
- `/scenarios-2d.html` — the same scenarios as flat 2D maps (noindex). Browsers without WebGL are
  redirected there automatically.

Ids: `portal-energy`, `service-wallet`, `auto-energy`, `calculator`, `sanctions`, `aml`,
`transfer-api`, `webhooks`, `statements`, `sub-rental`, `referral`.

## Files

- `data.js` — all content (RU/EN): scenarios, categories, UI strings, extras. Shared by both views.
- `/scenarios.html` + `world.js` + `world.css` — the 3D world (three.js from `/assets/vendor`).
- `/scenarios-2d.html` + `scenarios.js` — the 2D maps.
- `scenarios.css` — shared styles; category colors are `--c-*` tokens at the top.

## Adding or editing a scenario

Everything lives in the `SC` array in `data.js`; both views pick it up. Strings are `[ru, en]` pairs;
`{name}` placeholders are filled from the scenario's `vars(selection)`.

- `nodes` — `x/y` are % positions on desktop, `mx/my` on phones (≤720px). In 3D they map onto the island;
  `kind` picks the 3D model (`wallet`, `svc`, `portal`, `app`, `core`, `user`, `users`, `doc`, `search`,
  `calc`, `fire`, `net`, `bank`, `coins`, `mixer`, `flag`, `server`).
- `steps[].fx` — effects run in order:
  `['move', from, to, tokenKind, label]`, `['par', [moves…]]`, `['badge', node, text, 'ok'|'bad'|'gold']`,
  `['state', node, 'on'|'ok'|'stop']`, `['meter', node, 0-100]`, `['pulse', node]`, `['wait', ms]`.
- `steps[].when(sel)` — show a step only for some variants (e.g. STOP branch).
- `opts` — variant switches; the first option is the default.
- `result` — cells `[label, value, tone]` and a note; `extra` — optional block from `EXTRAS`.

## Notes

- Language: `?lang=ru|en`, then the saved choice (`gf4u-lang`, shared with `/transfer-check`), then the browser.
- `prefers-reduced-motion` shows each scenario in its final state; steps can still be clicked.
- Prices and figures are illustrative (3/6 TRX vs 6.4/13 TRX, AML 1.5–6 TRX, referral up to 8%,
  sub-rental cost 2.5 TRX, API 5.2 TRX vs 13 TRX). The webhook JSON is an illustration, not an API contract.
- In 3D the guide walks to the actor of each step (the sender of its first move, or the node of its first effect).
- Bump `?v=` on the CSS/JS links (and on the `data.js` import in `world.js` / `scenarios.js`) after changing them.

# Scenarios page (`/scenarios`)

Interactive map of every GasFree4you feature. Each scenario is a short animated map:
actors (nodes), what moves between them (tokens: TRX, USDT, Energy, documents, API calls)
and the result card. No reading of docs needed.

- `/scenarios` — map of all scenarios, filter by goal, cards grouped by area.
- `/scenarios#<id>` — one scenario: variant switches, step list, play / pause / step, result, CTA.

Ids: `portal-energy`, `service-wallet`, `auto-energy`, `calculator`, `sanctions`, `aml`,
`transfer-api`, `webhooks`, `statements`, `sub-rental`, `referral`.

## Files

- `/scenarios.html` — shell markup (header, hub, scenario containers).
- `scenarios.js` — all content (RU/EN) and the animation engine.
- `scenarios.css` — styles; category colors are `--c-*` tokens at the top.

## Adding or editing a scenario

Everything lives in the `SC` array in `scenarios.js`. Strings are `[ru, en]` pairs;
`{name}` placeholders are filled from the scenario's `vars(selection)`.

- `nodes` — `x/y` are % positions on desktop, `mx/my` on phones (≤720px).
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
- Bump `?v=` on the CSS/JS links in `scenarios.html` after changing them.

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/kimi-havery/HouseholdCompass/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/kimi-havery/HouseholdCompass/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)

# 家計コンパス — Household Compass

A household budget site for Japanese households, built for the make.fun
bounty "Make the best household budget site" (opened 26 November 2026).

## What it is

A single-page, fully static site that works offline: no build step, no
network requests, no outside fonts, images or libraries. Charts are
hand-drawn SVG; every figure is embedded in `app/figures.js`, and every
record the user types lives only in the browser's local storage. It opens
directly from its own files in desktop Chrome and on a phone.

- **01 月度收支 (Overview)** — workers'-household income, disposable
  income, spending and surplus (2025 monthly averages), a donut of the
  national spending mix, and a "compare your household" tool.
- **02 予算プラン (Budget planner)** — per-category monthly budgets
  starting from the national average, with a 50/30/20 (or 60/20/20,
  70/10/20) rule check, savings rate and an over-budget warning.
- **03 支出の内訳 (Spending breakdown)** — the ten spending categories
  of the 2025 Family Income and Expenditure Survey (they sum exactly to
  ¥314,001/month), sortable, plus comparisons by head-of-household age
  and workers'-household finances.
- **04 家計簿 (Ledger)** — add, filter and delete income/expense
  records; totals and a per-category bar chart update live.
- **05 貯蓄の目標 (Savings goals)** — three goals with progress bars
  and a months-to-goal calculator, a monthly-contribution calculator,
  and the official new-NISA limits and furusato nozei rules.
- **06 一年の波 (Through the year)** — monthly seasonality (December
  highest, February lowest) and a special-expenses saving rule of
  thumb.
- **07 見直しのコツ (Save smarter)** — a fixed-cost review checklist
  that persists, a subscription audit that totals monthly and yearly
  cost, and official help lines for households in difficulty.
- **08 出典と方法 (Sources & methods)** — every figure traced to its
  source, with notes on what is a survey figure and what is the site's
  own calculation.

## Design

Deep indigo ink on warm paper, a vermilion accent, a left-side
navigation rail on desktop that folds to a top bar on a phone —
the look of a printed household ledger, redrawn as a modern page.
Japanese first, with English section labels.

## Run it locally

```sh
node serve.ts            # serves app/ on http://localhost:8080
```

Or open `app/index.html` directly in a browser — it works from `file://` too.

## Screenshots

```sh
node shots.mjs           # real renders via headless Chromium
```

1. `1-overview.png` — overview, desktop 1280×800
2. `2-planner.png` — budget planner, desktop 1280×800
3. `3-ledger.png` — ledger, desktop 1280×800
4. `4-phone.png` — overview on a phone, 390×844

## Hand in (what main.ts does)

`main.ts` is the entry program required by the bounty: it copies `app/`
and `screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR` outside the
grader), writes `/output/dossier.json` with `buildDossier` from the
vendored `vendor/makefun-frontend.ts` (the kit's copy, unchanged), then
verifies the dossier — schema, 3–4 screenshots, each under 256 KiB and
present on disk — and self-checks the published figures in
`app/figures.js` (disposable income 532,408 − spending 346,297 =
surplus 186,111; the ten spending lines sum to 314,001; the five
seasonality months carry their published values).

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Data sources and dates

- Statistics Bureau of Japan, "Summary Results of the 2025 Family Income
  and Expenditure Survey" (released 6 February 2026) — monthly consumption
  ¥314,001 (two-or-more-person households), the ten categories, workers'
  households (income ¥653,901, spending ¥346,297, surplus ¥186,111,
  propensity to consume 65.0%), one-person households ¥173,042, spending
  by age of household head, and monthly seasonality (December ¥351,522,
  March ¥339,232, February ¥290,511, April ¥325,717, May ¥316,085).
- Financial Services Agency, NISA — tsumitate ¥1.2M/year, growth
  ¥2.4M/year, lifetime cap ¥18M.
- Ministry of Internal Affairs and Communications, furusato nozei —
  self-pay ¥2,000, one-stop exception for 5 or fewer recipient bodies.

Disposable income ¥532,408 is the published figure: income ¥653,901
minus non-consumption expenditure ¥121,493. Yearly figures (monthly × 12)
are the site's own calculations, labelled as such in the site.

## Files

```
main.ts                  entry program (copies app/ + screenshots/, writes and verifies dossier.json)
serve.ts                 tiny local static server for app/
shots.mjs                screenshot script (headless Chromium via Playwright)
shots.json               the four shots: file, route, viewport
vendor/makefun-frontend.ts   kit library, unchanged
app/index.html           the site (sidebar layout)
app/theme.css            indigo/paper design, system fonts only
app/figures.js           all figures, with source notes
app/draw.js              hand-drawn SVG charts (donut, bars, columns)
app/store.js             ledger / subscription / checklist storage (localStorage)
app/calc.js              budget rules and goal maths
app/pages.js             routing, rendering, and every control
app/favicon.svg          compass mark
screenshots/            real renders of the site (see shots.json)
LICENSE                  MIT
```

## Licence

MIT — see `LICENSE`.

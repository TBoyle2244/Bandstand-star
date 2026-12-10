# Bandstand Star v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A playable mobile-browser band-career life sim: start broke in New Orleans and rise to the Hall of Fame.

**Architecture:** Pure game logic lives in `src/engine.js` (no DOM; works in both the browser and Node), with game data in `src/data.js`. The UI lives in `src/ui.js` + `src/index.html`. `build.js` inlines everything into a single `dist/index.html`.

**Tech Stack:** Vanilla JS (ES2020), Node's `node:test` for engine tests, Playwright for one smoke screenshot.

**Spec:** `docs/2026-12-10-rock-band-game-design.md`

## Global Constraints
- Single self-contained output file `dist/index.html`. No external requests.
- Portrait-first, works in mobile Safari, tap targets ≥44px.
- No names, characters, items or art from Legends of Rock.
- Each day has 3 slots: Morning, Afternoon, Night. Gigs are Night only.
- Rent is $300, due every 7 days. Starting money is $400.
- Fame tiers: 0 = New Orleans; 50 = Baton Rouge, Lafayette, Houston, Memphis; 200 = Austin, Nashville, Atlanta; 600 = Chicago, Los Angeles, New York; 1500 = Hall of Fame.
- Genres: Rock, Punk, Metal, Blues, Funk.
- localStorage access is wrapped in try/catch.

## Review Focus
- Money goes negative when rent is due → you get an eviction warning; a second missed rent ends the game with a summary (no crash).
- Hunger or Hygiene hits 0 → the next gig is penalized and a work shift pays half, but nothing becomes NaN.
- Gig with zero songs → the gig is refused with a message.
- Travel while broke → refused.
- Corrupt or old save in localStorage → start a new game instead of crashing.

---

### Task 1: Data + engine core (state, time, needs, rent)
**Files:** Create `src/data.js`, `src/engine.js`, `test/engine.test.js`, `package.json`
**Interfaces — Produces:**
- `newGame(name, genre, seed) -> State`
- `doAction(state, actionId, arg?) -> {state, log: string[]}`
- `rng(state) -> number` (seeded, stored in state)
- Data: `CITIES`, `VENUES`, `GEAR`, `GROCERIES`, `GENRES`, `RECRUITS`

- [ ] Tests: `newGame` gives money 400, day 1, slot 0 and 4 stats in 0–10. `sleep` advances to the next day and restores energy. On day 8 rent is deducted. A missed rent with money < 300 sets `evictionWarning`, and a second miss sets `gameOver`. Needs are clamped to 0–10.
- [ ] Implement; run `node --test`. All pass.

### Task 2: Songs, rehearsal, gigs, fame
- [ ] Tests: `write` creates a song with quality 0.5–5 stars, scaled by Creativity and Inspiration. `rehearse(songId)` raises the Player level, and the Band level too when you have bandmates (both capped at 10). `gig(venueId)` returns pay ≥ 0 and fame gain, is refused with 0 songs, and is refused in a non-Night slot. Genre fit changes the outcome for the same seed. Low hunger lowers the result.

### Task 3: Shops, scratch-offs, shows, recruiting, travel
- [ ] Tests: buying gear deducts its price and raises the gear bonus. A scratch-off costs $5 and pays out by a seeded table. `seeShow` raises Inspiration. `recruit` needs fame ≥ the recruit's requirement and adds a bandmate. `travel(cityId)` is refused if the city is locked or you can't afford it; otherwise it costs money and the slot. Reaching 1500 fame sets `hallOfFame`.

### Task 4: UI + build + smoke test
- [ ] Screens: HUD (money, day, slot, needs, fame), action buttons, city/venue list, shops, band and songs list, log, new-game screen with genre picker. Save after every action.
- [ ] `node build.js` → `dist/index.html`. Playwright at 390×844: start a game, then play 10 actions with no console errors, and take a screenshot.

# Bandstand Star: notes for Claude

A band-career life sim played in mobile Safari. It's one self-contained page served by GitHub Pages from `index.html` at the repo root.

## Layout
- `src/data.js`: cities, venues, gear, homes, jobs, drinks, tours, genre match
- `src/engine.js`: all game rules. No DOM, so it can be tested in Node. Every action goes through `doAction(state, id, arg)`.
- `src/help.js`: **the in-game "How to play" guide**
- `src/show.js`: playable shows: note charts, tap timing and scoring. No DOM. The engine turns the result into a show multiplier (`readShow`)
- `src/audio.js`: Web Audio chiptune music and sound effects (no files)
- `src/ui.js` + `src/index.html`: phone UI, minigames, gig animation, newspaper
- `test/*.test.js`: rule tests (`node --test`). `test/help.test.js` checks the guide covers every feature.
- `build.js`: inlines everything into `dist/index.html` and copies it to `index.html`

## Rules for every change
1. **Update the help guide with every gameplay change.** In `src/help.js`:
   - edit the section that covers the feature, or add a section,
   - put a one-line summary at the top of `WHATS_NEW`,
   - set `UPDATED` to today's date,
   - add the feature's key words to `FEATURES` in `test/help.test.js`.
2. Keep the engine pure and add tests for new rules. Tests that sleep repeatedly should set `eventsOn = false` and `sickOn = false`, so random events and sickness don't change exact numbers.
3. New state fields go in `DEFAULTS()` in `engine.js`, so old saves still load.
4. Run `node --test`, then `node build.js` (this updates `index.html`), then commit and push to `main`.
5. All names, venues, items and bands must be original. Nothing from the Steam game Legends of Rock.

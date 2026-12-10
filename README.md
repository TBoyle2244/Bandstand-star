# Bandstand Star

A band-career life sim you play in your phone's browser. Start broke in New Orleans, work shifts, write and rehearse songs, recruit bandmates, buy gear, play gigs, travel to bigger cities, and climb to the Hall of Fame.

**Play:** https://tboyle2244.github.io/bandstand-star/

## Layout
- `index.html` — the built game (what GitHub Pages serves). Don't edit by hand.
- `src/data.js` — cities, venues, gear, groceries, names
- `src/engine.js` — game rules (no browser code)
- `src/ui.js`, `src/index.html` — phone UI
- `test/engine.test.js` — rule tests

## Develop
```
node --test        # run tests
node build.js      # rebuild index.html
```

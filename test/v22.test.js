const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const P = require('../src/show.js');
const D = require('../src/data.js');
const fresh = () => { const g = E.newGame('Tess', 'Guitar', 'Rock', 42); g.eventsOn = false; g.sickOn = false; g.slot = 2; g.fame = 60;
  g.songs = [1, 2, 3, 4, 5].map(i => ({ id: 'q' + i, title: 'Song ' + i, quality: i, player: 6, band: 0 })); return g; };
const venue = D.VENUES.find(v => v.city === 'nola' && v.minFame === 0).id;
const play = (s, show) => E.doAction(s, 'gig', venue, show);
const best = ['q4', 'q1', 'q2', 'q3', 'q5'], worst = ['q2', 'q3', 'q4', 'q5', 'q1'];

test('good timing beats a quick show, bad timing is worse', () => {
  const s = fresh(), q = play(s).result.score;
  assert.ok(play(s, { groove: 1, order: best }).result.score > q);
  assert.ok(play(s, { groove: 0, order: best }).result.score < q);
});
test('a perfect night is worth at most about 19%', () => {
  const s = fresh(), q = play(s).result.score, top = play(s, { groove: 1, order: best, encore: 1 }).result.score;
  assert.ok(top / q > 1.1 && top / q < 1.21, String(top / q));
});
test('song order: strong closers help, weak ones hurt, repeats count for less', () => {
  const s = fresh();
  assert.ok(E.setFlow(s, best).bonus > 0); assert.ok(E.setFlow(s, worst).bonus < 0);
  s.lastCloser = 'q5'; const gentle = ['q3', 'q1', 'q2', 'q4', 'q5'];
  const stale = E.setFlow(s, gentle).bonus; s.lastCloser = null;
  assert.ok(stale < E.setFlow(s, gentle).bonus);
  s.lastCloser = 'q5'; s.signature = 'q5'; assert.equal(E.setFlow(s, gentle).stale, false);
});
test('the game remembers your song order, and a quick show clears the repeat closer', () => {
  const r = play(fresh(), { groove: 0.7, order: best }).state;
  assert.deepEqual(E.showOrder(r), best); assert.equal(r.lastCloser, 'q5');
  assert.equal(play(fresh()).state.lastCloser, null);
});
test('encores: need 60% timing, can help or hurt, and openers never get one', () => {
  const s = fresh(), sc = show => play(s, { order: best, ...show }).result.score;
  assert.ok(sc({ groove: 0.8, encore: 1 }) > sc({ groove: 0.8 })); assert.ok(sc({ groove: 0.8, encore: 0 }) < sc({ groove: 0.8 }));
  assert.equal(sc({ groove: 0.5, encore: 1 }), sc({ groove: 0.5 }));
  assert.equal(E.canEncore(0.9, true), false);
});
test('nonsense show results are treated as safe values', () => {
  const s = fresh(), q = play(s).result.score;
  assert.equal(play(s, { groove: NaN }).result.score, q);
  assert.equal(play(s, { groove: 99, order: best }).result.score, play(s, { groove: 1, order: best }).result.score);
  assert.ok(play(s, { groove: 0.5, order: ['q1', 'q1', 'zz'] }).result);
});
test('old saves without the new fields still load and play', () => {
  const s = fresh(); delete s.setOrder; delete s.lastCloser;
  assert.ok(play(E.loadGame(JSON.stringify(s)), { groove: 0.8 }).result);
});
test('every genre gets a fair chart: a playable number of notes, never too close together', () => {
  for (const g of D.GENRES) for (let seed = 1; seed < 60; seed++) for (const enc of [false, true]) {
    const c = P.makeChart(g, seed, enc);
    assert.ok(c.notes.length >= 7 && c.length < 9, `${g} ${c.notes.length} ${c.length}`);
    for (let i = 1; i < c.notes.length; i++) assert.ok(c.notes[i].t - c.notes[i - 1].t > 0.17);
  }
});
test('charts are the same every time for the same show', () => assert.deepEqual(P.makeChart('Funk', 9), P.makeChart('Funk', 9)));
test('tapping: on time is perfect, a bit off is good, wrong lane or too far off hits nothing', () => {
  const mk = () => [{ t: 2, lane: 1 }];
  assert.equal(P.tap(mk(), 1, 2.01, 0.14).hit, 'perfect'); assert.equal(P.tap(mk(), 1, 2.1, 0.14).hit, 'good');
  assert.equal(P.tap(mk(), 0, 2, 0.14), null); assert.equal(P.tap(mk(), 1, 2.3, 0.14), null);
});
test('groove: skipping is average, mashing does not pay', () => {
  const notes = Array.from({ length: 10 }, (_, i) => ({ t: i, lane: 0 }));
  assert.equal(P.groove(notes, 0, true), 0.5); assert.equal(P.groove(notes, 0), 0);
  assert.ok(P.groove(notes.map(n => ({ ...n, hit: 'good' })), 20) === 0);
  assert.ok(P.windowFor(10) > P.windowFor(0)); assert.ok(P.windowFor(5, true) < P.windowFor(5));
});

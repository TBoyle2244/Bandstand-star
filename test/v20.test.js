const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const fresh = (seed = 42) => { const g = E.newGame('T', 'Guitar', 'Rock', seed); g.eventsOn = false; g.money = 2000;
  g.songs = [1, 2, 3, 4, 5].map(i => ({ id: 'q' + i, title: 'Q' + i, quality: 3, player: 5, band: 3 })); return g; };
const act = (s, id, arg) => E.doAction(s, id, arg).state;

test('a routine week advances 7 days, plays gigs, keeps you fed and healthy', () => {
  const r = E.autoRun(fresh(), { days: 7 });
  assert.equal(r.summary.days, 7); assert.ok(r.summary.shows >= 5); assert.equal(r.state.sickDays, 0);
  assert.ok(r.state.hunger > 0); assert.ok(r.state.songs.length >= 5);
});

test('a broke player works shifts during the routine', () => {
  const s = fresh(); s.money = 50; const r = E.autoRun(s, { days: 3 });
  assert.ok(r.log.some(t => /shift/.test(t)));
});

test('fast-forward stops when an event needs a choice', () => {
  let s = fresh(7); s.eventsOn = true; s.band.push(E.makeRecruit(s, 'Drums', 0));
  const r = E.autoRun(s, { days: 56 });
  assert.ok(r.summary.days < 56 || !r.state.event);
  if (r.state.event) assert.match(r.summary.stop, /decision/);
});

test('it can play out a whole tour', () => {
  let s = fresh(); s.fame = 60; s.van = true; s.money = 5000; E.refreshTours(s); s = act(s, 'tourAccept', s.tourOffers[0].id);
  const r = E.autoRun(s, { days: 20, untilTourEnds: true });
  assert.equal(r.state.tour, null); assert.match(r.summary.stop, /tour is over/); assert.ok(r.summary.shows >= 3);
});

test('time off: no gigs, just rest; a 4-week break is a year', () => {
  const s = fresh(); s.money = 5000; const y0 = E.year(s);
  const r = E.autoRun(s, { days: 28, mode: 'rest' });
  assert.equal(r.summary.shows, 0); assert.equal(E.year(r.state), y0 + 1);
});

test('big enough bands quit the day job for good', () => {
  let s = fresh(); s.fame = 250; s.eventsOn = false; s.hunger = 10; s = act(s, 'sleep');
  assert.equal(s.fullTime, true); assert.match(E.doAction(s, 'work').log.join(' '), /full-time/);
  let t = fresh(); t.label = { name: 'X', perRecord: 1, showCut: 5 }; t.hunger = 10; t = act(t, 'sleep'); assert.equal(t.fullTime, true);
});

test('long fast-forward careers stay sane', () => {
  let s = fresh(3); s.eventsOn = true;
  for (let i = 0; i < 40; i++) {
    const r = E.autoRun(s, { days: 28 }); s = r.state;
    if (s.event) s = act(s, 'choose', 0);
    if (s.gameOver) break;
    for (const k of ['money', 'fame', 'hunger', 'energy']) assert.ok(Number.isFinite(s[k]), k);
  }
});

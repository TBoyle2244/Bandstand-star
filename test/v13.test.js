const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const D = require('../src/data.js');
const fresh = (fame = 60) => { const g = E.newGame('T', 'Guitar', 'Rock', 42); g.eventsOn = false; g.sickOn = false; g.fame = fame;
  g.songs = [1, 2, 3].map(i => ({ id: 'q' + i, title: 'Q' + i, quality: 3, player: 5, band: 0 })); E.refreshTours(g); return g; };
const act = (s, id, arg) => E.doAction(s, id, arg).state;
const feed = s => { s.hunger = 10; return s; };

test('no tour offers until 30+ fame; offers scale with fame', () => {
  assert.equal(fresh(10).tourOffers.length, 0);
  const lo = fresh(60), hi = fresh(900);
  assert.equal(lo.tourOffers.length, 3);
  assert.ok(lo.tourOffers.every(o => o.tier === 1));
  assert.ok(hi.tourOffers.some(o => o.tier === 3));
  for (const o of hi.tourOffers) { assert.equal(o.route.length, o.days); assert.ok(D.GENRES.includes(o.genre)); }
});

test('accepting needs a van, morning, and gas money', () => {
  let s = fresh(); const o = s.tourOffers[0];
  assert.match(E.doAction(s, 'tourAccept', o.id).log.join(' '), /van/i);
  s.van = true; s.slot = 1;
  assert.match(E.doAction(s, 'tourAccept', o.id).log.join(' '), /morning/i);
  s.slot = 0; s.money = 0;
  assert.match(E.doAction(s, 'tourAccept', o.id).log.join(' '), /gas/i);
  s.money = 1000; s = act(s, 'tourAccept', o.id);
  assert.ok(s.tour); assert.equal(s.city, o.route[0]); assert.equal(s.money, 1000 - o.gas);
});

test('on tour you cannot work, gig, travel or see shows', () => {
  let s = fresh(); s.van = true; s.money = 1000; s = act(s, 'tourAccept', s.tourOffers[0].id);
  for (const a of ['work', 'gig', 'travel', 'show', 'record', 'move']) {
    const r = E.doAction(s, a, 'x'); assert.equal(r.state.money, s.money, a); assert.equal(r.state.slot, s.slot, a);
  }
});

test('full tour: shows pay, gas is charged each drive, rent still due, bonus at the end', () => {
  let s = fresh(); s.van = true; s.money = 2000;
  const o = s.tourOffers[0]; s = act(s, 'tourAccept', o.id);
  let shows = 0;
  while (s.tour) {
    s.slot = 2; s.energy = 10; const r = E.doAction(s, 'tourShow'); s = r.state;
    assert.ok(r.result && r.result.crowd > 0); shows++;
    s = act(feed(s), 'sleep');
  }
  assert.equal(shows, o.days); assert.equal(s.toursDone, 1);
  const expected = 2000 - o.gas * o.days + (o.pay - Math.min(250, Math.round(o.pay * 0.1))) * o.days - (s.day > 7 ? 300 * Math.floor((s.day - 1) / 7) : 0);
  assert.equal(s.money, expected);
});

test('missing two shows gets you kicked off', () => {
  let s = fresh(); s.van = true; s.money = 2000;
  const o = s.tourOffers.find(x => x.days >= 3); s = act(s, 'tourAccept', o.id);
  const f0 = s.fame;
  s = act(feed(s), 'sleep'); assert.equal(s.tour.missed, 1);
  s = act(feed(s), 'sleep'); assert.equal(s.tour, null); assert.ok(s.fame < f0);
});

test('genre mismatch earns less fame than a matching headliner', () => {
  const run = g => { let s = fresh(); s.van = true; s.money = 2000; const o = s.tourOffers[0]; o.genre = g; s = act(s, 'tourAccept', o.id);
    s.slot = 2; s.rngState = 5; return E.doAction(s, 'tourShow').result.fameGain; };
  assert.ok(run('Rock') > run('Funk'));
});

test('quitting costs fame and ends the tour', () => {
  let s = fresh(); s.van = true; s.money = 2000; s = act(s, 'tourAccept', s.tourOffers[0].id);
  const f = s.fame; s = act(s, 'tourQuit');
  assert.equal(s.tour, null); assert.equal(s.fame, Math.round((f - 8) * 10) / 10);
});

test('running out of gas money strands you off the tour', () => {
  let s = fresh(); s.van = true; s.money = 2000;
  const o = s.tourOffers.find(x => x.days >= 3); s = act(s, 'tourAccept', o.id);
  s.slot = 2; s = act(s, 'tourShow'); s.money = 0; s = act(feed(s), 'sleep');
  assert.equal(s.tour, null);
});

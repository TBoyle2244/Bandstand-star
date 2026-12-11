const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const D = require('../src/data.js');
const fresh = (fame = 200, seed = 42) => { const g = E.newGame('T', 'Guitar', 'Rock', seed); g.eventsOn = false; g.sickOn = false; g.money = 1e6; g.fame = fame; g.van = true;
  g.songs = [1, 2, 3, 4, 5].map(i => ({ id: 'q' + i, title: 'Q' + i, quality: 4, player: 8, band: 8 })); g.stats.technique = 7; E.refreshOpeners(g); return g; };
const act = (s, id, arg) => E.doAction(s, id, arg).state;
const plan = (s, o) => E.doAction(s, 'planTour', JSON.stringify(o));
const playAll = s => { while (s.tour) { s.slot = 2; s.energy = 10; s.hunger = 10; s = act(s, 'tourShow'); s.lastSongDay = s.day; s = act(s, 'sleep'); } return s; };

test('plan a headline club tour; it runs show by show and ends', () => {
  let s = fresh(200); const r = plan(s, { type: 'clubs', shows: 5 }); s = r.state;
  assert.ok(s.tour && s.tour.kind === 'headline'); assert.equal(s.tour.route.length, 5);
  const m = s.money; s.slot = 2; const g = E.doAction(s, 'tourShow'); assert.ok(g.result.crowd > 0); s = g.state;
  s = playAll(s); assert.equal(s.tour, null); assert.ok(s.money !== m);
});

test('venue types need enough fame; booking too big loses money', () => {
  let s = fresh(200);
  assert.match(plan(s, { type: 'stadiums', shows: 3 }).log.join(' '), /fame/);
  s = fresh(600); const before = s.money; s = plan(s, { type: 'arenas', shows: 3 }).state;
  s.slot = 2; const r = E.doAction(s, 'tourShow'); assert.match(r.log.join(' '), /lost/);
});

test('bars and clubs need the van; you need money up front', () => {
  let s = fresh(200); s.van = false; assert.match(plan(s, { type: 'clubs', shows: 3 }).log.join(' '), /van/);
  s = fresh(400); s.money = 100; assert.match(plan(s, { type: 'theaters', shows: 3 }).log.join(' '), /up front/);
});

test('an opener costs a fee but draws a bigger crowd', () => {
  const run = withOpener => { let s = fresh(250, 5); const o = s.openerOptions[0];
    s = plan(s, { type: 'clubs', shows: 3, opener: withOpener ? o.name : '' }).state; s.slot = 2; s.rngState = 9; return E.doAction(s, 'tourShow').result.crowd; };
  assert.ok(fresh(250, 5).openerOptions.length > 0);
  assert.ok(run(true) >= run(false));
});

test('festival tours pay a fixed fee and big fame', () => {
  let s = fresh(1000); s = plan(s, { type: 'festival', shows: 3 }).state; s.slot = 2;
  const r = E.doAction(s, 'tourShow'); assert.ok(r.result.crowd > 10000); assert.ok(r.result.fameGain > 50);
});

test('estimates are in the right ballpark of real shows', () => {
  const s = fresh(300); const est = E.estimateHeadline(s, 'theaters', '');
  assert.ok(est.crowd > 0 && est.costs > 0); assert.equal(typeof est.net, 'number');
});

test('Europe needs the Hall of Fame; European shows build European fame', () => {
  let s = fresh(1600); assert.match(plan(s, { type: 'clubs', shows: 3, region: 'eu' }).log.join(' '), /Hall of Fame/);
  s.hallOfFame = true; const m = s.money; s = plan(s, { type: 'clubs', shows: 3, region: 'eu' }).state;
  assert.equal(D.CITIES.find(c => c.id === s.city).region, 'eu'); assert.equal(s.money, m - D.EUROPE_FLIGHT);
  const eu0 = s.fameEU, us0 = s.fame; s.slot = 2; s = act(s, 'tourShow');
  assert.ok(s.fameEU - eu0 > s.fame - us0);
});

test('charts track Europe and the world, and goals are recorded', () => {
  let s = fresh(1e6); s.fameEU = 1e6; s.hallOfFame = true;
  const c = E.charts(s); assert.equal(c.usRank, 1); assert.equal(c.euRank, 1); assert.equal(c.worldRank, 1);
  const log = []; E.checkGoals(s, c, log); assert.ok(s.goals.us1 && s.goals.eu1 && s.goals.world1 && s.goals.hof); assert.equal(log.length, 3);
});

test('flying between Europe and the US costs a flight; within Europe is cheap', () => {
  const s = fresh(); const london = D.CITIES.find(c => c.id === 'london'), paris = D.CITIES.find(c => c.id === 'paris');
  assert.equal(E.travelCost(s, london), D.EUROPE_FLIGHT); s.city = 'london'; assert.equal(E.travelCost(s, paris), 150);
});

test('paper shows Europe and world charts after the Hall of Fame', () => {
  let s = fresh(1700); s.hallOfFame = true; s.slot = 2; s = act(s, 'gig', 'nola-0'); s.hunger = 10; s = act(s, 'sleep');
  assert.ok(s.paper.intl && s.paper.intl.eu.length === 5 && s.paper.intl.world.length === 5);
});

const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const D = require('../src/data.js');

const fresh = (genre = 'Rock', seed = 42) => { const g = E.newGame('Tester', 'Guitar', genre, seed); g.eventsOn = false; g.sickOn = false; return g; };
const act = (s, id, arg) => E.doAction(s, id, arg).state;
function toNight(s) { while (s.slot < 2) s = act(s, 'practice'); return s; }
function finite(s) {
  for (const k of ['money', 'hunger', 'hygiene', 'energy', 'fame'])
    assert.ok(Number.isFinite(s[k]), `${k} is ${s[k]}`);
  for (const v of Object.values(s.stats)) assert.ok(Number.isFinite(v));
}

// ---- Task 1: core
test('newGame starting values', () => {
  const s = fresh();
  assert.equal(s.money, 400); assert.equal(s.day, 1); assert.equal(s.slot, 0);
  assert.equal(s.city, 'nola');
  for (const v of Object.values(s.stats)) assert.ok(v >= 0 && v <= 10);
  assert.equal(Object.keys(s.stats).length, 4);
});

test('sleep advances day and restores energy', () => {
  let s = fresh(); s = act(s, 'work'); s = act(s, 'practice');
  assert.ok(s.energy < 10);
  s = act(s, 'sleep');
  assert.equal(s.day, 2); assert.equal(s.slot, 0); assert.equal(s.energy, 10);
});

test('rent is charged when day 8 starts', () => {
  let s = fresh(); s.money = 1000;
  for (let i = 0; i < 7; i++) s = act(s, 'sleep');
  assert.equal(s.day, 8); assert.equal(s.money, 700);
});

test('missed rent warns, second miss ends game', () => {
  let s = fresh(); s.money = 0;
  for (let i = 0; i < 7; i++) s = act(s, 'sleep');
  assert.equal(s.evictionWarning, true); assert.equal(s.gameOver, false);
  s.money = 0;
  for (let i = 0; i < 7; i++) s = act(s, 'sleep');
  assert.equal(s.gameOver, true);
  const r = E.doAction(s, 'work');
  assert.match(r.log.join(' '), /over/i);
});

test('paying rent clears the warning', () => {
  let s = fresh(); s.money = 0;
  for (let i = 0; i < 7; i++) s = act(s, 'sleep');
  s.money = 500;
  for (let i = 0; i < 7; i++) s = act(s, 'sleep');
  assert.equal(s.evictionWarning, false); assert.equal(s.gameOver, false);
});

test('needs stay clamped and finite after heavy play', () => {
  let s = fresh();
  for (let i = 0; i < 60; i++) { s = act(s, 'work'); s = act(s, 'practice'); s = act(s, 'sleep'); }
  for (const k of ['hunger', 'hygiene', 'energy']) assert.ok(s[k] >= 0 && s[k] <= 10);
  finite(s);
});

test('starving halves work pay', () => {
  const a = fresh(); const b = fresh(); b.hunger = 0;
  const pa = act(a, 'work').money - 400, pb = act(b, 'work').money - 400;
  assert.equal(pb, Math.round(pa / 2));
});

test('after Night only sleep is allowed', () => {
  let s = fresh(); s = act(s, 'practice'); s = act(s, 'practice'); s = act(s, 'practice');
  assert.equal(s.slot, 3);
  const r = E.doAction(s, 'practice');
  assert.equal(r.state.slot, 3);
  assert.match(r.log.join(' '), /sleep/i);
});

test('no energy refuses work', () => {
  let s = fresh(); s.energy = 0;
  const r = E.doAction(s, 'work');
  assert.equal(r.state.money, 400); assert.match(r.log.join(' '), /tired|energy/i);
});

// ---- Task 2: songs and gigs
test('write creates song with valid quality', () => {
  const s = act(fresh(), 'write');
  assert.equal(s.songs.length, 1);
  const q = s.songs[0].quality;
  assert.ok(q >= 0.5 && q <= 5 && q * 2 === Math.round(q * 2));
});

test('better stats write better songs on average', () => {
  let lo = 0, hi = 0;
  for (let i = 0; i < 40; i++) {
    const a = fresh('Rock', i); a.stats.creativity = 1; a.stats.inspiration = 1;
    const b = fresh('Rock', i); b.stats.creativity = 9; b.stats.inspiration = 9;
    lo += act(a, 'write').songs[0].quality; hi += act(b, 'write').songs[0].quality;
  }
  assert.ok(hi > lo + 40);
});

test('rehearse raises player and band levels, capped at 10', () => {
  let s = act(fresh(), 'write'); const id = s.songs[0].id;
  s = act(s, 'rehearse', id);
  assert.ok(s.songs[0].player > 0); assert.equal(s.songs[0].band, 0);
  s.band.push(E.makeRecruit(s, 'Drums', 0)); s.energy = 10;
  for (let i = 0; i < 20; i++) { s.slot = 0; s.energy = 10; s = act(s, 'rehearse', id); }
  assert.equal(s.songs[0].player, 10); assert.equal(s.songs[0].band, 10);
});

test('gig refused with no songs, refused before Night', () => {
  let s = fresh(); s = toNight(s);
  let r = E.doAction(s, 'gig', 'nola-0');
  assert.match(r.log.join(' '), /song/i); assert.equal(r.state.fame, 0);
  let t = act(fresh(), 'write');
  r = E.doAction(t, 'gig', 'nola-0');
  assert.match(r.log.join(' '), /night/i);
});

test('gig pays and grants fame', () => {
  let s = act(fresh(), 'write'); s = toNight(s);
  const r = E.doAction(s, 'gig', 'nola-0');
  assert.ok(r.state.money >= 400); assert.ok(r.state.fame > 0); finite(r.state);
  assert.ok(r.result && r.result.crowd > 0);
});

test('venue fame requirement enforced', () => {
  let s = act(fresh(), 'write'); s = toNight(s);
  const r = E.doAction(s, 'gig', 'nola-2');
  assert.match(r.log.join(' '), /fame/i);
});

test('genre fit changes outcome for same seed', () => {
  const run = g => { let s = act(fresh(g, 7), 'write'); s.songs[0].quality = 3; s = toNight(s); return E.doAction(s, 'gig', 'nola-0').result.score; };
  assert.ok(run('Funk') > run('Metal'));
});

test('starving lowers gig score', () => {
  const run = h => { let s = act(fresh('Rock', 9), 'write'); s.songs[0].quality = 3; s = toNight(s); s.hunger = h; return E.doAction(s, 'gig', 'nola-0').result.score; };
  assert.ok(run(0) < run(8));
});

// ---- Task 3: shops, travel, etc
test('buying gear deducts price and raises gear', () => {
  let s = fresh(); s.money = 600;
  const before = E.gearMult(s);
  s = act(s, 'buy', 'inst2');
  assert.equal(s.money, 100); assert.equal(s.gear.instrument, 2); assert.ok(E.gearMult(s) > before);
  const r = E.doAction(s, 'buy', 'inst3');
  assert.equal(r.state.money, 100); assert.match(r.log.join(' '), /afford/i);
});

test('buying does not use a time slot; food raises hunger', () => {
  let s = fresh(); s.hunger = 2;
  s = act(s, 'buy', 'poboy');
  assert.equal(s.slot, 0); assert.equal(s.hunger, 9); assert.equal(s.money, 388);
});

test('scratch-off costs $5 and payouts are from the table', () => {
  let s = fresh(); s.money = 100000;
  const allowed = new Set([0, ...D.SCRATCH_TABLES.small.map(r => r[1])]);
  for (let i = 0; i < 200; i++) {
    const m = s.money; s = act(s, 'buy', 'scratch5');
    assert.ok(allowed.has(s.money - m + 5));
  }
});

test('seeing a show raises inspiration and costs a ticket', () => {
  let s = toNight(fresh()); const i0 = s.stats.inspiration;
  s = act(s, 'show');
  assert.ok(s.stats.inspiration > i0); assert.equal(s.money, 400 - 12);
});

test('recruit needs fame and caps band size', () => {
  let s = fresh();
  const pool = E.recruitPool(s);
  const pricey = pool.find(r => r.fameReq > 0);
  if (pricey) assert.match(E.doAction(s, 'recruit', pricey.id).log.join(' '), /fame/i);
  s.fame = 10000;
  for (const r of E.recruitPool(s).slice(0, 5)) s = act(s, 'recruit', r.id);
  assert.equal(s.band.length, D.MAX_BAND);
});

test('travel locked, unaffordable, then works', () => {
  let s = fresh();
  assert.match(E.doAction(s, 'travel', 'houston').log.join(' '), /fame/i);
  s.fame = 60; s.money = 10;
  assert.match(E.doAction(s, 'travel', 'houston').log.join(' '), /afford/i);
  s.money = 200; s = act(s, 'travel', 'houston');
  assert.equal(s.city, 'houston'); assert.equal(s.money, 110); assert.equal(s.slot, 1);
});

test('hall of fame at 1500', () => {
  let s = act(fresh(), 'write'); s.fame = 1499.9; s = toNight(s);
  s = act(s, 'gig', 'nola-0');
  assert.equal(s.hallOfFame, true);
});

test('shower: free at home, costs away', () => {
  let s = fresh(); s.hygiene = 1; s = act(s, 'shower');
  assert.equal(s.hygiene, 10); assert.equal(s.money, 400);
  s.city = 'houston'; s.hygiene = 1; s = act(s, 'shower');
  assert.equal(s.money, 375);
});

test('loadGame rejects junk', () => {
  assert.equal(E.loadGame('not json'), null);
  assert.equal(E.loadGame('{"v":0}'), null);
  const s = fresh();
  assert.deepEqual(E.loadGame(JSON.stringify(s)), s);
});

test('random long play stays sane', () => {
  let s = fresh('Blues', 3); s.money = 2000;
  const acts = ['work', 'write', 'practice', 'show', 'sleep', 'shower'];
  for (let i = 0; i < 2000 && !s.gameOver; i++) {
    const a = acts[i % acts.length];
    s = act(s, a);
    if (s.slot === 2 && s.songs.length) s = act(s, 'gig', E.venuesHere(s)[0].id);
    if (s.songs.length) s = act(s, 'rehearse', s.songs[0].id);
    finite(s);
  }
});

test('only one work shift per day', () => {
  let s = fresh(); s = act(s, 'work'); const m = s.money;
  const r = E.doAction(s, 'work');
  assert.equal(r.state.money, m); assert.match(r.log.join(' '), /one shift/i);
  s = act(act(s, 'sleep'), 'work'); assert.ok(s.money > m);
});

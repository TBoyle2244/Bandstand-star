const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const D = require('../src/data.js');
const fresh = (seed = 42, ev = false) => { const g = E.newGame('T', 'Guitar', 'Rock', seed); g.eventsOn = ev; g.sickOn = false; return g; };
const act = (s, id, arg) => E.doAction(s, id, arg).state;
const withSongs = (s, n, q = 3) => { for (let i = 0; i < n; i++) s.songs.push({ id: 'x' + i, title: 'Song ' + i, quality: q, player: 5, band: 0 }); return s; };

// minigame pay
test('work minigame score scales pay 0.5x to 1.4x', () => {
  const base = act(fresh(), 'work').money - 400;
  assert.equal(act(fresh(), 'work', 0).money - 400, Math.round(base * 0.5));
  assert.equal(act(fresh(), 'work', 1).money - 400, Math.round(base * 1.4));
  assert.equal(act(fresh(), 'work', 'junk').money - 400, base);
  assert.equal(act(fresh(), 'work', 7).money - 400, Math.round(base * 1.4));
});

// homes
test('moving charges fee and changes rent', () => {
  let s = fresh(); s.money = 2000;
  s = act(s, 'move', 'shotgun');
  assert.equal(s.home, 'shotgun'); assert.equal(s.money, 1300);
  for (let i = 0; i < 7; i++) s = act(s, 'sleep');
  assert.equal(s.money, 600);
  assert.match(E.doAction(fresh(), 'move', 'house').log.join(' '), /afford/i);
});

test('better home restores hygiene on sleep and adds inspiration', () => {
  let s = fresh(); s.home = 'house'; s.hygiene = 1; const i0 = s.stats.inspiration;
  s.rngState = 5; s = act(s, 'sleep');
  assert.ok(s.hygiene >= 9); assert.ok(s.stats.inspiration >= i0 + 0.6 - 1.01);
});

// van
test('van halves travel cost', () => {
  let s = fresh(); s.fame = 60; s.money = 3000;
  s = act(s, 'buy', 'van');
  assert.equal(s.van, true); assert.equal(s.money, 500);
  s = act(s, 'travel', 'houston');
  assert.equal(s.money, 455);
});

// albums
test('album needs 5 unrecorded songs and morning', () => {
  let s = fresh(); s.money = 10000;
  assert.match(E.doAction(s, 'record').log.join(' '), /5/);
  s = withSongs(s, 5);
  s.slot = 1; assert.match(E.doAction(s, 'record').log.join(' '), /morning|day/i);
  s.slot = 0; s = act(s, 'record');
  assert.equal(s.albums.length, 1); assert.equal(s.money, 8000); assert.equal(s.slot, 3);
  assert.ok(s.fame > 0); assert.ok(s.songs.every(x => x.recorded));
  assert.match(E.doAction({ ...s, slot: 0 }, 'record').log.join(' '), /5/);
});

test('royalties pay at sleep and decay', () => {
  let s = withSongs(fresh(), 5); s.money = 10000; s = act(s, 'record');
  const r0 = s.albums[0].royalty; const m = s.money;
  s = act(s, 'sleep');
  assert.equal(s.money, m + Math.round(r0)); assert.ok(s.albums[0].royalty < r0);
});

test('billboard costs rise and give fame', () => {
  let s = fresh(); s.money = 100000;
  s = act(s, 'billboard'); const f1 = s.fame;
  assert.equal(s.money, 100000 - 1500); assert.ok(f1 > 0);
  s = act(s, 'billboard'); assert.equal(s.money, 100000 - 1500 - 2100);
});

// events
test('events happen about a third of mornings and never break state', () => {
  let s = withSongs(fresh(7, true), 3); s.money = 1e6; s.band.push(E.makeRecruit(s, 'Drums', 0)); s.gear.amp = 3;
  let n = 0, choices = 0;
  for (let i = 0; i < 300; i++) {
    s = act(s, 'sleep');
    if (s.lastEvent === s.day) n++;
    if (s.event) { choices++; s = act(s, 'choose', i % 2); assert.equal(s.event, null); }
    for (const k of ['money', 'fame', 'hunger', 'hygiene', 'energy']) assert.ok(Number.isFinite(s[k]) && s[k] >= 0, k);
  }
  assert.ok(n > 60 && n < 150, 'events ' + n); assert.ok(choices > 0);
});

test('pending choice blocks slot actions', () => {
  let s = fresh(); s.event = { id: 'openmic', text: 'x', choices: ['Go', 'Pass'] };
  const r = E.doAction(s, 'work');
  assert.equal(r.state.money, 400); assert.match(r.log.join(' '), /decide|first/i);
});

test('storm cancels gigs that night', () => {
  let s = withSongs(fresh(), 1); s.slot = 2; s.stormDay = s.day;
  assert.match(E.doAction(s, 'gig', 'nola-0').log.join(' '), /storm|rain/i);
});

test('van prevents theft event', () => {
  for (let seed = 0; seed < 200; seed++) {
    let s = fresh(seed, true); s.van = true; s.gear.amp = 4; s.gear.instrument = 4;
    for (let i = 0; i < 10; i++) { s = act(s, 'sleep'); if (s.event) s = act(s, 'choose', 0); }
    assert.equal(s.gear.amp, 4); assert.equal(s.gear.instrument, 4);
  }
});

test('old saves load with new fields filled', () => {
  const s = fresh(); for (const k of ['home', 'van', 'albums', 'billboards', 'event']) delete s[k];
  const l = E.loadGame(JSON.stringify(s));
  assert.equal(l.home, 'room'); assert.equal(l.van, false); assert.deepEqual(l.albums, []); assert.equal(l.event, null);
});

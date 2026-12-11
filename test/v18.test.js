const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const D = require('../src/data.js');
const fresh = (seed = 42) => { const g = E.newGame('T', 'Guitar', 'Rock', seed); g.eventsOn = false; g.sickOn = false; g.money = 1e7;
  g.songs = [1, 2, 3, 4, 5].map(i => ({ id: 'q' + i, title: 'Q' + i, quality: 3, player: 5, band: 5 })); return g; };
const act = (s, id, arg) => E.doAction(s, id, arg).state;
const sleepN = (s, n) => { for (let i = 0; i < n; i++) { s.hunger = 10; s.lastSongDay = s.day; s.lastAlbumDay = s.day; s = act(s, 'sleep'); } return s; };

test('you start at 22 in year 1 and age one year every 28 days', () => {
  let s = fresh(); assert.equal(E.age(s), 22); assert.equal(E.year(s), 1);
  s = sleepN(s, 28); assert.equal(E.year(s), 2); assert.equal(E.age(s), 23);
});

test('recruits have ages and retirement ages', () => {
  const s = fresh();
  for (const r of s.pool) { const a = E.memberAge(s, r); assert.ok(a >= 18 && a <= 50, 'age ' + a); assert.ok(r.retireAge >= 62 && r.retireAge <= 68); }
});

test('members retire when they reach their retirement age at the new year', () => {
  let s = fresh(); const m = E.makeRecruit(s, 'Drums', 0); m.born = s.day - 64 * 28 - 27; m.retireAge = 65; m.mood = 10; s.band.push(m);
  s.lastGigDay = 1e9;
  const r = E.doAction(sleepN(s, 27), 'sleep');
  assert.equal(r.state.band.length, 0); assert.match(r.log.join(' '), /retired/);
});

test('older musicians need rest after a tour and cannot start another', () => {
  let s = fresh(); s.born = s.day - 55 * 28; s.fame = 60; s.van = true; E.refreshTours(s);
  const o = s.tourOffers[0]; s = act(s, 'tourAccept', o.id);
  while (s.tour) { s.slot = 2; s.energy = 10; s = act(s, 'tourShow'); s.hunger = 10; s = act(s, 'sleep'); }
  assert.ok(s.restUntil > s.day); E.refreshTours(s);
  assert.match(E.doAction(s, 'tourAccept', s.tourOffers[0].id).log.join(' '), /days off/);
});

test('energy cap drops in your late 50s and 60s', () => {
  const s = fresh(); assert.equal(E.maxEnergy(s), 10);
  s.born = s.day - 60 * 28; assert.equal(E.maxEnergy(s), 9);
  s.born = s.day - 64 * 28; assert.equal(E.maxEnergy(s), 8);
});

test('no new music for weeks makes fame fade and the band grumble', () => {
  let s = fresh(); s.fame = 500; s.band.push(E.makeRecruit(s, 'Drums', 0)); s.lastSongDay = s.day - 50; s.lastAlbumDay = s.day - 100;
  const log = []; E.freshnessWeekly(s, log);
  assert.ok(s.fame < 500); assert.match(log.join(' '), /new music/); assert.ok(s.band[0].mood < 7);
  let t = fresh(); t.fame = 500; t.lastSongDay = t.day; t.lastAlbumDay = t.day; E.freshnessWeekly(t, []); assert.equal(t.fame, 500);
});

test('bad reviews anger the band, great ones please them', () => {
  let s = fresh(); s.band.push(E.makeRecruit(s, 'Drums', 0)); s.band[0].mood = 7;
  s.lastShow = { day: s.day, venue: 'X', city: 'New Orleans', crowd: 5, cap: 40, score10: 2, best: 'Q1', good: [], bad: [] };
  s.hunger = 10; s = act(s, 'sleep'); assert.ok(s.band[0].mood < 7);
});

test('the band retires after 40 years or at 65; then up to 4 legend shows a year', () => {
  let s = fresh(); s.born = s.day - 64 * 28 - 27; s.fame = 2000;
  s = sleepN(s, 28);
  assert.equal(s.retired, true);
  assert.match(E.doAction(s, 'gig', 'nola-0').log.join(' '), /legend/i);
  assert.match(E.doAction(s, 'work').log.join(' '), /retired/i);
  for (let i = 0; i < 4; i++) { s.slot = 2; s.energy = 10; const r = E.doAction(s, 'legendShow'); assert.ok(r.result && r.result.crowd > 8000); s = r.state; s = sleepN(s, 1); }
  s.slot = 2; s.energy = 10; assert.match(E.doAction(s, 'legendShow').log.join(' '), /all 4/);
  s = sleepN(s, 28); s.slot = 2; s.energy = 10; assert.ok(E.doAction(s, 'legendShow').result);
});

test('40 years ends a career even if you started young', () => {
  let s = fresh(); s.born = s.day - 18 * 28; s.day = 40 * 28; s = sleepN(s, 1);
  assert.equal(s.retired, true);
});

test('new bands break into the charts each year', () => {
  let s = fresh(); const names = new Set(s.rivals.map(r => r.name)); E.newYear(s, []);
  assert.ok(s.rivals.some(r => !names.has(r.name)));
});

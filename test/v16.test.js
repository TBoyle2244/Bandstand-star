const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const fresh = (seed = 42) => { const g = E.newGame('T', 'Guitar', 'Rock', seed); g.eventsOn = false; g.sickOn = false; g.money = 100000;
  g.songs = [1, 2, 3].map(i => ({ id: 'q' + i, title: 'Q' + i, quality: 3, player: 5, band: 5 })); return g; };
const act = (s, id, arg) => E.doAction(s, id, arg).state;
const member = (s, over = {}) => { const m = E.makeRecruit(s, 'Drums', 0, 'Rock'); Object.assign(m, { gear: 2, cohesion: 5, mood: 7 }, over); m.stats.technique = 6; s.band.push(m); return m; };
const gigScore = s => { s.slot = 2; s.rngState = 77; return E.doAction(s, 'gig', 'nola-0').result.score; };

test('recruits have a specialty genre, gear score and cohesion', () => {
  const s = fresh();
  for (const r of s.pool) {
    assert.ok(['Rock', 'Punk', 'Metal', 'Blues', 'Funk'].includes(r.genre));
    assert.ok(r.gear >= 1 && r.gear <= 5); assert.ok(r.cohesion >= 3 && r.cohesion <= 4);
  }
  const big = E.makeRecruit(s, 'Bass', 1200); assert.ok(big.gear >= 5 - 1);
});

test('a member in their specialty genre plays better than a misfit', () => {
  const a = fresh(); member(a, { genre: 'Rock' });
  const b = fresh(); member(b, { genre: 'Funk' });
  assert.ok(gigScore(a) > gigScore(b));
});

test('higher member cohesion and better member gear make better shows', () => {
  const a = fresh(); member(a, { cohesion: 9 }); const b = fresh(); member(b, { cohesion: 1 });
  assert.ok(gigScore(a) > gigScore(b));
  const c = fresh(); member(c, { gear: 5 }); const d = fresh(); member(d, { gear: 1 });
  assert.ok(gigScore(c) > gigScore(d));
});

test('rehearsing and gigging build cohesion, faster for specialists', () => {
  let s = fresh(); member(s, { genre: 'Rock', cohesion: 4 }); member(s, { genre: 'Funk', cohesion: 4 });
  s = act(s, 'rehearse', 'q1');
  assert.equal(s.band[0].cohesion, 4.3); assert.equal(s.band[1].cohesion, 4.2);
  s.slot = 2; s = act(s, 'gig', 'nola-0'); assert.ok(s.band[0].cohesion > 4.3);
});

test('buying a member better gear costs the next tier price and cheers them up', () => {
  let s = fresh(); const m = member(s, { gear: 1, mood: 5 });
  s = act(s, 'memberGear', m.id);
  assert.equal(s.band[0].gear, 2); assert.equal(s.money, 100000 - 500); assert.equal(s.band[0].mood, 6);
  s.band[0].gear = 5; assert.match(E.doAction(s, 'memberGear', m.id).log.join(' '), /top-shelf/);
});

test('reviews call out misfit members and shaky players by name', () => {
  let s = fresh(); member(s, { genre: 'Funk', name: 'Gus' }); s.band[0].stats.technique = 1;
  s.slot = 2; s = act(s, 'gig', 'nola-0');
  assert.match(s.lastPerf.bad.join(' '), /Gus/);
});

test('old saves give members gear, cohesion and the band genre', () => {
  const s = fresh(); member(s); for (const k of ['genre', 'gear', 'cohesion']) delete s.band[0][k];
  const l = E.loadGame(JSON.stringify(s)); assert.equal(l.band[0].genre, 'Rock'); assert.equal(l.band[0].gear, 1); assert.equal(l.band[0].cohesion, 4);
});

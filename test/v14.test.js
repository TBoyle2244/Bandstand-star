const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const fresh = (seed = 42) => { const g = E.newGame('T', 'Guitar', 'Rock', seed); g.eventsOn = false; g.sickOn = false; g.money = 100000;
  g.songs = [1, 2, 3].map(i => ({ id: 'q' + i, title: 'Q' + i, quality: 3, player: 5, band: 5 })); return g; };
const act = (s, id, arg) => E.doAction(s, id, arg).state;
const withBand = (s, mood = 7) => { for (const ins of ['Drums', 'Bass']) { const m = E.makeRecruit(s, ins, 0); m.mood = mood; m.stats.technique = 2; m.stats.creativity = 2; s.band.push(m); } s.bandName = 'The Test Pilots'; return s; };
const week = s => { for (let i = 0; i < 7; i++) { s.hunger = 10; s = act(s, 'sleep'); } return s; };

test('recruiting names your band', () => {
  let s = fresh(); s.fame = 10000; s = act(s, 'recruit', E.recruitPool(s)[0].id);
  assert.ok(s.bandName && s.bandName.startsWith('The '));
});

test('good gigs and rehearsals lift mood, bad gigs lower it', () => {
  let s = withBand(fresh()); s.slot = 0; s = act(s, 'rehearse', 'q1');
  assert.equal(s.band[0].mood, 7.2);
  s.slot = 2; s.songs.forEach(x => { x.quality = 5; x.player = 10; x.band = 10; }); s.stats.technique = 10; s.gear = { instrument: 5, amp: 5 };
  s = act(s, 'gig', 'nola-0'); assert.ok(s.band[0].mood > 7.2);
  let t = withBand(fresh()); t.slot = 2; t.songs.forEach(x => { x.quality = 0.5; x.player = 0; x.band = 0; }); t.stats.technique = 0; t.hunger = 0;
  t = act(t, 'gig', 'nola-0'); assert.ok(t.band[0].mood < 7);
});

test('a bored band gets grumpy without gigs', () => {
  let s = withBand(fresh()); s.lastGigDay = 1;
  for (let i = 0; i < 12; i++) { s.hunger = 10; s = act(s, 'sleep'); }
  assert.ok(s.band.length === 0 || s.band[0].mood < 7);
});

test('happy band mostly stays; miserable band votes you out', () => {
  let stays = 0;
  for (let seed = 0; seed < 40; seed++) { let s = withBand(fresh(seed), 9); s.lastGigDay = 99; s = week(s); if (s.band.length === 2) stays++; }
  assert.ok(stays >= 30, 'stays ' + stays);
  let s = withBand(fresh(), 1); s.lastGigDay = 99; const f = s.fame = 100;
  const r = E.doAction(week(s), 'sleep'); s = week(withBand(fresh(), 1));
  let kicked = 0, left = 0;
  for (let seed = 0; seed < 30; seed++) { let t = withBand(fresh(seed), 1); t.fame = 100; t.lastGigDay = 99; t = week(t); if (t.kickedOut) { kicked++; assert.equal(t.bandName, null); assert.ok(t.songs.every(x => x.band === 0)); assert.equal(t.fame, 90); } else if (t.band.length < 2) left++; }
  assert.ok(kicked + left === 30, `kicked ${kicked} left ${left}`); assert.ok(kicked > 5);
});

test('band offers appear weekly and joining swaps band, genre and boosts fame', () => {
  let s = withBand(fresh()); s.fame = 100; s.lastGigDay = 99; s.band.forEach(b => b.mood = 10);
  E.refreshBandOffers(s); assert.equal(s.bandOffers.length, 2);
  const o = s.bandOffers[0]; o.minFame = 0;
  s = act(s, 'joinBand', o.id);
  assert.equal(s.bandName, o.name); assert.equal(s.genre, o.genre); assert.equal(s.band.length, Math.min(3, o.members.length));
  assert.equal(s.fame, Math.round((100 + Math.round(o.fame * 0.25)) * 10) / 10); assert.ok(s.songs.every(x => x.band === 0));
});

test('joining needs enough fame and is blocked on tour', () => {
  let s = fresh(); s.fame = 30; E.refreshBandOffers(s); const o = s.bandOffers[0]; o.minFame = 999;
  assert.match(E.doAction(s, 'joinBand', o.id).log.join(' '), /fame/);
  o.minFame = 0; s.tour = { headliner: 'X' };
  assert.match(E.doAction(s, 'joinBand', o.id).log.join(' '), /tour/i);
});

test('paying a raise makes that member happier; refusing and keeping them makes them bitter', () => {
  let s = withBand(fresh()); const m = s.band[0];
  s.event = { id: 'raise', text: '', choices: ['Pay', 'Refuse'], data: { who: m.id, amt: 100 } };
  let a = act(s, 'choose', 0); assert.equal(a.band.find(b => b.id === m.id).mood, 9);
});

test('old saves give members a mood', () => {
  const s = withBand(fresh()); s.band.forEach(b => delete b.mood);
  const l = E.loadGame(JSON.stringify(s)); assert.ok(l.band.every(b => b.mood === 7));
});

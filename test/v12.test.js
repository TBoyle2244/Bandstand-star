const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const fresh = (seed = 42) => { const g = E.newGame('T', 'Guitar', 'Rock', seed); g.eventsOn = false; return g; };
const act = (s, id, arg) => E.doAction(s, id, arg).state;
const song = s => { s.songs.push({ id: 'q', title: 'Q', quality: 3, player: 2, band: 0 }); return s; };

test('practice raises technique with diminishing returns and smooths songs', () => {
  let s = song(fresh()); s.stats.technique = 2;
  s = act(s, 'practice'); const g1 = s.stats.technique - 2;
  assert.ok(g1 >= 0.35); assert.equal(s.songs[0].player, 2.2);
  let t = fresh(); t.stats.technique = 9; t = act(t, 'practice');
  assert.ok(t.stats.technique - 9 < g1);
});

test('skills rust after 3 idle days, not before', () => {
  let s = fresh(); s.stats.technique = 5;
  for (let i = 0; i < 3; i++) { s.hunger = 10; s = act(s, 'sleep'); }
  assert.equal(s.stats.technique, 5);
  s.hunger = 10; s = act(s, 'sleep');
  assert.equal(s.stats.technique, 4.9);
  s = act(s, 'practice'); const t = s.stats.technique; s.hunger = 10; s = act(s, 'sleep');
  assert.equal(s.stats.technique, t);
});

test('seeing a show fires you up for a better next gig, then it is used up', () => {
  const run = withShow => {
    let s = song(fresh(9)); s.slot = 2; s.money = 1000;
    if (withShow) { s = act(s, 'show'); assert.equal(s.buff.name, 'Fired up'); s = act(s, 'sleep'); s.hunger = 10; s.slot = 2; }
    else { s = act(s, 'sleep'); s.hunger = 10; s.slot = 2; }
    s.rngState = 123; const r = E.doAction(s, 'gig', 'nola-0');
    if (withShow) assert.equal(r.state.buff, null);
    return r.result.score;
  };
  assert.ok(run(true) > run(false));
});

test('fired up wears off after two days', () => {
  let s = fresh(); s.slot = 2; s = act(s, 'show');
  for (let i = 0; i < 3; i++) { s.hunger = 10; s = act(s, 'sleep'); }
  assert.equal(s.buff, null);
});

test('listening to records: inspiration, uses a slot, no energy', () => {
  let s = fresh(); const i0 = s.stats.inspiration;
  s = act(s, 'listen');
  assert.equal(s.stats.inspiration, Math.round((i0 + 0.5) * 10) / 10); assert.equal(s.slot, 1); assert.equal(s.energy, 10);
  assert.equal(s.buff.name, 'In the groove');
});

test('one hungry night warns, two makes you sick and costs a day', () => {
  let s = fresh(); s.hunger = 1;
  let r = E.doAction(s, 'sleep'); s = r.state;
  assert.equal(s.day, 2); assert.match(r.log.join(' '), /hungry/i); assert.equal(s.hungryNights, 1);
  s.hunger = 1; r = E.doAction(s, 'sleep'); s = r.state;
  assert.equal(s.day, 4); assert.match(r.log.join(' '), /sick/i);
  assert.equal(s.energy, 6); assert.equal(s.hunger, 3); assert.equal(s.hungryNights, 0); assert.equal(s.sickDays, 1);
});

test('eating breaks the hungry streak', () => {
  let s = fresh(); s.hunger = 1; s = act(s, 'sleep');
  s = act(s, 'buy', 'groceries'); s = act(s, 'sleep');
  assert.equal(s.hungryNights, 0); assert.equal(s.day, 3);
});

test('rent still charged when sickness skips the rent day', () => {
  let s = fresh(); s.money = 1000; s.sickOn = true;
  for (let i = 0; i < 5; i++) { s.hunger = 10; s = act(s, 'sleep'); } // day 6
  s.hunger = 1; s = act(s, 'sleep'); s.hunger = 1; s = act(s, 'sleep'); // day 7, then sick -> day 9
  assert.equal(s.day, 9); assert.equal(s.money, 700);
});

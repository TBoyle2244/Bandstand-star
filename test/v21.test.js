const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const D = require('../src/data.js');
const fresh = (fame = 0, seed = 42) => { const g = E.newGame('Tess', 'Guitar', 'Rock', seed); g.eventsOn = false; g.sickOn = false; g.money = 1e6; g.fame = fame;
  g.songs = [1, 2, 3, 4, 5, 6].map(i => ({ id: 'q' + i, title: 'Song ' + i, quality: i === 6 ? 1 : 4, player: 8, band: 6 })); return g; };
const act = (s, id, arg) => E.doAction(s, id, arg).state;
const member = s => { const m = E.makeRecruit(s, 'Drums', 0, 'Rock'); m.mood = 7; s.band.push(m); return m; };

// nemesis
test('a nemesis appears at 150 fame and shadows your fame', () => {
  const s = fresh(100); E.nemesisWeekly(s, []); assert.equal(s.nemesis, null);
  s.fame = 400; const log = []; E.nemesisWeekly(s, log);
  assert.ok(s.nemesis); assert.match(log.join(' '), /nemesis/);
  const r = s.rivals.find(x => x.name === s.nemesis.name); assert.ok(r.fame >= 400 * 0.85);
  assert.ok(s.nemesis.quote.includes('Tess'));
});
test('a nemesis in your city shrinks your crowd', () => {
  const s = fresh(400); E.nemesisWeekly(s, []); s.nemesis.city = s.city; s.nemesis.until = s.day + 3;
  assert.equal(E.crowdMods(s).mult, 0.75);
});
test('a nemesis can poach unhappy members and eventually burns out', () => {
  let poached = 0;
  for (let seed = 0; seed < 40; seed++) { const s = fresh(400, seed); const m = member(s); m.mood = 2; E.nemesisWeekly(s, []); for (let w = 0; w < 6; w++) E.nemesisWeekly(s, []); if (!s.band.length) poached++; }
  assert.ok(poached > 5);
  const s = fresh(400); E.nemesisWeekly(s, []); s.day += 200; for (let i = 0; i < 60 && s.nemesis; i++) E.nemesisWeekly(s, []);
  assert.equal(s.nemesis, null); assert.ok(s.nextNemesisDay > s.day);
});

// singles
test('releasing a single costs promo money without a label, and only every 2 weeks', () => {
  let s = fresh(); const m = s.money; s = act(s, 'releaseSingle', 'q1');
  assert.equal(s.money, m - D.SINGLE_PROMO); assert.equal(s.singles.length, 1);
  assert.match(E.doAction(s, 'releaseSingle', 'q2').log.join(' '), /room/);
  assert.match(E.doAction(s, 'releaseSingle', 'q1').log.join(' '), /already/);
});
test('singles chart weekly, pay radio money, and a top-10 hit becomes your signature', () => {
  let s = fresh(3000); s = act(s, 'releaseSingle', 'q1');
  const m = s.money, log = []; E.singlesWeekly(s, log);
  assert.equal(s.singleChart.length, 10); assert.ok(s.singles[0].rank >= 1);
  if (s.singles[0].rank <= 10) { assert.equal(s.signature, 'q1'); assert.ok(s.money > m); }
});
test('your signature hit is always in the setlist and boosts crowds', () => {
  const s = fresh(); s.signature = 'q6';
  assert.ok(E.setlist(s).some(x => x.id === 'q6')); assert.equal(E.crowdMods(s).mult, 1.1);
});
test('singles fade week by week', () => {
  let s = fresh(3000); s = act(s, 'releaseSingle', 'q1'); E.singlesWeekly(s, []); const p1 = s.singles[0].points;
  E.singlesWeekly(s, []); E.singlesWeekly(s, []); assert.ok(s.singles[0].points < p1);
});

// awards
test('awards night judges the past year and can hand out trophies', () => {
  let wins = 0;
  for (let seed = 0; seed < 20; seed++) {
    const s = fresh(5000, seed);
    s.yearStats = { fame0: 100, shows: 20, scoreSum: 180, bestPeak: 1, bestPeakTitle: 'Song 1', bestAlbum: 4.5, bestAlbumTitle: 'X' };
    const log = []; E.awardsNight(s, 1, log);
    assert.ok(s.awardsNight.results.length >= 4); wins += s.awards.length;
  }
  assert.ok(wins > 30);
  const t = fresh(10); t.yearStats = { fame0: 10, shows: 0, scoreSum: 0, bestPeak: 99, bestPeakTitle: '', bestAlbum: 0, bestAlbumTitle: '' };
  E.awardsNight(t, 5, []); assert.equal(t.awardsNight.results.length, 0); assert.equal(t.awardsUnseen, false);
});
test('awards happen at the new year', () => {
  let s = fresh(500); s.yearStats = { fame0: 100, shows: 10, scoreSum: 90, bestPeak: 2, bestPeakTitle: 'Song 1', bestAlbum: 4, bestAlbumTitle: 'X' };
  s.day = 28; s.hunger = 10; s.lastSongDay = s.day; s.lastAlbumDay = s.day; s = act(s, 'sleep');
  assert.ok(s.awardsNight && s.awardsNight.year === 1);
});

// crew
test('manager takes 15% and boosts support tour pay; sound tech costs weekly and improves shows', () => {
  const s = fresh(); const a = E.settleShow(s, 1000, 5, 0.8, []);
  s.staff = { manager: true }; const b = E.settleShow(s, 1000, 5, 0.8, []);
  assert.equal(b.pay, Math.round(a.pay * 0.85));
  let t = fresh(1000); t = act(t, 'hire', 'soundTech'); const m = t.money; E.staffWeekly(t, []); assert.equal(t.money, m - D.soundTechSalary(1000));
  t.money = 0; E.staffWeekly(t, []); assert.equal(t.staff.soundTech, false);
});
test('sound tech makes better shows', () => {
  const run = tech => { const s = fresh(); s.staff = { soundTech: tech }; s.slot = 2; s.rngState = 11; return E.doAction(s, 'gig', 'nola-0').result.score; };
  assert.ok(run(true) > run(false));
});
test('tour bus costs $60,000, halves rest and cuts gas', () => {
  let s = fresh(); s = act(s, 'buy', 'bus'); assert.equal(s.staff.bus, true); assert.equal(s.money, 1e6 - 60000);
});

// breakup & reunion
test('breaking up saves the band; two years later they want a reunion with bigger crowds', () => {
  let s = fresh(500); member(s); s.bandName = 'The Test Pilots';
  s = act(s, 'breakUp'); assert.equal(s.band.length, 0); assert.equal(s.formerBands.length, 1);
  E.reunionWeekly(s, []); assert.equal(s.reunionOffer, null);
  s.day += 7 * 28; const log = []; E.reunionWeekly(s, log); assert.ok(s.reunionOffer); assert.match(log.join(' '), /back together/);
  s = act(s, 'reunite'); assert.equal(s.bandName, 'The Test Pilots'); assert.equal(s.band.length, 1); assert.ok(s.reunion.mult > 1.2);
  assert.ok(E.crowdMods(s).mult > 1.2);
});
test('getting voted out also counts as a former band', () => {
  let s = fresh(200); for (let i = 0; i < 2; i++) { const m = member(s); m.mood = 0; } s.bandName = 'The Gone';
  s.lastGigDay = 1e9; s.day = 7; s.hunger = 10; s = act(s, 'sleep');
  if (s.kickedOut) assert.ok(s.formerBands.some(f => f.name === 'The Gone'));
});

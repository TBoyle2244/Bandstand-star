const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const fresh = (seed = 42) => { const g = E.newGame('Tess', 'Guitar', 'Rock', seed); g.eventsOn = false; g.sickOn = false;
  g.songs = [1, 2, 3].map(i => ({ id: 'q' + i, title: 'Song ' + i, quality: 3, player: 5, band: 0 })); return g; };
const act = (s, id, arg) => E.doAction(s, id, arg).state;

test('new games have US and New Orleans rival bands', () => {
  const s = fresh();
  assert.equal(s.rivals.filter(r => r.region !== 'eu').length, 27); assert.equal(s.rivals.filter(r => r.region === 'eu').length, 12);
  assert.ok(s.rivals.filter(r => r.home === 'nola').length >= 7);
  assert.ok(Math.max(...s.rivals.map(r => r.fame)) > 1500);
});

test('no paper on a day after no show; paper after a show night', () => {
  let s = fresh(); s = act(s, 'sleep'); assert.equal(s.paper, null);
  s.slot = 2; s = act(s, 'gig', 'nola-0'); s.hunger = 10; s = act(s, 'sleep');
  const P = s.paper;
  assert.ok(P && P.day === s.day && s.paperUnread);
  assert.ok(P.score10 >= 1 && P.score10 <= 10 && P.score10 * 2 === Math.round(P.score10 * 2));
  assert.equal(P.us.length, 10); assert.equal(P.nola.length, 5);
  assert.ok(P.usRank >= 1 && P.nolaRank >= 1);
  assert.match(P.headline, /TESS/);
  s = act(s, 'readPaper'); assert.equal(s.paperUnread, false);
  s.hunger = 10; s = act(s, 'sleep'); assert.equal(s.paper.day, s.day - 1); // stays yesterday's, no new paper
});

test('better shows score higher', () => {
  assert.ok(E.showScore10(1.2, 1) > E.showScore10(0.7, 0.5));
  assert.equal(E.showScore10(0.1, 0), 1); assert.equal(E.showScore10(5, 1), 10);
});

test('ranks reflect your fame and movement is tracked', () => {
  let s = fresh(); s.fame = 0;
  s.slot = 2; s = act(s, 'gig', 'nola-0'); s.hunger = 10; s = act(s, 'sleep');
  const r1 = s.paper.usRank;
  s.fame = 100000; s.slot = 2; s = act(s, "gig", "nola-0"); s.hunger = 10; s = act(s, "sleep");
  assert.equal(s.paper.usRank, 1); assert.ok(s.paper.usMove > 0); assert.ok(r1 > 1);
  assert.ok(s.paper.us[0].you);
});

test('rivals rise and fall over time', () => {
  let s = fresh(); const before = s.rivals.map(r => r.fame);
  for (let i = 0; i < 20; i++) { s.hunger = 10; s = act(s, 'sleep'); }
  const diff = s.rivals.filter((r, i) => r.fame !== before[i]).length;
  assert.equal(diff, s.rivals.length);
});

test('tour review mentions the headliner', () => {
  let s = fresh(); s.fame = 60; s.van = true; s.money = 5000; E.refreshTours(s);
  const o = s.tourOffers[0]; s = act(s, 'tourAccept', o.id); s.slot = 2; s = act(s, 'tourShow'); s.hunger = 10; s = act(s, 'sleep');
  assert.match(s.paper.review, new RegExp(o.headliner));
});

test('old saves without rivals get them on the next morning', () => {
  let s = fresh(); s.rivals = []; const l = E.loadGame(JSON.stringify(s)); l.hunger = 10;
  const t = act(l, 'sleep'); assert.equal(t.rivals.length, 39);
});

test('review lists specific strengths and weaknesses', () => {
  let s = fresh(); s.slot = 2; s.stats.technique = 2; s.songs[0].quality = 1; s.songs[1].quality = 4.5; s.songs.forEach(x => x.player = 1);
  s = act(s, 'gig', 'nola-0'); s.hunger = 10; s = act(s, 'sleep');
  const P = s.paper, txt = P.bad.join(' ') + P.good.join(' ');
  assert.ok(P.bad.length >= 1 && P.bad.length <= 2); assert.ok(P.good.length <= 2);
  assert.match(txt, /technique|rehearsal|solo|weak/i);
  let t = fresh(); t.slot = 2; t.stats.technique = 9;
  t.band.push(E.makeRecruit(t, 'Drums', 0)); t.songs.forEach(x => { x.quality = 4.5; x.player = 9; x.band = 9; });
  t = act(t, 'gig', 'nola-0'); t.hunger = 10; t = act(t, 'sleep');
  assert.match(t.paper.good.join(' '), /cohesion|technique|cold|song of the night/i);
});

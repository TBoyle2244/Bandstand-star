const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const D = require('../src/data.js');
const fresh = (seed = 42) => { const g = E.newGame('T', 'Guitar', 'Rock', seed); g.eventsOn = false; g.sickOn = false; g.money = 10000;
  g.songs = [1, 2, 3, 4, 5].map(i => ({ id: 'q' + i, title: 'Q' + i, quality: 3, player: 5, band: 5 })); return g; };
const act = (s, id, arg) => E.doAction(s, id, arg).state;

test('sound engineer gets 10% of the fee, capped at $250, before the split', () => {
  const s = fresh(); s.band.push(E.makeRecruit(s, 'Drums', 0));
  const a = E.settleShow(s, 1000, 10, 0.8, []); assert.equal(a.tip, 100); assert.equal(a.pay, 450);
  const b = E.settleShow(s, 9000, 10, 0.8, []); assert.equal(b.tip, 250); assert.equal(b.pay, 4375);
});

test('gig log shows the fee, the tip and your cut', () => {
  let s = fresh(); s.slot = 2; const r = E.doAction(s, 'gig', 'nola-0');
  assert.match(r.log.join(' '), /sound engineer/); assert.ok(r.result.tip >= 0 && r.result.fee >= r.result.tip);
});

test('T-shirts unlock at 25 people; buying costs $5 each', () => {
  let s = fresh();
  assert.match(E.doAction(s, 'buyShirts', 25).log.join(' '), /25 people/);
  E.settleShow(s, 100, 30, 0.8, []); assert.equal(s.merchUnlocked, true);
  s = act(s, 'buyShirts', 50); assert.equal(s.shirts, 50); assert.equal(s.money, 10000 + 90 - 250);
});

test('shirts sell at shows, limited by stock, and the price rises with fame', () => {
  const s = fresh(); s.merchUnlocked = true; s.shirts = 3;
  const r = E.settleShow(s, 0, 200, 1, []); assert.equal(s.shirts, 0); assert.equal(r.merch, 60);
  assert.deepEqual([0, 200, 600, 1000].map(D.shirtPrice), [20, 25, 30, 35]);
});

test('label offers come after a big enough crowd; signing pays an advance', () => {
  let s = fresh(); s.bestCrowd = 100; E.refreshLabelOffers(s); assert.equal(s.labelOffers.length, 0);
  s.bestCrowd = 300; E.refreshLabelOffers(s); assert.equal(s.labelOffers.length, 1);
  s.bestCrowd = 2000; E.refreshLabelOffers(s); assert.equal(s.labelOffers.length, 2);
  const o = s.labelOffers[0]; const m = s.money; s = act(s, 'signLabel', o.id);
  assert.equal(s.label.name, o.name); assert.equal(s.money, m + o.advance); assert.equal(s.labelOffers.length, 0);
});

test('label albums are free to record, pay weekly, and sell at shows', () => {
  let s = fresh(); s.bestCrowd = 300; E.refreshLabelOffers(s); s = act(s, 'signLabel', s.labelOffers[0].id);
  const m = s.money; s = act(s, 'record');
  assert.equal(s.money, m); assert.ok(s.albums[0].label); assert.equal(s.albums[0].royalty, 0);
  const m2 = s.money; const log = []; E.labelWeekly(s, log); assert.ok(s.money > m2); assert.match(log.join(' '), /records sold/);
  const r = E.settleShow(s, 0, 500, 1, []); assert.ok(r.recs > 0);
});

test('weekly label sales fade over time', () => {
  let s = fresh(); s.bestCrowd = 300; E.refreshLabelOffers(s); s = act(s, 'signLabel', s.labelOffers[0].id); s = act(s, 'record');
  const m0 = s.money; E.labelWeekly(s, []); const w1 = s.money - m0;
  s.day += 28; const m1 = s.money; E.labelWeekly(s, []); const w5 = s.money - m1;
  assert.ok(w5 < w1);
});

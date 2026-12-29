// Guards that the in-game guide covers every feature. When you add a feature, add its key words here AND to src/help.js.
const test = require('node:test');
const assert = require('node:assert');
const H = require('../src/help.js');
const text = (H.WHATS_NEW.join(' ') + ' ' + H.SECTIONS.map(s => s.title + ' ' + s.body.join(' ')).join(' ')).toLowerCase();
const FEATURES = ['rent', 'eviction', 'energy', 'hunger', 'hygiene', 'shower', 'sick', 'creativity', 'inspiration', 'technique', 'rusty', 'luck',
  'bar rush', 'record store sort', 'barista', 'one shift a day', 'write a song', 'rehears', 'setlist', 'album', 'royalt', 'dive bar', 'stadium',
  'genre', 'storm', 'festival', 'daily riff', 'out of 10', 'what worked', 'charts', 'recruit', 'mood', 'voted out', 'joining', 'tour', 'gas',
  'headliner', 'van', 'billboard', 'scratch-off', 'garden district', 'marigny', 'travel', 'baton rouge', 'new york', 'open mic', 'bonus',
  'listen to records', 'upkeep', 'breakout band', 'repeat winners', 'nemesis', 'feud watch', 'poach', 'singles chart', 'signature hit', 'golden riffs', 'song of the year', 'manager', 'sound tech', 'tour bus', 'break up the band', 'reunite', 'fast-forward', 'run my week', 'play out the tour', 'take time off', 'full-time musician', 'one game year', 'retire', 'legend shows', 'days off the road', 'new album', 'revolt', 'outdoor amphitheaters', 'touring festival', 'opening band', 'europe', 'london', '#1 in the world', 'career summary', 'sound engineer', 't-shirts', 'merch table', 'record labels', 'advance', 'crescent moon records', 'specialty genre', 'cohesion (0–10)', 'gear (1–5)', 'shaky', 'see a show', 'fired up', 'practice', 'music', 'boos a bad one', 'skip', 'play the show', 'quick show', 'song order', 'encore', 'timing', 'closer', 'three lanes', 'hall of fame'];
test('help guide mentions every feature', () => {
  const missing = FEATURES.filter(f => !text.includes(f));
  assert.deepEqual(missing, []);
});
test('help guide has a date and a what\'s-new list', () => {
  assert.ok(H.UPDATED.length > 5); assert.ok(H.WHATS_NEW.length >= 1);
});

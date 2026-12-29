// Bandstand Star — playable shows: note charts, timing and scoring. Pure logic, no DOM.
(function (root) {
  const LANES = 3;
  const BPM = { Rock: 124, Punk: 172, Metal: 140, Blues: 92, Funk: 104 };
  const SKIP_GROOVE = 0.5; // what a skipped note is worth: an average night
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const bpmFor = genre => BPM[genre] || 120;

  // One song: a bar of lead-in, then about 5.5 seconds of notes on the beat. Times are seconds from the song's first beat.
  function makeChart(genre, seed, encore) {
    const bpm = bpmFor(genre), beat = 60 / bpm, bars = Math.max(2, Math.round(5.6 / (beat * 4)));
    let h = (seed >>> 0) || 1;
    const rnd = () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; };
    const extra = (bpm >= 140 ? 0.12 : bpm < 100 ? 0.6 : 0.35) + (encore ? 0.2 : 0); // chance of a note between beats
    const notes = []; let lane = 1;
    for (let i = 0; i < bars * 8; i++) {
      if (i % 2 ? rnd() >= extra : i % 8 !== 0 && rnd() < (bpm >= 140 ? 0.12 : 0.04)) continue;
      if (rnd() < 0.7) lane = (lane + 1 + Math.floor(rnd() * (LANES - 1))) % LANES;
      notes.push({ t: beat * (4 + i / 2), lane });
    }
    return { bpm, notes, length: beat * (4 + bars * 4) };
  }

  // How far off a tap can be, in seconds. Songs you know well are more forgiving; encores are less.
  const windowFor = (player, encore) => (0.12 + 0.04 * clamp(player, 0, 10) / 10) * (encore ? 0.85 : 1);

  // Find the note a tap hits: the nearest unplayed one in that lane, inside the window. Marks and grades it.
  function tap(notes, lane, t, win) {
    let best = null;
    for (const n of notes) if (n.lane === lane && !n.hit && Math.abs(n.t - t) <= win && (!best || Math.abs(n.t - t) < Math.abs(best.t - t))) best = n;
    if (!best) return null;
    best.hit = Math.abs(best.t - t) <= win * 0.45 ? 'perfect' : 'good';
    return best;
  }

  // 0 to 1. Perfect = 1, good = 0.6, missed = 0. Tapping at nothing costs a little, so mashing doesn't pay.
  function groove(notes, strays, skipped) {
    if (!notes.length) return SKIP_GROOVE;
    const pts = notes.reduce((a, n) => a + (n.hit === 'perfect' ? 1 : n.hit === 'good' ? 0.6 : skipped && !n.missed ? SKIP_GROOVE : 0), 0);
    return clamp((pts - (strays || 0) * 0.3) / notes.length, 0, 1);
  }

  // Which songs you actually play along to: the opener, one from the middle, and the closer
  const playable = order => order.length <= 3 ? [...order] : [order[0], order[Math.floor(order.length / 2)], order[order.length - 1]];

  const API = { LANES, SKIP_GROOVE, bpmFor, makeChart, windowFor, tap, groove, playable };
  if (typeof module !== 'undefined') module.exports = API; else root.BS_SHOW = API;
})(typeof window !== 'undefined' ? window : globalThis);

// Bandstand Star — chiptune music and sound effects, made live with Web Audio (no files)
(function () {
  let ctx = null, master, musicBus, sfxBus, noiseBuf;
  let musicOn = true, sfxOn = true, genre = null, timer = null, step = 0, nextT = 0, shift = 0, loopBus = null, songT0 = null;
  try { musicOn = localStorage.getItem('bs-music') !== '0'; sfxOn = localStorage.getItem('bs-sfx') !== '0'; } catch (e) {}

  function init() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; } // iPhones say 'interrupted' after a call
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    // Let sound play even with the iPhone ring/silent switch set to silent (Safari 16.4+)
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 6; comp.connect(ctx.destination);
    master = ctx.createGain(); master.gain.value = 1.4; master.connect(comp);
    musicBus = ctx.createGain(); musicBus.gain.value = musicOn ? 0.6 : 0; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = sfxOn ? 1 : 0; sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (genre) startLoop();
  }
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);

  function tone(bus, t, note, dur, type = 'square', vol = 0.2, slide = 0) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(hz(note), t);
    if (slide) o.frequency.linearRampToValueAtTime(hz(note + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(bus, t, dur, vol = 0.2, freq = 6000, type = 'highpass') {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus); s.start(t); s.stop(t + dur + 0.02);
  }
  function kick(t, v = 0.5) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(g); g.connect(loopBus); o.start(t); o.stop(t + 0.2);
  }

  // ---- music: one loop per genre. Chords are root notes; melody is degrees of the scale.
  const SONGS = {
    Rock:  { bpm: 124, swing: 0, scale: [0, 3, 5, 7, 10], root: 45, chords: [0, 0, 8, 10, 5, 5, 8, 10], lead: 'square', bass: 'triangle', drums: 'rock' },
    Punk:  { bpm: 172, swing: 0, scale: [0, 2, 4, 7, 9], root: 47, chords: [0, 5, 7, 5, 0, 5, 7, 7], lead: 'square', bass: 'sawtooth', drums: 'punk' },
    Metal: { bpm: 140, swing: 0, scale: [0, 1, 3, 5, 7, 8], root: 40, chords: [0, 0, 1, 0, 0, 0, 3, 1], lead: 'sawtooth', bass: 'sawtooth', drums: 'metal' },
    Blues: { bpm: 92, swing: 0.33, scale: [0, 3, 5, 6, 7, 10], root: 45, chords: [0, 5, 0, 0, 5, 5, 0, 7], lead: 'triangle', bass: 'triangle', drums: 'shuffle' },
    Funk:  { bpm: 104, swing: 0.12, scale: [0, 3, 5, 7, 10], root: 43, chords: [0, 0, 5, 0, 0, 0, 5, 7], lead: 'square', bass: 'square', drums: 'funk' },
    Title: { bpm: 100, swing: 0.2, scale: [0, 2, 4, 7, 9], root: 48, chords: [0, 5, 9, 7, 0, 5, 7, 7], lead: 'triangle', bass: 'triangle', drums: 'soft' },
    Work:  { bpm: 132, swing: 0.25, scale: [0, 2, 4, 5, 7, 9], root: 48, chords: [0, 0, 5, 5, 7, 5, 0, 7], lead: 'triangle', bass: 'square', drums: 'shuffle' }, // day-job minigames
    Farewell: { bpm: 72, swing: 0, scale: [0, 2, 3, 5, 7, 8], root: 45, chords: [0, 8, 3, 10, 0, 8, 7, 0], lead: 'triangle', bass: 'triangle', drums: 'none' }, // the career is over
  };
  // The second half of each loop: the chords move, and the tune answers the first half
  const BRIDGE = { Rock: [5, 5, 0, 0, 8, 8, 10, 10], Punk: [9, 9, 5, 5, 7, 7, 0, 7], Metal: [5, 5, 3, 3, 1, 1, 0, 1], Blues: [5, 5, 0, 0, 7, 5, 0, 7], Funk: [5, 5, 3, 3, 5, 5, 7, 7],
    Title: [9, 9, 5, 5, 0, 0, 7, 7], Work: [5, 5, 0, 0, 7, 7, 0, 7], Farewell: [3, 3, 10, 10, 8, 8, 7, 7] };
  const DRUMS = { // 16 steps: k=kick s=snare h=hat
    rock: 'k.h.s.h.k.k.s.h.', punk: 'khskkhskkhskkhsk', metal: 'kkhskkhskkhskkhs', shuffle: 'k.hs.hk.hs.hk.hs',
    funk: 'k.hhs.hkh.khs.hh', soft: 'k...h...k...h...', none: '................',
  };
  // melody: per bar, 8 eighth-notes of scale degrees (null = rest); fixed per genre so it's recognizable
  function melody(name) {
    let h = 0; for (const c of name) h = (h * 33 + c.charCodeAt(0)) >>> 0;
    const r = () => ((h = (h * 1664525 + 1013904223) >>> 0) / 4294967296);
    const bars = []; let deg = 2;
    for (let b = 0; b < 4; b++) {
      const bar = [];
      for (let i = 0; i < 8; i++) { if (r() < 0.28) { bar.push(null); continue; } deg = Math.max(0, Math.min(7, deg + Math.floor(r() * 5) - 2)); bar.push(deg); }
      bars.push(bar);
    }
    return bars.concat(bars.map((bar, i) => i === 3 ? bar.map((d, j) => j > 4 ? 0 : d) : bar));
  }
  const MEL = {}, MEL2 = {}; for (const k in SONGS) { MEL[k] = melody(k); MEL2[k] = melody(k + ' bridge'); }

  function scheduleStep(t) {
    const S = SONGS[genre], sixteenth = 60 / S.bpm / 4;
    const bar = Math.floor(step / 16) % 8, s16 = step % 16, second = Math.floor(step / 128) % 2 === 1;
    const chord = (second ? BRIDGE[genre] : S.chords)[bar], mel = (second ? MEL2 : MEL)[genre];
    const root = S.root + chord + shift;
    const dt = DRUMS[S.drums][s16];
    if (dt === 'k') kick(t, S.drums === 'soft' ? 0.25 : 0.45);
    if (dt === 's') noise(loopBus, t, 0.12, 0.22, 1800, 'bandpass');
    if (dt === 'h' || S.drums === 'punk') noise(loopBus, t, 0.03, 0.06, 8000);
    if (s16 % (S.drums === 'funk' ? 3 : 4) === 0 || (S.drums === 'metal' && s16 % 2 === 0))
      tone(loopBus, t, root - 12 + (S.drums === 'funk' && s16 % 6 === 3 ? 12 : 0), sixteenth * (S.drums === 'metal' ? 1.6 : 3), S.bass, 0.22);
    if (s16 % 2 === 0) {
      const d = mel[bar][s16 / 2];
      if (d !== null && d !== undefined) {
        const sc = S.scale, n = S.root + shift + 12 + sc[d % sc.length] + 12 * Math.floor(d / sc.length);
        tone(loopBus, t, n, sixteenth * 1.8, S.lead, S.lead === 'sawtooth' ? 0.07 : 0.1);
      }
    }
  }
  // Each loop plays through its own gain, so notes it has already scheduled can be faded out with it
  function stopLoop() {
    clearInterval(timer); songT0 = null;
    const old = loopBus; loopBus = null; if (!old) return;
    old.gain.setValueAtTime(1, ctx.currentTime); old.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.03);
    setTimeout(() => old.disconnect(), 100);
  }
  function startLoop() {
    stopLoop(); if (!ctx || !genre) return;
    loopBus = ctx.createGain(); loopBus.connect(musicBus);
    step = 0; nextT = ctx.currentTime + 0.1;
    timer = setInterval(() => {
      if (!ctx) return; const S = SONGS[genre]; const six = 60 / S.bpm / 4;
      while (nextT < ctx.currentTime + 0.25) {
        const swing = step % 2 ? six * S.swing : 0;
        scheduleStep(nextT + swing); nextT += six; step++;
      }
    }, 60);
  }
  function music(g) { const k = SONGS[g] ? g : null; if (k === genre) return; genre = k; if (!k) stopLoop(); else startLoop(); }

  // Restart the loop for one song of a live show, in its own key. Returns the performance.now() time of its first beat.
  function startSong(g, key) {
    shift = key || 0; genre = SONGS[g] ? g : genre;
    startLoop();
    if (ctx) songT0 = nextT;
    if (!ctx || ctx.state !== 'running') return performance.now() + 100;
    return performance.now() + (nextT - ctx.currentTime + latency()) * 1000;
  }
  const latency = () => ctx.outputLatency || ctx.baseLatency || 0;
  // Seconds into the current show song by the audio clock, or null when there is no running audio to go by
  const songTime = () => ctx && ctx.state === 'running' && songT0 !== null ? ctx.currentTime - songT0 - latency() : null;
  function endSong() { shift = 0; }

  // ---- sound effects
  const FX = {
    tap: t => tone(sfxBus, t, 84, 0.04, 'square', 0.08),
    cash: t => { tone(sfxBus, t, 88, 0.07, 'square', 0.15); tone(sfxBus, t + 0.07, 95, 0.18, 'square', 0.15); },
    buy: t => { noise(sfxBus, t, 0.05, 0.15, 3000); tone(sfxBus, t + 0.04, 91, 0.06, 'triangle', 0.2); tone(sfxBus, t + 0.1, 100, 0.2, 'triangle', 0.2); },
    write: t => [72, 76, 79, 84].forEach((n, i) => tone(sfxBus, t + i * 0.07, n, 0.12, 'triangle', 0.18)),
    rehearse: t => [64, 67, 71].forEach((n, i) => tone(sfxBus, t + i * 0.06, n, 0.1, 'square', 0.1)),
    practice: t => [60, 62, 64, 65, 67].forEach((n, i) => tone(sfxBus, t + i * 0.05, n, 0.06, 'square', 0.08)),
    sleep: t => [79, 76, 72, 67].forEach((n, i) => tone(sfxBus, t + i * 0.16, n, 0.3, 'triangle', 0.14)),
    bad: t => { tone(sfxBus, t, 50, 0.25, 'sawtooth', 0.15, -4); },
    event: t => { tone(sfxBus, t, 81, 0.1, 'square', 0.12); tone(sfxBus, t + 0.12, 86, 0.25, 'square', 0.12); },
    ding: t => tone(sfxBus, t, 96, 0.09, 'triangle', 0.25),
    miss: t => noise(sfxBus, t, 0.06, 0.12, 500, 'lowpass'),
    splash: t => noise(sfxBus, t, 0.2, 0.2, 900, 'lowpass'),
    pour: t => noise(sfxBus, t, 0.12, 0.12, 1500, 'bandpass'),
    travel: t => { tone(sfxBus, t, 55, 0.4, 'sawtooth', 0.08, 7); noise(sfxBus, t, 0.4, 0.05, 400, 'lowpass'); },
    fame: t => [72, 76, 79, 84, 88].forEach((n, i) => tone(sfxBus, t + i * 0.08, n, 0.2, 'square', 0.12)),
    gameover: t => [67, 63, 60, 55].forEach((n, i) => tone(sfxBus, t + i * 0.25, n, 0.4, 'triangle', 0.16)),
    boo: t => { // a flop: low grumbling and a few boos
      noise(sfxBus, t, 1.4, 0.12, 420, 'bandpass');
      for (let i = 0; i < 4; i++) tone(sfxBus, t + i * 0.13, 50 + i * 2, 0.9, 'sawtooth', 0.035, -4);
    },
    murmur: t => { noise(sfxBus, t, 2.2, 0.09, 600, 'bandpass'); noise(sfxBus, t + 0.4, 1.8, 0.05, 1300, 'bandpass'); }, // the room before the show
    crowd: (t, size = 0.5) => {
      const dur = 0.8 + size * 1.6;
      noise(sfxBus, t, dur, 0.05 + size * 0.2, 700 + size * 900, 'bandpass');
      noise(sfxBus, t + 0.1, dur * 0.8, 0.03 + size * 0.12, 2500, 'bandpass');
      if (size > 0.6) for (let i = 0; i < 6; i++) tone(sfxBus, t + 0.1 + i * 0.12, 88 + (i % 3) * 2, 0.08, 'square', 0.04);
    },
    applause: (t, level = 1) => { // a soft wash and scattered claps, a little different every time
      noise(sfxBus, t, 0.95, 0.07 * level, 1700 * vary(), 'bandpass');
      for (let i = 0; i < Math.round(14 * level); i++) noise(sfxBus, t + Math.random() * 0.9, 0.04, (0.05 + Math.random() * 0.03) * level, 2200 * vary(), 'bandpass');
    },
    grumble: t => { // a song that didn't land
      noise(sfxBus, t, 1, 0.08, 380 * vary(), 'bandpass');
      for (let i = 0; i < 2; i++) tone(sfxBus, t + i * 0.18, 48 + i * 2 + (vary() - 1) * 4, 0.8, 'sawtooth', 0.025, -3);
    },
    ovation: t => { FX.crowd(t, 1); FX.applause(t + 0.8, 0.8); }, // a nailed encore: the biggest cheer, then it keeps going
    groan: t => { // a blown encore: "awww"
      noise(sfxBus, t, 1, 0.09, 450 * vary(), 'bandpass');
      [57, 54, 52].forEach((n, i) => tone(sfxBus, t + i * 0.05, n, 0.95, 'sawtooth', 0.03, -5));
    },
  };
  const vary = () => 0.88 + Math.random() * 0.24;
  function sfx(name, arg) { if (!ctx || !sfxOn || !FX[name]) return; FX[name](ctx.currentTime + 0.01, arg); }

  function setMusic(on) { musicOn = on; try { localStorage.setItem('bs-music', on ? '1' : '0'); } catch (e) {} if (musicBus) musicBus.gain.value = on ? 0.6 : 0; }
  function setSfx(on) { sfxOn = on; try { localStorage.setItem('bs-sfx', on ? '1' : '0'); } catch (e) {} if (sfxBus) sfxBus.gain.value = on ? 1 : 0; }

  // Browsers only allow audio after a tap or key press
  const unlock = () => init();
  document.addEventListener('pointerdown', unlock, true);
  document.addEventListener('keydown', unlock, true);
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });

  window.BS_AUDIO = { sfx, music, startSong, songTime, endSong, setMusic, setSfx, get musicOn() { return musicOn; }, get sfxOn() { return sfxOn; } };
})();

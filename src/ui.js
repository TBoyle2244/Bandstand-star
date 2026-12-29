// Bandstand Star — phone UI
(function () {
  const D = window.BS_DATA, E = window.BS_ENGINE, A = window.BS_AUDIO, P = window.BS_SHOW;
  const KEY = 'bandstand-star-save-v1';
  let S = null, tab = 'day', pending = null, setup = { name: '', instrument: 'Guitar', genre: 'Rock' };
  const $ = id => document.getElementById(id);
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const stars = q => '★'.repeat(Math.floor(q)) + (q % 1 ? '½' : '') + '<span style="opacity:.25">' + '★'.repeat(5 - Math.ceil(q)) + '</span>';
  const city = () => D.CITIES.find(c => c.id === S.city);
  const money = n => '$' + Math.round(n).toLocaleString();

  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function load() { try { return E.loadGame(localStorage.getItem(KEY)); } catch (e) { return null; } }

  const SFX = { work: 'cash', write: 'write', rehearse: 'rehearse', practice: 'practice', listen: 'write', sleep: 'sleep', buy: 'buy', move: 'buy',
    billboard: 'fame', record: 'fame', releaseSingle: 'write', hire: 'buy', fireStaff: 'bad', breakUp: 'gameover', reunite: 'fame', declineReunion: 'tap', seenAwards: null, planTour: 'travel', legendShow: null, buyShirts: 'buy', signLabel: 'fame', memberGear: 'buy', readPaper: null, joinBand: 'fame', fire: 'bad', tourAccept: 'travel', tourQuit: 'bad', travel: 'travel', show: 'crowd', recruit: 'fame', shower: 'pour', choose: 'tap' };
  const strip = x => { const { log, ...rest } = x; return JSON.stringify(rest); };
  function act(id, arg, show) {
    const before = S;
    const r = E.doAction(S, id, arg, show);
    S = r.state; save();
    if (strip(before) === strip(S)) A.sfx('bad');
    else if (r.result) { /* gig sounds play at the end of the animation */ }
    else if (S.gameOver && !before.gameOver) A.sfx('gameover');
    else if (S.event && !before.event) A.sfx('event');
    else A.sfx(SFX[id] || 'tap', id === 'show' ? 0.4 : undefined);
    if ([50, 200, 600, D.FAME_HALL].some(t => before.fame < t && S.fame >= t)) fameT = setTimeout(() => A.sfx('fame'), 1200);
    if (r.result) showGig(r.result, arg, show);
    else if (r.log.length) toast(r.log.join(' '));
    render();
  }

  // The switches at the top right and the two on the Today tab always show the same thing
  function syncSnd() {
    [['sndMusic', 'tMusic', 'Music', A.musicOn], ['sndSfx', 'tSfx', 'Sound effects', A.sfxOn]].forEach(([id, today, label, on]) => {
      $(id).setAttribute('aria-pressed', on); $(id).querySelector('small').textContent = on ? 'ON' : 'OFF';
      if ($(today)) $(today).firstChild.textContent = `${label}: ${on ? 'On' : 'Off'}`;
    });
  }
  // They only change the volume. No render(), and no focus taken, so a show or minigame carries on untouched.
  [['sndMusic', () => A.setMusic(!A.musicOn)], ['sndSfx', () => A.setSfx(!A.sfxOn)]].forEach(([id, flip]) => {
    $(id).addEventListener('pointerdown', e => e.preventDefault());
    $(id).onclick = () => { flip(); syncSnd(); };
  });

  let toastT, fameT;
  function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 3200); }

  // ---------- animated gig ----------
  const VENUE_LOOK = {
    'Dive bar': { wall: '#2a1a14', floor: '#1a1410', stageH: 30, lights: ['#ffb648'], deco: 'brick' },
    'Club': { wall: '#1c1430', floor: '#140f1f', stageH: 32, lights: ['#ff4f8b', '#7fb4ff'], deco: 'neon' },
    'Theater': { wall: '#3a0f18', floor: '#1f0a10', stageH: 36, lights: ['#ffd88a', '#ff4f8b', '#ffffff'], deco: 'curtain' },
    'Arena': { wall: '#0c0a18', floor: '#0a0812', stageH: 38, lights: ['#ff4f8b', '#5fd39a', '#7fb4ff', '#ffb648'], deco: 'screens' },
    'Stadium': { wall: '#101a3a', floor: '#0e1a10', stageH: 40, lights: ['#ffffff', '#ff4f8b', '#5fd39a', '#7fb4ff', '#ffb648'], deco: 'sky' },
  };
  // The pixel room: band, lights and crowd. scene.hype (0-1.3) sets how wild the crowd gets.
  function makeScene(cv, res, venueId, H) {
    const v = res.venue, L = VENUE_LOOK[v.size] || VENUE_LOOK.Club, band = [{ name: S.name, instrument: S.instrument }, ...S.band];
    const fill = res.crowd / v.cap, scene = { hype: Math.min(1.3, res.score) };
    const g = cv.getContext('2d'), W = 160; cv.width = W; cv.height = H;
    // crowd sprites: count scales with crowd, capped for drawing
    let seed = hash(String(venueId || v.name) + S.day); const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
    const nFans = Math.max(1, Math.min(res.crowd, Math.round(Math.min(70, 6 + 64 * Math.sqrt(fill)))));
    const shirts = ['#ff4f8b', '#5fd39a', '#7fb4ff', '#ffb648', '#f3ecdc', '#c88bff', '#2b2b2b', '#7a1f2b'];
    const skins = ['#f1c7a0', '#c98f63', '#8d5a3b', '#5c3a26', '#e0ac7e'];
    const fans = Array.from({ length: nFans }, (_, i) => ({ x: 4 + rnd() * (W - 10), y: L.stageH + 26 + rnd() * (H - L.stageH - 32),
      shirt: shirts[Math.floor(rnd() * shirts.length)], skin: skins[Math.floor(rnd() * skins.length)], ph: rnd() * 6.28,
      wild: rnd(), leaver: scene.hype < 0.45 && rnd() < 0.35, arrive: rnd() * 0.5 }))
      .sort((a, b) => a.y - b.y);
    const bpm = P.bpmFor(S.genre);
    function draw(t, p) {
      const hype = scene.hype;
      const beat = t * bpm / 60 * Math.PI;
      // room
      g.fillStyle = L.wall; g.fillRect(0, 0, W, H);
      if (L.deco === 'brick') { g.fillStyle = '#3a241a'; for (let y = 0; y < L.stageH; y += 4) for (let x = (y / 4 % 2) * 4; x < W; x += 8) g.fillRect(x, y, 7, 3); }
      if (L.deco === 'neon') { g.fillStyle = Math.sin(t * 6) > -0.6 ? '#ff4f8b' : '#5a1f38'; g.fillRect(118, 4, 30, 2); g.fillRect(118, 4, 2, 8); g.fillRect(146, 4, 2, 8); g.fillRect(118, 10, 30, 2); }
      if (L.deco === 'curtain') { g.fillStyle = '#7a1424'; for (let x = 0; x < 14; x += 3) { g.fillRect(x, 0, 2, L.stageH + 6); g.fillRect(W - 2 - x, 0, 2, L.stageH + 6); } g.fillRect(0, 0, W, 5); }
      if (L.deco === 'screens') { g.fillStyle = '#1f2a4a'; g.fillRect(4, 6, 26, 16); g.fillRect(W - 30, 6, 26, 16); g.fillStyle = shirts[Math.floor(t * 2) % shirts.length]; g.fillRect(8, 10, 18, 8); g.fillRect(W - 26, 10, 18, 8); }
      if (L.deco === 'sky') { g.fillStyle = '#f3ecdc'; for (let i = 0; i < 14; i++) g.fillRect((i * 37) % W, (i * 13) % 18, 1, 1); g.fillStyle = '#1f2a4a'; g.fillRect(0, 20, W, 8); }
      // stage
      g.fillStyle = '#2a2140'; g.fillRect(0, L.stageH, W, 10); g.fillStyle = '#4b3d6e'; g.fillRect(0, L.stageH, W, 2);
      // lights: sweeping cones
      g.globalAlpha = 0.18 + 0.08 * Math.sin(beat);
      L.lights.forEach((c, i) => {
        const sx = (i + 1) * W / (L.lights.length + 1), sw = Math.sin(t * (0.8 + i * 0.3) + i) * 40;
        g.fillStyle = c; g.beginPath(); g.moveTo(sx - 2, 0); g.lineTo(sx + 2, 0); g.lineTo(sx + sw + 18, H); g.lineTo(sx + sw - 18, H); g.fill();
      });
      g.globalAlpha = 1;
      // band, bobbing on the beat
      const step = W / (band.length + 1);
      band.forEach((b, i) => {
        const bob = Math.abs(Math.sin(beat + i)) * (1 + hype * 1.5);
        drawPerson(g, Math.round(step * (i + 1)) - 4, L.stageH - 17 - Math.round(bob), b);
      });
      // notes floating up
      g.fillStyle = '#ffb648';
      for (let i = 0; i < 4; i++) { const k = (t * 0.7 + i / 4) % 1; const nx = step + ((i * 53) % (W - 2 * step)); g.fillRect(nx, L.stageH - 22 - k * 20, 2, 2); g.fillRect(nx + 2, L.stageH - 26 - k * 20, 1, 5); }
      // crowd
      for (const f of fans) {
        const jumper = f.wild < hype * 0.8;
        if (p < f.arrive * 0.6) continue;
        let x = f.x, y = f.y;
        if (f.leaver && p > 0.55) x += (p - 0.55) * 400 * (f.x > W / 2 ? 1 : -1);
        if (jumper && !f.leaver) y -= Math.max(0, Math.sin(beat * 1 + f.ph)) * (2 + hype * 3);
        else y -= Math.max(0, Math.sin(beat * 0.5 + f.ph)) * 0.8;
        g.fillStyle = f.skin; g.fillRect(x + 1, y, 3, 3);
        g.fillStyle = f.shirt; g.fillRect(x, y + 3, 5, 4);
        if (jumper && !f.leaver && Math.sin(beat + f.ph) > 0) { g.fillStyle = f.skin; g.fillRect(x - 1, y - 2, 1, 3); g.fillRect(x + 5, y - 2, 1, 3); }
        g.fillStyle = '#1f3a6e'; g.fillRect(x + 1, y + 7, 1, 2); g.fillRect(x + 3, y + 7, 1, 2);
      }
    }
    scene.draw = draw;
    return scene;
  }
  function showGig(res, venueId, show) {
    const v = res.venue;
    const line = S.log[0].replace(/^D\d+ /, '');
    const set = E.setlist(S);
    const fill = res.crowd / v.cap, hype = Math.min(1.3, res.score), DUR = 6500;
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="card" style="padding:8px">
      <div class="row" style="padding:2px 4px 6px"><b style="color:var(--lamp)">${esc(v.name)}</b><span class="meter" id="gNow"></span></div>
      <canvas id="gCv" style="display:block;width:100%;aspect-ratio:16/11;image-rendering:pixelated;border:3px solid var(--edge);background:#000"></canvas>
      <div id="gOut" style="min-height:96px;padding:8px 4px 0"><div class="meter">Crowd</div>
        <div style="height:10px;background:#0c0814;border:2px solid var(--edge)"><b id="gBar" style="display:block;height:100%;width:0;background:var(--neon)"></b></div>
        <button id="gSkip" style="width:100%;text-align:center;margin-top:10px">Skip</button></div></div>`;
    document.body.appendChild(m);
    const scene = makeScene(m.querySelector('#gCv'), res, venueId, 110);
    let t0 = performance.now(), raf, ended = false, songIdx = -1;
    function frame(now) {
      if (!document.body.contains(m)) return;
      const t = (now - t0) / 1000, p = ended ? 1 : Math.min(1, (now - t0) / DUR);
      scene.draw(t, p);
      if (!ended) {
        const idx = Math.min(set.length - 1, Math.floor(p * set.length));
        if (idx !== songIdx) { songIdx = idx; m.querySelector('#gNow').textContent = `♪ ${set[idx].title} (${idx + 1}/${set.length})`; }
        m.querySelector('#gBar').style.width = (Math.min(1, p / 0.8) * fill * 100) + '%';
        if (p >= 1) end();
      }
      raf = requestAnimationFrame(frame);
    }
    function end() {
      if (ended) return; ended = true;
      // an encore you played decides the last reaction, by the same marks as the engine: 70% nailed, under 45% blown
      const enc = show ? show.encore : null;
      if (enc !== null && enc >= 0.7) A.sfx('ovation');
      else if (enc !== null && enc < 0.45) A.sfx('groan');
      else if (res.score < 0.4) A.sfx('boo'); else A.sfx('crowd', Math.min(1, fill * hype));
      setTimeout(() => A.sfx('cash'), 900);
      m.querySelector('#gNow').textContent = 'Good night!';
      m.querySelector('#gOut').innerHTML = `<p style="margin:0 0 4px">${esc(line)}</p>
        <p class="meter" style="margin:0 0 8px">Crowd ${res.crowd.toLocaleString()} / ${v.cap.toLocaleString()} · Show rating ${Math.round(res.score * 100)}${show ? ` · Timing ${Math.round(show.groove * 100)}%` : ''}</p>
        <p class="meter" style="margin:0 0 8px">📰 The Daily Riff reviews this show tomorrow morning, after you sleep.</p>
        <button class="gold" style="width:100%;text-align:center">Load out</button>`;
      m.querySelector('#gOut button').onclick = () => { A.sfx('tap'); cancelAnimationFrame(raf); m.remove(); };
    }
    m.querySelector('#gSkip').onclick = () => end();
    if (show) end(); else A.sfx('crowd', 0.15);
    raf = requestAnimationFrame(frame);
  }

  // ---------- play the show yourself ----------
  const SHOWS = ['gig', 'tourShow', 'legendShow'];
  function preShow(id, arg) {
    // Try the show on a copy first: if you can't play tonight, act() explains why.
    const dry = E.doAction(S, id, arg).result;
    if (!dry) return act(id, arg);
    const opening = id === 'tourShow' && S.tour.kind !== 'headline';
    let order = E.showOrder(S);
    const m = document.createElement('div'); m.className = 'modal';
    document.body.appendChild(m); A.sfx('murmur');
    const song = i => S.songs.find(x => x.id === i);
    function draw() {
      const f = E.setFlow(S, order), pct = Math.round(f.bonus * 1000) / 10;
      const n = order.length;
      m.innerHTML = `<div class="card" style="max-height:92vh;overflow:auto"><h3>Tonight's set</h3>
        <p class="meter" style="margin:0 0 8px">${esc(dry.venue.name)}</p>
        ${order.map((x, i) => `<div class="row setrow"><div><small>${n > 1 && i === 0 ? 'Opener' : n > 1 && i === n - 1 ? 'Closer' : `Song ${i + 1}`}</small>${esc(song(x).title)}<br><span class="stars">${stars(song(x).quality)}</span></div>
          ${n > 1 ? `<span class="mv"><button data-up="${i}" aria-label="Move ${esc(song(x).title)} up" ${i ? '' : 'disabled'}>▲</button><button data-dn="${i}" aria-label="Move ${esc(song(x).title)} down" ${i < n - 1 ? '' : 'disabled'}>▼</button></span>` : ''}</div>`).join('')}
        ${n > 1 ? `<p class="meter" style="margin:8px 0">Song order: <b style="color:var(--${pct < 0 ? 'bad' : 'moss'})">${pct >= 0 ? '+' : ''}${pct}%</b>. ${f.stale ? 'You closed with this song last show, so it counts for less.' : 'Open strong and save your best for last.'}</p>` : ''}
        <button class="hot" id="psPlay" style="width:100%;text-align:center">Play the show<small class="muted" style="display:block">Tap along to the beat, about 25 seconds</small></button>
        <div class="grid" style="padding:0;margin-top:8px"><button id="psQuick">Quick show<small>Average night, no tapping</small></button><button id="psBack" style="text-align:center">Back</button></div></div>`;
      const swap = (i, j) => { [order[i], order[j]] = [order[j], order[i]]; A.sfx('tap'); draw(); };
      m.querySelectorAll('[data-up]').forEach(b => b.onclick = () => swap(+b.dataset.up, +b.dataset.up - 1));
      m.querySelectorAll('[data-dn]').forEach(b => b.onclick = () => swap(+b.dataset.dn, +b.dataset.dn + 1));
      m.querySelector('#psBack').onclick = () => { A.sfx('tap'); m.remove(); };
      m.querySelector('#psQuick').onclick = () => { m.remove(); act(id, arg); };
      m.querySelector('#psPlay').onclick = () => { A.sfx('tap'); m.remove(); playShow(dry, arg, order, opening, show => act(id, arg, show)); };
    }
    draw();
  }

  function playShow(dry, venueId, order, opening, cb) {
    const COL = ['#ff4f8b', '#ffb648', '#5fd39a'], KEYS = { ArrowLeft: 0, ArrowDown: 1, ArrowRight: 2, a: 0, s: 1, d: 2 };
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="card live"><div class="row" style="padding:2px 4px 6px"><b id="lvSong" style="color:var(--lamp)"></b><span class="meter" id="lvInfo"></span></div>
      <canvas id="lvCv" style="display:block;width:100%;aspect-ratio:160/88;image-rendering:pixelated;border:3px solid var(--edge);border-bottom:0;background:#000"></canvas>
      <canvas id="lvHw" style="display:block;width:100%;height:180px;border:3px solid var(--edge);background:#0c0814"></canvas>
      <div class="pads">${COL.map((c, i) => `<button data-lane="${i}" aria-label="Lane ${i + 1}" style="border-color:${c}"></button>`).join('')}</div>
      <button id="lvSkip" style="width:100%;text-align:center;margin-top:8px">Skip the rest</button></div>`;
    document.body.appendChild(m);
    const scene = makeScene(m.querySelector('#lvCv'), dry, venueId, 88), hw = m.querySelector('#lvHw'), g = hw.getContext('2d');
    const dpr = Math.min(3, window.devicePixelRatio || 1), W = hw.clientWidth, H = hw.clientHeight, LINE = H - 26, LEAD = 1.4, laneW = W / P.LANES;
    hw.width = W * dpr; hw.height = H * dpr; g.scale(dpr, dpr);
    const info = m.querySelector('#lvInfo'), pads = [...m.querySelectorAll('[data-lane]')], songs = P.playable(order).map(i => S.songs.find(x => x.id === i));
    const flash = [0, 0, 0]; let all = [], strays = 0, streak = 0, idx = -1, cur = null, encore = false, over = false, word = null, last = performance.now(), begun = last;
    let songStrays = 0, resync = false; // resync: line the notes up with the audio clock again
    const onHide = () => { if (document.hidden) resync = true; };
    document.addEventListener('visibilitychange', onHide);

    function startSong(song, isEncore) {
      cur = { ...P.makeChart(S.genre, hash(song.id + song.title) + S.day * 7919 + (isEncore ? 1 : 0), isEncore), win: P.windowFor(song.player, isEncore) };
      all.push(...cur.notes); streak = 0;
      m.querySelector('#lvSong').textContent = `${isEncore ? 'Encore: ' : ''}♪ ${song.title}`;
      cur.t0 = A.startSong(S.genre, hash(song.title) % 7 - 3);
      songStrays = strays; resync = false;
    }
    // The crowd on the song just finished, heard over the next one's lead-in
    function react() {
      const gv = P.groove(cur.notes, strays - songStrays);
      if (gv < 0.45) A.sfx('grumble'); else A.sfx('applause', gv >= 0.7 ? 1 : 0.55);
    }
    function nextSong() {
      idx++;
      if (idx < songs.length) { if (idx) react(); return startSong(songs[idx], false); }
      cur = null;
      if (encore) return finishShow(false);
      const gv = P.groove(all, strays);
      if (!E.canEncore(gv, opening)) return finishShow(false);
      askEncore(gv);
    }
    let setGroove = null;
    function askEncore(gv) {
      setGroove = gv; A.sfx('crowd', 0.9);
      const ask = document.createElement('div'); ask.className = 'modal'; ask.style.zIndex = 10;
      ask.innerHTML = `<div class="card"><h3>They want one more!</h3><p>Nail the encore and the whole show goes down better (+5%). Blow it and that's what people remember (−5%). It's faster and less forgiving.</p>
        <div class="grid" style="padding:0"><button class="hot" id="enYes" style="text-align:center">Play the encore</button><button id="enNo" style="text-align:center">Say good night</button></div></div>`;
      m.appendChild(ask);
      ask.querySelector('#enNo').onclick = () => { ask.remove(); finishShow(false); }; // the closing cheer is its sound
      ask.querySelector('#enYes').onclick = () => { A.sfx('tap'); ask.remove(); encore = true; all = []; strays = 0; startSong(songs[songs.length - 1], true); };
    }
    function finishShow(skipped) {
      if (over) return; over = true;
      const rest = []; // skipping: songs you never got to count as average
      if (skipped && !encore) for (let i = idx + 1; i < songs.length; i++) rest.push(...P.makeChart(S.genre, hash(songs[i].id + songs[i].title) + S.day * 7919).notes);
      const gv = setGroove !== null ? setGroove : P.groove([...all, ...rest], strays, skipped);
      document.removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', onHide); A.endSong(); m.remove();
      cb({ groove: gv, order, encore: encore ? P.groove(all, strays, skipped) : null });
    }
    function press(lane) {
      if (over || !cur) return;
      const now = performance.now(), t = (now - cur.t0) / 1000;
      const n = P.tap(cur.notes, lane, t, cur.win);
      if (n) { streak++; flash[lane] = now; word = { t: now, s: n.hit === 'perfect' ? 'PERFECT' : 'GOOD', c: n.hit === 'perfect' ? '#5fd39a' : '#ffb648' }; A.sfx('tap'); }
      else if (t > cur.notes[0].t - 0.6) { strays++; streak = 0; word = { t: now, s: 'OFF BEAT', c: '#ff6b5b' }; A.sfx('miss'); }
    }
    function onKey(e) { const l = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (l === undefined || e.repeat) return; e.preventDefault(); press(l); }
    pads.forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); press(+b.dataset.lane); }));
    hw.addEventListener('pointerdown', e => { e.preventDefault(); const r = hw.getBoundingClientRect(); press(Math.max(0, Math.min(P.LANES - 1, Math.floor((e.clientX - r.left) / r.width * P.LANES)))); });
    document.addEventListener('keydown', onKey);
    m.querySelector('#lvSkip').onclick = () => finishShow(true);

    function frame(now) {
      if (over || !document.body.contains(m)) return;
      // the phone was locked, you switched apps or the page stuttered: hold your place, then go by the audio clock once it runs
      if (cur && now - last > 400) { cur.t0 += now - last; resync = true; }
      last = now;
      if (cur && resync && !document.hidden) { const at = A.songTime(); if (at !== null) { cur.t0 = now - at * 1000; resync = false; } }
      if (cur) {
        const t = (now - cur.t0) / 1000;
        for (const n of cur.notes) if (!n.hit && !n.missed && t - n.t > cur.win) { n.missed = true; streak = 0; word = { t: now, s: 'MISS', c: '#ff6b5b' }; }
        const done = all.filter(n => n.hit || n.missed), gv = done.length ? P.groove(done, strays) : 0.5;
        scene.hype += (0.25 + gv - scene.hype) * 0.04;
        info.textContent = `${encore ? '' : `${idx + 1}/${songs.length} · `}Timing ${done.length ? Math.round(gv * 100) + '%' : '—'}`;
        g.clearRect(0, 0, W, H);
        for (let i = 0; i < P.LANES; i++) {
          g.fillStyle = i % 2 ? '#171026' : '#120c1f'; g.fillRect(i * laneW, 0, laneW, H);
          const f = Math.max(0, 1 - (now - flash[i]) / 180); if (f) { g.globalAlpha = f * 0.45; g.fillStyle = COL[i]; g.fillRect(i * laneW, 0, laneW, H); g.globalAlpha = 1; }
          g.strokeStyle = COL[i]; g.lineWidth = 3; g.strokeRect(i * laneW + 10, LINE - 9, laneW - 20, 18);
        }
        for (const n of cur.notes) {
          if (n.hit) continue;
          const y = LINE * (1 - (n.t - t) / LEAD); if (y < -12 || y > H + 12) continue;
          g.globalAlpha = n.missed ? 0.25 : 1; g.fillStyle = COL[n.lane]; g.fillRect(n.lane * laneW + 13, y - 7, laneW - 26, 14); g.globalAlpha = 1;
        }
        g.textAlign = 'center'; g.font = 'bold 18px ui-monospace,Menlo,monospace';
        if (t < cur.notes[0].t - 0.9) { g.fillStyle = '#f3ecdc'; g.fillText('Tap when they hit the boxes', W / 2, H / 2 - 20); }
        else if (word && now - word.t < 450) { g.fillStyle = word.c; const w = word.s + (streak > 4 ? ` x${streak}` : ''); g.strokeStyle = '#0c0814'; g.lineWidth = 5; g.strokeText(w, W / 2, H / 2 - 20); g.fillText(w, W / 2, H / 2 - 20); }
        if (t > cur.length + 0.25) nextSong();
      }
      if (!over) { scene.draw((now - begun) / 1000, 0.5); requestAnimationFrame(frame); }
    }
    nextSong();
    requestAnimationFrame(frame);
  }

  function confirmNew() {
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="card"><h3>Start over?</h3><p>Your current career will be erased.</p>
      <div class="grid" style="padding:0"><button id="cNo">Keep playing</button><button class="hot" id="cYes">Start over</button></div></div>`;
    document.body.appendChild(m);
    m.querySelector('#cNo').onclick = () => { A.sfx('tap'); m.remove(); };
    m.querySelector('#cYes').onclick = () => { A.sfx('tap'); m.remove(); S = null; try { localStorage.removeItem(KEY); } catch (e) {} render(); };
  }

  // ---------- pixel stage ----------
  const PAL = { Guitar: '#ff4f8b', Bass: '#5fd39a', Drums: '#ffb648', Keys: '#7fb4ff', Vocals: '#f3ecdc', Horns: '#e8c547' };
  function hash(str) { let h = 7; for (const c of str) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
  function drawStage() {
    const cv = $('stage'); if (!cv) return;
    const W = 180, H = 75; cv.width = W; cv.height = H;
    const g = cv.getContext('2d'); const c = city();
    const night = S.slot >= 2;
    g.fillStyle = night ? '#0d0a18' : c.sky; g.fillRect(0, 0, W, H);
    // stars or sun
    let h = hash(c.id);
    const rnd = () => ((h = (h * 1103515245 + 12345) >>> 0) / 4294967296);
    if (night) { g.fillStyle = '#f3ecdc'; for (let i = 0; i < 18; i++) g.fillRect(Math.floor(rnd() * W), Math.floor(rnd() * 30), 1, 1); }
    else { g.fillStyle = S.slot === 0 ? '#ffb648' : '#ffd88a'; g.fillRect(S.slot === 0 ? 20 : 140, 8, 8, 8); }
    // skyline
    let x = 0; const tall = 12 + c.tier * 9;
    while (x < W) {
      const bw = 10 + Math.floor(rnd() * 16), bh = 14 + Math.floor(rnd() * tall);
      g.fillStyle = '#1a1328'; g.fillRect(x, 52 - bh, bw, bh);
      for (let wy = 52 - bh + 3; wy < 48; wy += 5) for (let wx = x + 2; wx < x + bw - 2; wx += 4)
        if (rnd() < (night ? 0.45 : 0.15)) { g.fillStyle = night ? '#ffb648' : '#4b3d6e'; g.fillRect(wx, wy, 2, 2); }
      if (c.id === 'nola' && bh < 30) { g.fillStyle = '#0c0814'; g.fillRect(x, 52 - bh + 8, bw, 1); for (let rx = x; rx < x + bw; rx += 2) g.fillRect(rx, 52 - bh + 8, 1, 4); }
      x += bw + 1;
    }
    // stage floor
    g.fillStyle = '#2a2140'; g.fillRect(0, 52, W, 23); g.fillStyle = '#4b3d6e'; g.fillRect(0, 52, W, 2);
    // band
    const people = [{ name: S.name, instrument: S.instrument }, ...S.band];
    const step = W / (people.length + 1);
    people.forEach((p, i) => drawPerson(g, Math.round(step * (i + 1)) - 4, 54, p));
  }
  function drawPerson(g, x, y, p) {
    const h = hash(p.name);
    const skins = ['#f1c7a0', '#c98f63', '#8d5a3b', '#5c3a26', '#e0ac7e'];
    const hairs = ['#1b1b1b', '#6b3b1f', '#e8c547', '#ff4f8b', '#d6d6d6', '#3b2a1a'];
    g.fillStyle = hairs[h % hairs.length]; g.fillRect(x + 1, y, 6, 2);
    g.fillStyle = skins[(h >>> 3) % skins.length]; g.fillRect(x + 2, y + 2, 4, 4);
    g.fillStyle = '#0c0814'; g.fillRect(x + 3, y + 3, 1, 1); g.fillRect(x + 5, y + 3, 1, 1);
    g.fillStyle = ['#2b2b2b', '#5a2a6e', '#7a1f2b', '#1f4a6e'][(h >>> 5) % 4]; g.fillRect(x + 1, y + 6, 6, 6);
    g.fillStyle = '#1f3a6e'; g.fillRect(x + 2, y + 12, 2, 5); g.fillRect(x + 5, y + 12, 2, 5);
    g.fillStyle = PAL[p.instrument] || '#fff';
    if (p.instrument === 'Drums') { g.fillRect(x - 3, y + 9, 14, 5); g.fillStyle = '#e8c547'; g.fillRect(x - 5, y + 6, 4, 1); g.fillRect(x + 9, y + 6, 4, 1); }
    else if (p.instrument === 'Keys') { g.fillRect(x - 3, y + 8, 14, 2); g.fillStyle = '#4b3d6e'; g.fillRect(x - 2, y + 10, 1, 7); g.fillRect(x + 9, y + 10, 1, 7); }
    else if (p.instrument === 'Vocals') { g.fillStyle = '#a99fc0'; g.fillRect(x + 8, y + 4, 1, 13); g.fillRect(x + 7, y + 3, 3, 2); }
    else if (p.instrument === 'Horns') { g.fillRect(x + 6, y + 5, 5, 2); g.fillRect(x + 10, y + 3, 2, 6); }
    else { g.fillRect(x - 1, y + 8, 9, 3); g.fillRect(x + 7, y + 7, 4, 1); }
  }

  // ---------- screens ----------
  function render() {
    const app = $('app'), nav = $('nav');
    queueMicrotask(syncSnd); // after the Today tab's buttons are on the page
    A.music(!S ? 'Title' : S.gameOver ? 'Farewell' : S.genre);
    if (!S) { nav.style.display = 'none'; app.innerHTML = startScreen(); bindStart(); return; }
    nav.style.display = '';
    const unlocked = D.CITIES.filter(c => c.fameReq <= S.fame);
    const next = [50, 200, 600, D.FAME_HALL].find(t => t > S.fame);
    const prev = [0, 50, 200, 600, D.FAME_HALL].filter(t => t <= S.fame).pop();
    const pct = next ? Math.min(100, (S.fame - prev) / (next - prev) * 100) : 100;
    const bar = (label, v) => `<div class="bar ${v <= 2 ? 'low' : ''}">${label} ${Math.round(v)}<i><b style="width:${v * 10}%"></b></i></div>`;
    const daysToRent = 7 - ((S.day - 1) % 7);
    app.innerHTML = `
      <canvas id="stage" aria-label="Stage"></canvas>
      <div class="hud">
        <div><div class="big">${esc(S.name)}</div><div class="muted">${esc(S.genre)} · ${esc(S.instrument)} · ${esc(city().name)}</div></div>
        <div class="when"><div class="big money">${money(S.money)}</div>Year ${E.year(S)} · Day ${S.day} · ${S.slot > 2 ? 'Late night' : D.SLOTS[S.slot]}<br><span class="muted">Age ${E.age(S)}</span></div>
      </div>
      <div class="bars">${bar('Hunger', S.hunger)}${bar('Hygiene', S.hygiene)}${bar('Energy', S.energy)}</div>
      <div class="fame">Fame ${Math.round(S.fame)}${S.hallOfFame ? ` · Europe ${Math.round(S.fameEU || 0)}` : ''}${next ? ` / ${next} ${next === D.FAME_HALL ? 'Hall of Fame' : 'next cities'}` : ' · Hall of Famer'} · rent $${E.home(S).rent} in ${daysToRent} day${daysToRent > 1 ? 's' : ''}<i><b style="width:${pct}%"></b></i></div>
      ${S.gameOver ? `<div class="warn">Evicted. Your career ended on day ${S.day} with ${Math.round(S.fame)} fame and ${S.gigs} gigs played. <button class="hot" id="again" style="margin-top:8px;width:100%;text-align:center">New career</button></div>` : ''}
      ${S.evictionWarning && !S.gameOver ? '<div class="warn">Eviction warning: miss the next rent and you\'re out.</div>' : ''}
      ${S.sickDay && S.sickDay === S.day - 1 ? '<div class="warn">🤒 You lost a day sick in bed from skipping meals. Eat!</div>' : ''}
      ${S.hungryNights >= 1 && S.sickDay !== S.day - 1 ? '<div class="warn">⚠️ You went to bed hungry. Another hungry night and you\'ll get sick and lose a day.</div>' : ''}
      ${S.buff && S.buff.until >= S.day ? `<div class="warn" style="border-color:var(--lamp);background:#3a2c16">🔥 ${esc(S.buff.name)}: +${Math.round(S.buff.bonus * 100)}% on your next gig.</div>` : ''}
      ${S.stormDay === S.day ? '<div class="warn">⛈️ Storm tonight: every club is closed.</div>' : ''}
      ${S.festivalUntil >= S.day ? '<div class="warn" style="border-color:var(--moss);background:#163a2a">🎺 Festival crowds: gigs draw 50% more people.</div>' : ''}
      ${S.retired ? `<div class="warn" style="border-color:var(--lamp);background:#3a2c16">🌅 Retired after ${E.year(S) - 1 > 0 ? E.year(S) - 1 : 1} years. Legend shows left this year: ${D.LEGEND_SHOWS_PER_YEAR - (S.legendYear === E.year(S) ? S.legendShows : 0)}. <button id="summaryBtn" style="margin-top:8px;width:100%;text-align:center">Career summary</button></div>` : ''}
      ${!S.retired && S.restUntil > S.day ? `<div class="warn">🛋️ Resting: ${S.restUntil - S.day} more days before you can tour again.</div>` : ''}
      ${goalsCard()}
      ${({ day: dayTab, songs: songsTab, band: bandTab, shop: shopTab, city: cityTab })[tab]()}`;
    nav.innerHTML = [['day', '📅', 'Today'], ['songs', '🎵', 'Songs'], ['band', '🎸', 'Band'], ['shop', '🛒', 'Shop'], ['city', '🗺️', 'City']]
      .map(([id, ic, l]) => `<button data-tab="${id}" class="${tab === id ? 'on' : ''}"><span>${ic}</span>${l}</button>`).join('');
    nav.querySelectorAll('button').forEach(b => b.onclick = () => { A.sfx('tap'); tab = b.dataset.tab; pending = null; render(); window.scrollTo(0, 0); });
    app.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
      const a = b.dataset.act, arg = b.dataset.arg;
      if (a === 'goto' || a === 'jobs' || a === 'new') A.sfx('tap');
      if (a === 'goto') { tab = arg; pending = b.dataset.pending || null; render(); window.scrollTo(0, 0); return; }
      if (a === 'new') return confirmNew();
      if (a === 'jobs') return jobPicker();
      if (a === 'ffWeek') return fastForward({ days: 7 });
      if (a === 'ffTour') return fastForward({ days: 20, untilTourEnds: true });
      if (a === 'ffRest') return fastForward({ days: S.retired ? 28 : 7, mode: 'rest' });
      if (a === 'ffYear') return fastForward({ days: 28, mode: 'rest' });
      if (SHOWS.includes(a)) return preShow(a, arg);
      act(a, arg);
    });
    app.querySelectorAll('[data-join]').forEach(b => b.onclick = () => { A.sfx('tap'); confirmJoin(b.dataset.join); });
    bindPlanner();
    const sb = $('summaryBtn'); if (sb) sb.onclick = () => { A.sfx('tap'); summaryModal(); };
    const hb = $('helpBtn'); if (hb) hb.onclick = () => { A.sfx('tap'); helpModal(); };
    const tm = $('tMusic'); if (tm) tm.onclick = () => { A.setMusic(!A.musicOn); A.sfx('tap'); render(); };
    const ts = $('tSfx'); if (ts) ts.onclick = () => { A.setSfx(!A.sfxOn); A.sfx('tap'); render(); };
    if (ffOpen) {}
    else if (S.event) eventModal();
    else if (S.awardsUnseen && S.awardsNight) awardsModal();
    else if (S.paperUnread && S.paper) paperModal();
    const rp = $('readPaper'); if (rp) rp.onclick = () => { A.sfx('tap'); paperModal(); };
    const again = $('again'); if (again) again.onclick = () => { A.sfx('tap'); S = null; render(); };
    drawStage();
  }

  function btn(act, label, sub, opts = {}) {
    return `<button data-act="${act}" ${opts.arg ? `data-arg="${esc(opts.arg)}"` : ''} ${opts.pending ? `data-pending="${opts.pending}"` : ''}
      class="${opts.cls || ''}" ${opts.off ? 'disabled' : ''}>${label}${sub ? `<small>${sub}</small>` : ''}</button>`;
  }

  let ffOpen = false;
  function fastForward(opts) {
    ffOpen = true;
    const r = E.autoRun(S, opts);
    S = r.state; save(); A.sfx('sleep');
    const sm = r.summary, sign = n => (n >= 0 ? '+' : '−');
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="card" style="max-height:88vh;overflow:auto"><h3>⏩ ${sm.days} day${sm.days === 1 ? '' : 's'} later</h3>
      <p style="margin:0 0 8px"><b>${esc(sm.stop)}</b></p>
      <div class="row meter" style="padding:3px 0"><span>Money</span><b style="color:${sm.money >= 0 ? 'var(--moss)' : 'var(--bad)'}">${sign(sm.money)}$${Math.abs(sm.money).toLocaleString()}</b></div>
      <div class="row meter" style="padding:3px 0"><span>Fame</span><b style="color:var(--ink)">${sign(sm.fame)}${Math.abs(sm.fame)}</b></div>
      ${S.hallOfFame ? `<div class="row meter" style="padding:3px 0"><span>Fame in Europe</span><b style="color:var(--ink)">${sign(sm.eu)}${Math.abs(sm.eu)}</b></div>` : ''}
      <div class="row meter" style="padding:3px 0"><span>Shows played</span><b style="color:var(--ink)">${sm.shows}</b></div>
      ${sm.highlights.length ? `<p class="meter" style="margin:10px 0 4px">What happened</p>${sm.highlights.map(t => `<p style="margin:0 0 6px;font-size:13px;border-left:3px solid var(--edge);padding-left:8px">${esc(t)}</p>`).join('')}` : ''}
      <div class="grid" style="padding:0;margin-top:10px">${S.paper && S.paper.day === S.day ? '<button id="ffPaper">📰 Latest paper</button>' : '<span></span>'}<button class="gold" id="ffOk" style="text-align:center">OK</button></div></div>`;
    document.body.appendChild(m);
    m.querySelector('#ffOk').onclick = () => { A.sfx('tap'); m.remove(); ffOpen = false; render(); };
    const fp = m.querySelector('#ffPaper'); if (fp) fp.onclick = () => { A.sfx('tap'); m.remove(); ffOpen = false; render(); paperModal(); };
    render();
  }

  function goalsCard() {
    const g = S.goals || {};
    const steps = [['hof', 'Hall of Fame', S.hallOfFame], ['us1', '#1 in America', g.us1], ['eu1', '#1 in Europe', g.eu1], ['world1', '#1 in the world', g.world1]];
    const nextIdx = steps.findIndex(x => !x[2]);
    if (!S.hallOfFame && S.fame < 200) return '';
    return `<div class="list" style="margin-top:12px"><div class="card"><div class="row"><b>Career goals</b><span class="meter">${nextIdx < 0 ? 'All done!' : `Next: ${steps[nextIdx][1]}`}</span></div>
      <div class="meter" style="margin-top:6px;display:flex;flex-wrap:wrap;gap:6px">${steps.map((x, i) => `<span class="tag" style="${x[2] ? 'border-color:var(--moss);color:var(--moss)' : i === nextIdx ? 'border-color:var(--lamp);color:var(--lamp)' : ''}">${x[2] ? '✓ ' : ''}${x[1]}</span>`).join('')}</div>
      ${S.paper ? `<p class="meter" style="margin:6px 0 0">Latest charts: #${S.paper.usRank} U.S.${S.paper.intl ? ` · #${S.paper.intl.euRank} Europe · #${S.paper.intl.worldRank} world` : ''}</p>` : ''}</div></div>`;
  }
  function summaryModal() {
    const g = S.goals || {}, b = S.best || {};
    const rows = [['Years active', Math.max(1, (S.retired ? Math.ceil((S.retiredDay - 1) / D.DAYS_PER_YEAR) : E.year(S)))], ['Age', E.age(S)], ['Shows played', S.gigs], ['Biggest crowd', S.bestCrowd.toLocaleString()],
      ['Albums', S.albums.length], ['Records sold', (S.recordsSold || 0).toLocaleString()], ['T-shirts sold', (S.shirtsSold || 0).toLocaleString()], ['Tours finished', S.toursDone || 0],
      ['Fame (U.S. / Europe)', `${Math.round(S.fame).toLocaleString()} / ${Math.round(S.fameEU || 0).toLocaleString()}`], ['Best U.S. chart spot', b.us ? `#${b.us}` : '—'],
      ['Hall of Fame', g.hof ? `Day ${g.hof}` : '—'], ['#1 in America', g.us1 ? `Day ${g.us1}` : '—'], ['#1 in Europe', g.eu1 ? `Day ${g.eu1}` : '—'], ['#1 in the world', g.world1 ? `Day ${g.world1}` : '—']];
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="card" style="max-height:88vh;overflow:auto"><h3>${esc(S.bandName || S.name)}: career summary</h3>
      ${rows.map(([k, v]) => `<div class="row meter" style="padding:4px 0;border-bottom:1px solid var(--edge)"><span>${k}</span><b style="color:var(--ink)">${v}</b></div>`).join('')}
      <button class="gold" style="width:100%;text-align:center;margin-top:12px">Close</button></div>`;
    document.body.appendChild(m); m.querySelector('button').onclick = () => { A.sfx('tap'); m.remove(); };
  }

  function dayTab() {
    const late = S.slot > 2, night = S.slot === 2, off = S.gameOver;
    const e = S.energy;
    const T = S.tour;
    const tourBox = T && T.kind === 'headline' ? `<div class="list" style="margin-top:12px"><div class="card" style="border-color:var(--lamp)">
      <div class="row"><b>🎤 ${esc(T.headliner)}</b><span class="tag">${esc(D.HEADLINE_TYPES.find(x => x.id === T.type).name)}</span></div>
      <p class="meter" style="margin:6px 0">Show ${T.dayIndex + 1} of ${T.days} · tonight: ${esc(city().name)} ${esc(T.venue)}${T.opener ? ` · opener: ${esc(T.opener.name)}` : ''} · so far ${T.earned >= 0 ? '+' : '−'}$${Math.abs(T.earned).toLocaleString()}${T.missed ? ' · ⚠️ missed 1 show' : ''}</p>
      <p class="meter" style="margin:0 0 8px">Next stops: ${T.route.slice(T.dayIndex + 1).map(id => esc(D.CITIES.find(c => c.id === id).name)).join(' → ') || 'last show!'}</p>
      ${btn('tourShow', T.playedDay === S.day ? 'Show played ✓' : 'Play tonight\'s show', night ? '3 energy' : 'Doors open at night', { cls: night && T.playedDay !== S.day ? 'hot' : '', off: off || !night || T.playedDay === S.day || e < 3 })}
      </div></div>` : T ? `<div class="list" style="margin-top:12px"><div class="card" style="border-color:var(--lamp)">
      <div class="row"><b>🚐 Opening for ${esc(T.headliner)}</b><span class="tag">${esc(T.genre)}</span></div>
      <p class="meter" style="margin:6px 0">Show ${T.dayIndex + 1} of ${T.days} · tonight: ${esc(city().name)} ${esc(T.venue)} · $${Math.round(T.pay / (1 + S.band.length))} your cut · gas $${T.gas}/drive${T.missed ? ' · ⚠️ missed 1 show' : ''}</p>
      <p class="meter" style="margin:0 0 8px">Next stops: ${T.route.slice(T.dayIndex + 1).map(id => esc(D.CITIES.find(c => c.id === id).name)).join(' → ') || 'last show!'}</p>
      ${btn('tourShow', T.playedDay === S.day ? 'Set played ✓' : 'Play opening set', night ? '3 energy' : 'Doors open at night', { cls: night && T.playedDay !== S.day ? 'hot' : '', off: off || !night || T.playedDay === S.day || e < 3 })}
      </div></div>` : '';
    const tourOff = !!T || S.retired;
    const paperBtn = S.paper && S.paper.day === S.day ? `<div class="list" style="margin-top:12px"><button id="readPaper" class="gold">📰 Read today's Daily Riff<small>Last night: ${S.paper.score10}/10 · #${S.paper.usRank} in the U.S. · #${S.paper.nolaRank} in New Orleans</small></button></div>` : '';
    const legendBox = S.retired ? `<div class="list" style="margin-top:12px">${btn('legendShow', '🌟 Play a legend show', night ? `Stadium in ${esc(city().name)} · 4 energy` : 'At night · up to 4 a year', { cls: night ? 'hot' : 'gold', off: off || !night || e < 4 || (S.legendYear === E.year(S) && S.legendShows >= D.LEGEND_SHOWS_PER_YEAR) })}</div>` : '';
    const ff = S.gameOver ? '' : `<h2>Fast-forward</h2><div class="grid">
      ${T ? btn('ffTour', '⏩ Play out the tour', `${T.days - T.dayIndex} shows left`, { cls: 'gold', off: !!S.event }) : btn('ffWeek', '⏩ Run my week', 'Plays your routine for 7 days', { cls: 'gold', off: !!S.event })}
      ${T ? btn('ffWeek', '⏩ Next 7 days', 'Keep touring', { off: !!S.event }) : btn('ffRest', '🛋️ Take time off', S.retired ? 'Skip ahead a year' : 'Rest for a week', { off: !!S.event })}
      ${!T && !S.retired ? btn('ffYear', '📅 Take a year off', '4 weeks, no shows', { off: !!S.event }) : ''}
    </div>`;
    const reviewSoon = S.lastShow && S.lastShow.day === S.day ? `<div class="list" style="margin-top:12px"><div class="card meter">📰 Tonight's show gets reviewed in tomorrow's Daily Riff. Sleep to read it.</div></div>` : '';
    return `${tourBox}${legendBox}${reviewSoon}${paperBtn}${ff}<h2>${late ? 'Lights out' : D.SLOTS[S.slot]}</h2><div class="grid">
      ${S.fullTime ? btn('jobs', 'Day job', 'You quit: full-time musician', { off: true }) : btn('jobs', 'Work a shift', tourOff ? 'Not on tour' : S.workedDay === S.day ? 'Done for today' : `~$${S.slot === 2 ? 60 : 45} · 1 a day · 3 energy`, { off: off || late || e < 3 || S.workedDay === S.day || tourOff })}
      ${btn('write', 'Write a song', 'Uses inspiration · 3 energy', { off: off || late || e < 3 })}
      ${btn('goto', 'Rehearse', S.songs.length ? 'Pick a song · 2 energy' : 'Write a song first', { arg: 'songs', off: off || late || !S.songs.length })}
      ${btn('practice', 'Practice', '+technique, smoother songs · 2 energy', { off: off || late || e < 2 })}
      ${btn('listen', 'Listen to records', '+inspiration · no energy', { off: off || late })}
      ${tourOff ? btn('tourQuit', 'Leave the tour', 'Costs 8 fame', { off }) : btn('goto', 'Play a gig', night ? 'Pick a venue · 4 energy' : 'Night only', { arg: 'city', cls: night ? 'hot' : '', off: off || !night || !S.songs.length })}
      ${btn('show', 'See a show', night ? `$${city().ticket} · +inspiration, fired up` : 'Night only', { off: off || !night || tourOff })}
      ${btn('shower', 'Shower', S.city === 'nola' ? 'Free at home' : '$25 motel', { off })}
      ${btn('sleep', 'Sleep', 'Next day · full energy', { cls: late ? 'gold' : '', off })}
    </div>
    <h2>You</h2><div class="list"><div class="card">${statLines(S.stats)}
      <div class="meter" style="margin-top:6px">${(() => { const idle = S.day - (S.lastPracticeDay || S.day); return idle > 3 ? '⚠️ Rusty: technique is slipping. Practice, rehearse or gig.' : idle === 3 ? 'Practice soon or your technique starts to slip.' : 'Chops are fresh.'; })()}</div>
      <div class="meter" style="margin-top:6px">Gear: ${gearName('instrument')} + ${gearName('amp')}</div></div></div>
    <h2>Recent</h2><div class="log">${S.log.slice(0, 12).map(l => `<p>${esc(l)}</p>`).join('') || '<p>Welcome to New Orleans. Rent is due every 7 days.</p>'}</div>
    <h2>Game</h2><div class="grid">
      <button id="tMusic">Music: ${A.musicOn ? 'On' : 'Off'}<small>Chiptune for your genre</small></button>
      <button id="tSfx">Sound effects: ${A.sfxOn ? 'On' : 'Off'}<small>Taps, cash, crowds</small></button></div>
    <div class="list" style="margin-top:8px"><button id="helpBtn" class="gold">How to play<small>Guide to every part of the game</small></button>${btn('new', 'New career', 'Erases this save')}</div>`;
  }
  const gearName = slot => D.GEAR.find(g => g.slot === slot && g.tier === S.gear[slot]).name;
  function statLines(st) {
    return ['creativity', 'inspiration', 'technique', 'luck'].map(k =>
      `<div class="row meter"><span style="text-transform:capitalize">${k}</span><span>${'▮'.repeat(Math.round(st[k]))}${'▯'.repeat(10 - Math.round(st[k]))} ${st[k]}</span></div>`).join('');
  }

  function singlesCard() {
    const ch = S.singleChart || [], wait = D.SINGLE_GAP_DAYS - (S.day - S.lastSingleDay);
    return `<h2>Singles chart</h2><div class="list"><div class="card">
      ${ch.length ? ch.map(e => `<div class="row meter" style="${e.you ? 'color:var(--lamp);font-weight:700' : ''}"><span>${e.rank}. ${esc(e.title)}</span><span>${esc(e.artist)}</span></div>`).join('') : '<p class="meter" style="margin:0">The singles chart comes out every rent day.</p>'}
      <p class="muted" style="margin:8px 0 0">Release a song as a single (one every 2 weeks${wait > 0 ? `, next in ${wait} days` : ''}). Charting singles earn radio money and fame each week. Your best-charting song becomes your signature hit.</p></div></div>`;
  }
  function songsTab() {
    const can = S.slot <= 2 && S.energy >= 2 && !S.gameOver;
    const set = E.setlist(S).map(x => x.id);
    if (!S.songs.length) return `<h2>Songs</h2><div class="list"><div class="card">No songs yet. Write one from the Today tab. Creativity and inspiration make better songs; seeing shows refills inspiration.</div></div>`;
    return `<h2>Songs · ${S.songs.length}</h2><div class="list">${[...S.songs].sort((a, b) => b.quality - a.quality).map(s => `
      <div class="card"><div class="row"><b>${esc(s.title)}</b><span class="stars">${stars(s.quality)}</span></div>
      <div class="row meter"><span>You ${s.player}/10 · Band ${S.band.length ? s.band + '/10' : '—'}</span><span>${S.signature === s.id ? '<span class="tag" style="border-color:var(--lamp);color:var(--lamp)">🎶 signature hit</span> ' : ''}${set.includes(s.id) ? '<span class="tag">setlist</span>' : ''}</span></div>
      ${(() => { const sg = (S.singles || []).find(x => x.songId === s.id); return sg ? `<p class="meter" style="margin:4px 0 0">📻 Single · ${sg.rank ? `now #${sg.rank}` : 'charts on rent day'}${sg.peak < 99 ? ` · peaked #${sg.peak}` : ''}</p>` : ''; })()}
      <div class="grid" style="padding:0;margin-top:6px">${btn('rehearse', 'Rehearse', null, { arg: s.id, off: !can })}
      ${(S.singles || []).some(x => x.songId === s.id) ? btn('noop', 'Single out', null, { off: true }) : btn('releaseSingle', 'Release as single', S.label ? 'Free with your label' : `$${D.SINGLE_PROMO} radio promo`, { arg: s.id, off: S.gameOver || S.day - S.lastSingleDay < D.SINGLE_GAP_DAYS || (!S.label && S.money < D.SINGLE_PROMO) })}</div></div>`).join('')}</div>
      ${singlesCard()}
      ${albumCard()}
      <p class="log">Your 5 best songs make the setlist. Rehearsing alone raises "You"; with bandmates it raises "Band" too.</p>`;
  }

  const moodWord = m => m >= 8 ? '😄 Fired up' : m >= 6 ? '🙂 Happy' : m >= 4 ? '😐 Restless' : m >= 2.5 ? '😠 Fed up' : '🤬 Ready to quit';
  function moodLine(m) {
    const col = m >= 6 ? 'var(--moss)' : m >= 4 ? 'var(--lamp)' : 'var(--bad)';
    return `<div class="row meter" style="margin-top:6px"><span>Mood: ${moodWord(m)}</span><span style="flex:0 0 40%;height:9px;background:#0c0814;border:2px solid var(--edge)"><b style="display:block;height:100%;width:${m * 10}%;background:${col}"></b></span></div>`;
  }
  function scoreBar(label, v, max, col) {
    return `<div class="row meter"><span>${label}</span><span style="display:flex;align-items:center;gap:6px;flex:0 0 55%"><span style="flex:1;height:9px;background:#0c0814;border:2px solid var(--edge)"><b style="display:block;height:100%;width:${v / max * 100}%;background:${col}"></b></span><span style="width:34px;text-align:right">${v}${max === 5 ? '/5' : ''}</span></span></div>`;
  }
  function memberLines(m) {
    const fit = E.memberFit(S, m);
    const g = m.gear ?? 1, coh = m.cohesion ?? 4;
    return `<div style="margin:6px 0 2px"><span class="tag" style="border-color:${fit >= 1 ? 'var(--moss)' : fit >= 0.8 ? 'var(--lamp)' : 'var(--bad)'};color:${fit >= 1 ? 'var(--moss)' : fit >= 0.8 ? 'var(--lamp)' : 'var(--bad)'}">${esc(m.genre || S.genre)} specialist${fit >= 1 ? '' : fit >= 0.8 ? ' · close fit' : ' · poor fit'}</span></div>
      ${scoreBar('Technique', m.stats.technique, 10, 'var(--neon)')}
      ${scoreBar('Gear', g, 5, 'var(--lamp)')}
      ${scoreBar('Cohesion', coh, 10, 'var(--moss)')}
      <div class="meter" style="margin-top:2px">Age ${E.memberAge(S, m)}${m.retireAge ? ` · retires around ${m.retireAge}` : ''} · Creativity ${m.stats.creativity} · Luck ${m.stats.luck}</div>`;
  }
  function bandTab() {
    const pool = E.recruitPool(S), avg = E.bandMood(S);
    const offers = S.bandOffers || [];
    return `<h2>${S.bandName ? esc(S.bandName) : 'Solo'} · ${S.band.length + 1} of ${D.MAX_BAND + 1}</h2><div class="list">
      ${S.band.length >= 2 && avg < 4 ? `<div class="warn" style="margin:0">The band is unhappy (${moodWord(avg)}). If the mood stays this low they'll vote you out at the end of the week. Play good gigs, rehearse together, or pay up when they ask.</div>` : ''}
      <div class="card"><div class="row"><b>${esc(S.name)}</b><span class="tag">${esc(S.instrument)} · you</span></div>${statLines(S.stats)}</div>
      ${S.band.map(b => { const g = b.gear ?? 1, cost = E.memberGearCost(g); return `<div class="card"><div class="row"><b>${esc(b.name)}</b><span class="tag">${esc(b.instrument)}</span></div>${memberLines(b)}${moodLine(b.mood ?? 7)}
        <div class="grid" style="padding:0;margin-top:8px">${btn('memberGear', g >= 5 ? 'Top gear' : 'Upgrade gear', g >= 5 ? 'Nothing better to buy' : `${money(cost)} · gear ${g + 1}/5`, { arg: b.id, off: g >= 5 || S.money < cost || S.gameOver })}
        ${btn('fire', 'Let go', 'The others get nervous', { arg: b.id })}</div></div>`; }).join('')}
      <p class="muted">${S.band.length ? 'Each bandmate has a technique, gear and cohesion score and a specialty genre. Members play best in their own genre, cohesion grows as you rehearse and gig together, and you can buy them better gear. Bandmates take an equal cut. Good gigs, tours and rehearsals keep them happy. Long gaps without gigs, missed rent and bad shows wear them down. Unhappy or outgrown members leave for other bands.' : S.kickedOut ? 'You got voted out of your last band. Recruit new players below, or join another band.' : 'Playing solo caps your shows. Recruit some players below.'}</p>
    </div>
    ${S.reunionOffer ? `<h2>Reunion offer</h2><div class="list"><div class="card" style="border-color:var(--lamp)"><b>📨 ${esc(S.reunionOffer.name)} wants to get back together</b>
      <p class="meter" style="margin:6px 0">It's been ${S.reunionOffer.yearsApart} years. Reuniting brings back whoever hasn't retired and swaps out your current lineup. For 2 years, shows draw ${Math.round((S.reunionOffer.mult - 1) * 100)}% bigger crowds and more fame.</p>
      <div class="grid" style="padding:0">${btn('reunite', 'Get back together', null, { cls: 'gold', off: !!S.tour })}${btn('declineReunion', 'No thanks')}</div></div></div>` : ''}
    <h2>Crew</h2><div class="list">
      <div class="card"><div class="row"><b>🤝 ${D.STAFF.manager.name}</b><span class="tag">${S.staff && S.staff.manager ? 'hired' : '15% cut'}</span></div><p class="meter" style="margin:6px 0">${esc(D.STAFF.manager.desc)}</p>
        ${S.staff && S.staff.manager ? btn('fireStaff', 'Let them go', null, { arg: 'manager' }) : btn('hire', 'Hire a manager', null, { arg: 'manager', off: S.gameOver || S.fame < 100 })}</div>
      <div class="card"><div class="row"><b>🎚️ ${D.STAFF.soundTech.name}</b><span class="tag">$${D.soundTechSalary(S.fame).toLocaleString()}/week</span></div><p class="meter" style="margin:6px 0">${esc(D.STAFF.soundTech.desc)}</p>
        ${S.staff && S.staff.soundTech ? btn('fireStaff', 'Let them go', null, { arg: 'soundTech' }) : btn('hire', 'Hire a sound tech', null, { arg: 'soundTech', off: S.gameOver || S.money < D.soundTechSalary(S.fame) * 2 })}</div>
      <div class="card"><div class="row"><b>🚌 ${D.STAFF.bus.name}</b><span class="tag">${S.staff && S.staff.bus ? 'owned' : money(D.STAFF.bus.price)}</span></div><p class="meter" style="margin:6px 0">${esc(D.STAFF.bus.desc)}</p>
        ${S.staff && S.staff.bus ? '' : btn('buy', 'Buy the bus', null, { arg: 'bus', off: S.gameOver || S.money < D.STAFF.bus.price })}</div>
      ${S.band.length ? `<div class="card"><b>💔 Break up the band</b><p class="meter" style="margin:6px 0">Everyone goes their own way. Years later they might want a reunion, and nostalgia sells.</p>${btn('breakUp', 'Break up the band', null, { off: !!S.tour || S.gameOver })}</div>` : ''}
    </div>
    <h2>Merch table</h2><div class="list"><div class="card">${S.merchUnlocked
      ? `<div class="row"><b>👕 Band T-shirts</b><span class="tag">${S.shirts} in stock</span></div>
        <p class="meter" style="margin:6px 0">Printing costs $${D.SHIRT.cost} a shirt. You sell them for <b>$${D.shirtPrice(S.fame)}</b> at every gig and tour show; the price goes up as you get more famous. ${S.shirtsSold} sold so far.</p>
        <div class="grid" style="padding:0">${D.SHIRT.packs.map(n => btn('buyShirts', `Print ${n}`, money(n * D.SHIRT.cost), { arg: String(n), off: S.money < n * D.SHIRT.cost || S.gameOver })).join('')}</div>`
      : '<p class="meter" style="margin:0">Play a show with 25 or more people and you can start selling T-shirts.</p>'}</div></div>
    <h2>Bands looking for ${/^[AEIOU]/.test(S.instrument) ? 'an' : 'a'} ${esc(S.instrument.toLowerCase())} player</h2><div class="list">${offers.length ? offers.map(o => `
      <div class="card"><div class="row"><b>${esc(o.name)}</b><span class="tag">${esc(o.genre)} · ${o.fame} fame</span></div>
      <p class="meter" style="margin:6px 0">${o.members.map(m => `${esc(m.name)} (${esc(m.instrument)})`).join(', ')}</p>
      <p class="meter" style="margin:0 0 8px">Joining means leaving ${S.band.length ? esc(S.bandName || 'your band') : 'solo life'} behind${o.genre !== S.genre ? `, switching to ${esc(o.genre)}` : ''}, and +${Math.round(o.fame * 0.25)} fame from their fans. You keep your songs.</p>
      <button data-join="${o.id}" ${S.fame < o.minFame || S.tour || S.gameOver ? 'disabled' : ''}>${S.fame < o.minFame ? `Needs ${o.minFame} fame` : S.tour ? 'Finish your tour first' : 'Join this band'}</button></div>`).join('') : '<div class="card meter">Other bands start asking about you once you have some fame. Offers change every week.</div>'}</div>
    <h2>Musicians in ${esc(city().name)}</h2><div class="list">${pool.length ? pool.map(r => `
      <div class="card"><div class="row"><b>${esc(r.name)}</b><span class="tag">${esc(r.instrument)}</span></div>${memberLines(r)}
      ${btn('recruit', r.fameReq > S.fame ? `Needs ${r.fameReq} fame` : 'Invite to band', null, { arg: r.id, off: r.fameReq > S.fame || S.band.length >= D.MAX_BAND || S.gameOver })}</div>`).join('') : '<div class="card">Nobody new this week.</div>'}</div>
    <p class="log">New faces show up each week and in each new city.</p>`;
  }

  // ---------- help guide ----------
  function helpModal() {
    const H = window.BS_HELP;
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="card" style="max-height:88vh;overflow:auto;padding:12px">
      <div class="row"><h3 style="margin:0">How to play</h3><button id="hClose" style="min-height:40px;padding:4px 12px">Close</button></div>
      <p class="muted" style="margin:4px 0 10px">Guide updated ${esc(H.UPDATED)}</p>
      <details open style="margin-bottom:8px"><summary style="cursor:pointer;color:var(--lamp);font-weight:700;min-height:32px">What's new</summary>
        <ul style="margin:6px 0;padding-left:18px;font-size:14px">${H.WHATS_NEW.map(t => `<li style="margin-bottom:4px">${esc(t)}</li>`).join('')}</ul></details>
      ${H.SECTIONS.map(sec => `<details style="border-top:2px solid var(--edge);padding:6px 0"><summary style="cursor:pointer;font-weight:700;min-height:32px;display:flex;align-items:center">${esc(sec.title)}</summary>
        ${sec.body.map(t => `<p style="margin:6px 0;font-size:14px;line-height:1.45">${esc(t)}</p>`).join('')}</details>`).join('')}
      </div>`;
    document.body.appendChild(m);
    m.querySelector('#hClose').onclick = () => { A.sfx('tap'); m.remove(); };
  }

  function awardsModal() {
    if (document.querySelector('.modal.aw')) return;
    const N = S.awardsNight;
    const m = document.createElement('div'); m.className = 'modal aw';
    m.innerHTML = `<div class="card" style="border-color:var(--lamp);text-align:center"><div style="font-size:40px">🏆</div><h3 style="margin:4px 0">${esc(D.AWARDS_NAME)}</h3>
      <p class="meter" style="margin:0 0 10px">Year ${N.year} awards night</p>
      ${N.results.map(r => `<div class="row" style="padding:6px 0;border-top:1px solid var(--edge);text-align:left"><span><b>${esc(r.cat)}</b><br><span class="meter">${esc(r.nominee)}</span></span><span style="color:${r.won ? 'var(--lamp)' : 'var(--dim)'};font-weight:700">${r.won ? '🏆 WON' : 'Nominated'}</span></div>`).join('')}
      <p class="meter" style="margin:10px 0">Career trophies: ${S.awards.length}</p>
      <button class="gold" style="width:100%;text-align:center">Back to work</button></div>`;
    document.body.appendChild(m);
    // wait for the sleep tune to finish, and stay quiet if the window is already closed
    setTimeout(() => {
      if (!document.body.contains(m)) return;
      const won = N.results.some(r => r.won);
      if (won) { clearTimeout(fameT); A.sfx('fame'); } // one fanfare, even if the trophy also passed a fame mark
      A.sfx('applause', won ? 1 : 0.55);
    }, 900);
    m.querySelector('button').onclick = () => { m.remove(); act('seenAwards'); };
  }

  // ---------- The Daily Riff ----------
  // Halftone press photo of the band on stage
  function pressPhoto(cv) {
    const W = 96, H = 52, off = document.createElement('canvas'); off.width = W; off.height = H;
    const g = off.getContext('2d');
    g.fillStyle = '#222'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ddd'; g.beginPath(); g.moveTo(40, 0); g.lineTo(56, 0); g.lineTo(70, 30); g.lineTo(26, 30); g.fill();
    g.fillStyle = '#555'; g.fillRect(0, 30, W, 4);
    const band = [{ name: S.name, instrument: S.instrument }, ...S.band], step = W / (band.length + 1);
    band.forEach((b, i) => drawPerson(g, Math.round(step * (i + 1)) - 4, 13, b));
    for (let i = 0; i < 26; i++) { const x = (i * 37) % W, y = 38 + (i * 7) % 12; g.fillStyle = '#999'; g.fillRect(x, y, 4, 4); g.fillStyle = '#333'; g.fillRect(x, y + 4, 5, 6); }
    const px = g.getImageData(0, 0, W, H).data;
    const S2 = 4, ctx = cv.getContext('2d'); cv.width = W * S2; cv.height = H * S2;
    ctx.fillStyle = '#ece3cc'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.fillStyle = '#1b1914';
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = (y * W + x) * 4, lum = (px[k] * 0.3 + px[k + 1] * 0.59 + px[k + 2] * 0.11) / 255;
      const r = (1 - lum) * S2 * 0.62; if (r < 0.25) continue;
      ctx.beginPath(); ctx.arc(x * S2 + S2 / 2, y * S2 + S2 / 2, r, 0, 6.283); ctx.fill();
    }
  }
  const CRITICS = ['Odile Fontenot', 'Remy Guidry', 'Sal Pecoraro', 'Nadine Thibodeaux', 'Earl Batiste-Moreau'];
  const ADS = [
    ['Pawn & Pick', 'Guitars, horns, one accordion. Cash for your gear, no questions. Magazine St.'],
    ['Mama Dee\'s', 'Red beans every day of the week. Musicians eat for half before 4 PM.'],
    ['Room for Rent', 'Mid-City. Window unit works. Roommate plays tuba, but quietly.'],
    ['Lessons', 'Learn scales from a man who opened for somebody once. $10 a half hour.'],
    ['Lucky Pelican', 'Scratch-offs sold here. Somebody has to win. Probably not you.'],
    ['Van for Sale', 'Runs great. Smells like fries. AC works on the driver side only.'],
    ['Second-Line Rentals', 'Tubas, snare drums and umbrellas by the day.'],
  ];
  function paperModal() {
    if (document.querySelector('.modal.paper')) return;
    const P = S.paper; if (!P) return;
    const arrow = n => n > 0 ? `▲${n}` : n < 0 ? `▼${-n}` : '—';
    const h = hash(P.headline + P.day);
    const critic = CRITICS[h % CRITICS.length];
    const stars = Math.round(P.score10) / 2;
    const starTxt = '★'.repeat(Math.floor(stars)) + (stars % 1 ? '½' : '') + '☆'.repeat(5 - Math.ceil(stars));
    const chart = (rows, rank, total, youFame = S.fame) => `<table class="chart">${rows.map(x => `<tr class="${x.you ? 'you' : ''}"><td class="rk">${x.rank}</td><td class="nm"><span>${esc(x.name)}</span><i></i></td><td class="fm">${x.fame.toLocaleString()}</td></tr>`).join('')}
      ${rank > rows.length ? `<tr><td></td><td class="nm" style="color:var(--faded)"><span>· · ·</span></td><td></td></tr><tr class="you"><td class="rk">${rank}</td><td class="nm"><span>${esc(S.bandName || S.name)}</span><i></i></td><td class="fm">${Math.round(youFame).toLocaleString()}</td></tr>` : ''}</table>`;
    const deck = P.score10 >= 7 ? 'A night the regulars will be talking about' : P.score10 >= 5 ? 'Some good moments, some to forget' : 'There is work to do';
    const wanted = !S.band.some(b => b.instrument === 'Drums') && S.instrument !== 'Drums' ? [`Drummer Wanted`, `${S.bandName || S.name} seeks steady hands. Must own sticks. Apply at the back bar.`] : null;
    const ads = [wanted || ADS[h % ADS.length], ADS[(h >>> 3) % ADS.length === h % ADS.length ? (h + 1) % ADS.length : (h >>> 3) % ADS.length]];
    const m = document.createElement('div'); m.className = 'modal paper';
    m.innerHTML = `<div class="np">
      <div class="ears"><div class="ear">Late<br>City Edition</div><div class="ear">Weather: hot,<br>${P.day % 3 ? 'muggy' : 'rain likely'}</div></div>
      <div class="mast">The Daily Riff</div>
      <div class="dateline"><span>Vol. I · No. ${P.day}</span><span>New Orleans, La.</span><span>Day ${P.day}</span><span>50¢</span></div>
      <div class="kicker">Last night's show · ${esc(P.city)}</div>
      <div class="head">${esc(P.headline)}</div>
      <p class="deck">${deck}; ${P.crowd.toLocaleString()} turned out.</p>
      <div class="byline">By ${esc(critic)}, music critic</div>
      <figure><canvas id="npPhoto"></canvas><figcaption>${esc(S.bandName || S.name)} on stage last night. Staff photo.</figcaption></figure>
      <div class="cols">
        <p>${esc(P.review)}</p>
        <div class="rating">THE RIFF RATING<b>${P.score10}<span style="font-size:15px">/10</span></b><div class="st">${starTxt}</div></div>
        <p>${esc(P.cap ? `The room held ${P.crowd.toLocaleString()} of a possible ${P.cap.toLocaleString()}${P.crowd / P.cap > 0.9 ? ', and it was shoulder to shoulder' : P.crowd / P.cap < 0.35 ? ', and you could hear the ice machine between songs' : ''}.` : '')} ${esc(P.good.length ? 'Read on for what worked.' : 'Little worked.')} ${esc(P.bad.length ? 'And for what did not.' : '')}</p>
      </div>
      <div class="gb"><div><h5>The good</h5>${(P.good || []).map(t => `<p>+ ${esc(t)}</p>`).join('') || '<p>Not much to report.</p>'}</div>
        <div><h5>The bad</h5>${(P.bad || []).map(t => `<p>− ${esc(t)}</p>`).join('') || '<p>A clean night.</p>'}</div></div>
      <div class="sect">The Charts</div>
      <div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px">
        <div><div class="kicker" style="margin-bottom:2px">National top 10</div>${chart(P.us, P.usRank, P.usTotal)}
          <p style="font-size:11px;margin:3px 0 0;color:var(--faded)">You: #${P.usRank} of ${P.usTotal} (${arrow(P.usMove)})</p></div>
        <div><div class="kicker" style="margin-bottom:2px">New Orleans top 5</div>${chart(P.nola, P.nolaRank, P.nolaTotal || P.nola.length)}
          <p style="font-size:11px;margin:3px 0 0;color:var(--faded)">You: #${P.nolaRank} (${arrow(P.nolaMove)})</p></div>
        ${P.intl ? `<div><div class="kicker" style="margin-bottom:2px">Europe top 5</div>${chart(P.intl.eu, P.intl.euRank, 0, S.fameEU || 0)}
          <p style="font-size:11px;margin:3px 0 0;color:var(--faded)">You: #${P.intl.euRank} in Europe (${arrow(P.intl.euMove)})</p></div>
        <div><div class="kicker" style="margin-bottom:2px">World top 5</div>${chart(P.intl.world, P.intl.worldRank, 0, S.fame + (S.fameEU || 0))}
          <p style="font-size:11px;margin:3px 0 0;color:var(--faded)">You: #${P.intl.worldRank} in the world (${arrow(P.intl.worldMove)})</p></div>` : ''}
      </div>
      ${P.feud ? `<div class="sect">Feud Watch</div><p style="font-size:14px;font-style:italic;margin:0 0 4px">“${esc(P.feud.quote)}”</p><p style="font-size:12px;margin:0;color:var(--faded)">— ${esc(P.feud.name)}, who ${P.feud.ahead ? 'are ahead of you on the charts this week' : 'are chasing you on the charts this week'}.</p>` : ''}
      ${P.singles && P.singles.length ? `<div class="sect">Singles chart</div><table class="chart">${P.singles.map(e => `<tr class="${e.you ? 'you' : ''}"><td class="rk">${e.rank}</td><td class="nm"><span>"${esc(e.title)}" · ${esc(e.artist)}</span><i></i></td><td class="fm"></td></tr>`).join('')}</table>` : ''}
      <div class="sect" style="font-size:12px">Classifieds</div>
      <div class="ads">${ads.map(([t, b]) => `<div class="ad"><b>${esc(t)}</b>${esc(b)}</div>`).join('')}</div>
      <button class="fold">Fold the paper</button></div>`;
    document.body.appendChild(m);
    try { pressPhoto(m.querySelector('#npPhoto')); } catch (e) {}
    m.querySelector('.fold').onclick = () => { m.remove(); if (S.paperUnread) act('readPaper'); else A.sfx('tap'); };
  }

  function confirmJoin(id) {
    const o = S.bandOffers.find(x => x.id === id); if (!o) return;
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="card"><h3>Join ${esc(o.name)}?</h3><p>${S.band.length ? `${esc(S.band.map(b => b.name).join(', '))} stay behind as ${esc(S.bandName || 'your old band')}.` : ''} You'll play ${esc(o.genre)} with new bandmates, so every song needs band rehearsal again.</p>
      <div class="grid" style="padding:0"><button id="jNo">Stay put</button><button class="hot" id="jYes">Join them</button></div></div>`;
    document.body.appendChild(m);
    m.querySelector('#jNo').onclick = () => { A.sfx('tap'); m.remove(); };
    m.querySelector('#jYes').onclick = () => { m.remove(); act('joinBand', id); };
  }

  function labelBox() {
    if (S.label) return `<div class="card" style="border-color:var(--lamp)"><div class="row"><b>🖋️ Signed to ${esc(S.label.name)}</b></div>
      <p class="meter" style="margin:6px 0 0">They pay for your albums. You get $${S.label.perRecord} per record sold each week, and $${S.label.showCut} per record you sell at shows. ${S.recordsSold.toLocaleString()} records sold so far.</p></div>`;
    const offers = S.labelOffers || [];
    if (!offers.length) return `<div class="card meter">No record deal yet. Labels start calling once you play to 250+ people in one night (your best so far: ${S.bestCrowd}).</div>`;
    return offers.map(o => `<div class="card" style="border-color:var(--lamp)"><div class="row"><b>📞 ${esc(o.name)}</b><span class="tag">$${o.advance.toLocaleString()} advance</span></div>
      <p class="meter" style="margin:6px 0">${esc(o.desc)} They pay for your albums, $${o.perRecord} per record sold each week, and $${o.showCut} per record you sell at shows.</p>
      ${btn('signLabel', 'Sign the deal', null, { arg: o.id, cls: 'gold', off: S.gameOver })}</div>`).join('');
  }
  function albumCard() {
    const fresh = S.songs.filter(x => !x.recorded).length, cost = S.label ? 0 : D.albumCost(S.albums.length);
    const sub = fresh < 5 ? `Needs 5 unrecorded songs (you have ${fresh})` : S.slot !== 0 ? 'Takes a whole day: book it in the morning' : S.label ? `Free: ${S.label.name} pays · uses the whole day` : `${money(cost)} · uses the whole day`;
    return `<h2>Albums · ${S.albums.length}</h2><div class="list">
      ${labelBox()}
      ${S.albums.map(a => `<div class="card row"><span><b>#${a.n} ${esc(a.title)}</b>${a.label ? `<br><span class="meter">${esc(a.label)}</span>` : ''}</span><span class="meter">${a.rating}★ · ${a.label ? 'paid weekly' : `$${Math.round(a.royalty)}/day`}</span></div>`).join('')}
      ${btn('record', 'Record an album', sub, { cls: 'gold', off: fresh < 5 || S.slot !== 0 || S.money < cost || S.gameOver })}
      <p class="muted">Albums give fame right away, then royalties every morning that slowly fade.</p></div>`;
  }

  function shopTab() {
    const gear = slot => D.GEAR.filter(g => g.slot === slot && g.tier > 1).map(g => {
      const own = S.gear[slot] >= g.tier;
      return `<div class="card"><div class="row"><b>${esc(g.name)}</b><span class="stars">${stars(g.stars)}</span></div>
        <p class="meter" style="margin:4px 0 8px">${esc(g.desc)}</p>
        ${btn('buy', own ? 'Owned' : `Buy · ${money(g.price)}`, null, { arg: g.id, off: own || S.money < g.price || S.gameOver })}</div>`;
    }).join('');
    return `<h2>Corner store</h2><div class="list">${D.GROCERIES.map(f => `
      <div class="card"><div class="row"><b>${esc(f.name)}</b><span class="tag">${money(f.price)}</span></div>
      <p class="meter" style="margin:4px 0 8px">${esc(f.desc)}</p>
      ${btn('buy', 'Buy', null, { arg: f.id, off: S.money < f.price || S.gameOver })}</div>`).join('')}</div>
      <h2>Music shop · ${esc(S.instrument)}</h2><div class="list">${gear('instrument')}</div>
      <h2>Amps</h2><div class="list">${gear('amp')}</div>
      <h2>Big purchases</h2><div class="list">
        <div class="card"><div class="row"><b>Tour van</b><span class="tag">${money(D.VAN.price)}</span></div>
        <p class="meter" style="margin:4px 0 8px">${esc(D.VAN.desc)}</p>
        ${btn('buy', S.van ? 'Owned' : 'Buy the van', null, { arg: 'van', off: S.van || S.money < D.VAN.price || S.gameOver })}</div>
        ${(() => { const c = D.billboardCost(S.billboards); return `<div class="card"><div class="row"><b>Billboard ad</b><span class="tag">${money(c)}</span></div>
        <p class="meter" style="margin:4px 0 8px">Buys about ${Math.round(c / 60)} fame. Each one costs 40% more than the last. You've bought ${S.billboards}.</p>
        ${btn('billboard', 'Rent a billboard', null, { off: S.money < c || S.gameOver })}</div>`; })()}
      </div>
      <h2>Places to live</h2><div class="list">${D.HOMES.map(h => `<div class="card"><div class="row"><b>${esc(h.name)}</b><span class="tag">${money(h.rent)}/wk</span></div>
        <p class="meter" style="margin:4px 0 4px">${esc(h.desc)}</p>
        <p class="meter" style="margin:0 0 8px">${h.hygieneOnSleep ? 'Wake up clean. ' : ''}${h.insp ? `+${h.insp} inspiration a day. ` : ''}${h.rehearseBonus > 1 ? `Rehearsals ${Math.round((h.rehearseBonus - 1) * 100)}% better at home.` : ''}</p>
        ${btn('move', S.home === h.id ? 'You live here' : `Move in · ${money(h.fee)}`, null, { arg: h.id, off: S.home === h.id || S.money < h.fee || S.gameOver })}</div>`).join('')}</div>`;
  }

  let plan = { region: 'us', type: 'bars', shows: 5, opener: '' };
  function tourPlanner() {
    if (S.tour) return '';
    if (S.fame < 30) return `<h2>Your own tour</h2><div class="list"><div class="card meter">Once you have about 30 fame you can book your own headline tour of bars, then clubs, theaters, outdoor amphitheaters, arenas, stadiums and touring festivals.</div></div>`;
    const eu = plan.region === 'eu', f = eu ? Math.max(S.fameEU || 0, S.fame * 0.3) : S.fame;
    const types = D.HEADLINE_TYPES.map(t => { const ok = f >= t.minFame * 0.5; return `<button data-ptype="${t.id}" ${ok ? '' : 'disabled'} style="${plan.type === t.id ? 'border-color:var(--neon);color:var(--neon)' : ''}">${t.name}<small>${ok ? `up to ${t.cap.toLocaleString()} · best at ${t.minFame}+ fame` : `needs ${Math.ceil(t.minFame * 0.5)} fame`}</small></button>`; }).join('');
    if (!D.HEADLINE_TYPES.some(t => t.id === plan.type && f >= t.minFame * 0.5)) plan.type = 'bars';
    const t = D.HEADLINE_TYPES.find(x => x.id === plan.type);
    const est = E.estimateHeadline(S, plan.type, plan.opener, plan.region);
    const openers = S.openerOptions || [];
    const travel = eu && city().region !== 'eu' ? D.EUROPE_FLIGHT : t.gas;
    const why = S.restUntil > S.day ? `Resting ${S.restUntil - S.day} more days` : t.van && !S.van ? 'Needs a van (Shop)' : !S.songs.length ? 'Write songs first' : S.slot !== 0 ? 'Tours leave in the morning' : S.money < travel + t.prod ? `Need $${(travel + t.prod).toLocaleString()} up front` : '';
    return `<h2>Your own tour</h2><div class="list"><div class="card">
      ${S.hallOfFame ? `<div class="pills" style="margin-bottom:8px">${['us', 'eu'].map(r => `<button data-preg="${r}" style="${plan.region === r ? 'border-color:var(--neon);color:var(--neon)' : ''}">${r === 'us' ? 'United States' : 'Europe'}</button>`).join('')}</div>` : ''}
      <div class="meter" style="margin-bottom:4px">Venues</div><div class="grid" style="padding:0">${types}</div>
      <div class="meter" style="margin:10px 0 4px">Shows</div><div class="pills">${D.TOUR_LENGTHS.map(n => `<button data-pshows="${n}" style="${plan.shows === n ? 'border-color:var(--neon);color:var(--neon)' : ''}">${n}</button>`).join('')}</div>
      ${t.festival ? '<p class="meter" style="margin:10px 0 0">Festivals pay you a flat fee per show. No production costs and no opener.</p>' : `<div class="meter" style="margin:10px 0 4px">Opening band</div><div class="list" style="padding:0">
        <button data-popener="" style="${!plan.opener ? 'border-color:var(--neon);color:var(--neon)' : ''}">No opener<small>Save the fee</small></button>
        ${openers.map(o => `<button data-popener="${esc(o.name)}" style="${plan.opener === o.name ? 'border-color:var(--neon);color:var(--neon)' : ''}">${esc(o.name)}<small>${esc(o.genre)} · ${o.fame} fame · $${Math.round(t.cap * 0.4 + o.fame * 2).toLocaleString()}/show · +${Math.round((E.openerBoost(S, o) - 1) * 100)}% crowd</small></button>`).join('') || '<p class="meter">No smaller bands available to open right now. More appear each week.</p>'}</div>`}
      <div class="card" style="margin-top:10px;background:#1f1830">
        <div class="row meter"><span>Expected crowd</span><b style="color:var(--ink)">${est.crowd.toLocaleString()} / ${t.cap.toLocaleString()}</b></div>
        <div class="row meter"><span>Ticket money per show</span><b style="color:var(--ink)">$${est.gross.toLocaleString()}</b></div>
        <div class="row meter"><span>Production, opener, travel</span><b style="color:var(--ink)">−$${est.costs.toLocaleString()}</b></div>
        <div class="row"><span>About per show</span><b style="color:${est.net >= 0 ? 'var(--moss)' : 'var(--bad)'}">${est.net >= 0 ? '+' : '−'}$${Math.abs(est.net).toLocaleString()}</b></div>
        <p class="muted" style="margin:6px 0 0">A guess for a decent show, before the band's split, merch and the engineer's tip. Big rooms you can't fill lose money.${eu && city().region !== 'eu' ? ` Flights to Europe: $${D.EUROPE_FLIGHT}.` : ''}</p></div>
      <button id="bookTour" class="gold" style="width:100%;text-align:center;margin-top:10px" ${why || S.gameOver ? 'disabled' : ''}>${why || `Book ${plan.shows} ${t.name.toLowerCase()} shows`}</button>
      </div></div>`;
  }
  function bindPlanner() {
    document.querySelectorAll('[data-ptype]').forEach(b => b.onclick = () => { A.sfx('tap'); plan.type = b.dataset.ptype; if (plan.type === 'festival') plan.opener = ''; render(); });
    document.querySelectorAll('[data-pshows]').forEach(b => b.onclick = () => { A.sfx('tap'); plan.shows = +b.dataset.pshows; render(); });
    document.querySelectorAll('[data-popener]').forEach(b => b.onclick = () => { A.sfx('tap'); plan.opener = b.dataset.popener; render(); });
    document.querySelectorAll('[data-preg]').forEach(b => b.onclick = () => { A.sfx('tap'); plan.region = b.dataset.preg; render(); });
    const bt = $('bookTour'); if (bt) bt.onclick = () => act('planTour', JSON.stringify(plan));
  }
  function tourOffers() {
    if (S.tour) return `<h2>On tour</h2><div class="list"><div class="card meter">You're opening for ${esc(S.tour.headliner)}. The tour picks your next city.</div></div>`;
    const offers = S.tourOffers || [];
    if (!offers.length) return `<h2>Opening-act tours</h2><div class="list"><div class="card meter">Headliners start calling once you reach about 30 fame. New offers come in each week.</div></div>`;
    const matchWord = m => m >= 1 ? 'Same genre: their fans will love you' : m >= 0.8 ? 'Close enough: fans should warm up' : 'Tough crowd for your sound';
    return `<h2>Opening-act tours</h2><div class="list">${offers.map(o => {
      const cut = Math.round(o.pay / (1 + S.band.length)), m = D.GENRE_MATCH[o.genre][S.genre];
      const rentWeeks = Math.floor((((S.day - 1) % 7) + o.days) / 7);
      const net = cut * o.days - o.gas * o.days - rentWeeks * E.home(S).rent;
      const why = S.fame < o.minFame ? `Needs ${o.minFame} fame` : !S.van ? 'Needs a van (Shop)' : S.slot !== 0 ? 'Tours leave in the morning' : S.money < o.gas ? `Need $${o.gas} for gas` : '';
      return `<div class="card"><div class="row"><b>${esc(o.headliner)}</b><span class="tag">${esc(o.genre)}</span></div>
        <p class="meter" style="margin:6px 0 2px">${o.days} shows in ${o.venue.toLowerCase()}s · ${o.route.map(id => esc(D.CITIES.find(c => c.id === id).name)).join(' → ')}</p>
        <p class="meter" style="margin:0 0 2px">Pay $${cut}/show (your cut) · your gas share $${o.gas}/day · ${matchWord(m)}</p>
        <p class="meter" style="margin:0 0 8px">After gas${rentWeeks ? ' and rent' : ''}, about ${net >= 0 ? '+' : '−'}$${Math.abs(net).toLocaleString()} before food. No day job while you're gone.</p>
        ${btn('tourAccept', why || 'Join the tour', null, { arg: o.id, cls: why ? '' : 'gold', off: !!why || S.gameOver })}</div>`;
    }).join('')}</div>`;
  }

  function cityTab() {
    const c = city(), night = S.slot === 2, off = S.gameOver;
    const fitWord = f => f >= 1.25 ? 'loves' : f >= 1.1 ? 'likes' : f >= 0.95 ? 'is fine with' : 'is cold on';
    const venues = E.venuesHere(S).map(v => `<div class="card"><div class="row"><b>${esc(v.name)}</b><span class="tag">${v.size} · ${v.cap.toLocaleString()}</span></div>
      ${btn('gig', v.minFame > S.fame ? `Needs ${v.minFame} fame` : night ? 'Play tonight' : 'Gigs at night', null,
        { arg: v.id, cls: night && v.minFame <= S.fame ? 'hot' : '', off: off || !night || v.minFame > S.fame || !S.songs.length || S.energy < 4 || !!S.tour })}</div>`).join('');
    const trips = D.CITIES.filter(x => x.id !== c.id).map(x => {
      const cost = E.travelCost(S, x);
      const locked = x.fameReq > S.fame;
      return btn('travel', `${x.name}`, locked ? `Unlocks at ${x.fameReq} fame` : `${money(cost)} · ${fitWord(x.fit[S.genre])} ${S.genre}`,
        { arg: x.id, off: off || locked || S.slot > 2 || S.money < cost || S.energy < 1 || !!S.tour });
    }).join('');
    return `<h2>${esc(c.name)}</h2><div class="list">${S.nemesis ? `<div class="card meter" style="border-color:var(--bad)">⚔️ Nemesis: ${esc(S.nemesis.name)} is playing ${esc((D.CITIES.find(x => x.id === S.nemesis.city) || {}).name || '')} this week${S.nemesis.city === S.city ? '. Shows here draw smaller crowds until they leave.' : '.'}</div>` : ''}<div class="card meter">The crowd here ${fitWord(c.fit[S.genre])} ${esc(S.genre)}. Tickets ${money(c.ticket)}.
      ${c.id !== 'nola' ? 'Rent back home is still due every 7 days.' : 'Home sweet cramped home.'}</div>
      ${!S.songs.length ? '<div class="card">Write at least one song before you can book a gig.</div>' : ''}${venues}</div>
      ${S.retired ? '' : tourPlanner()}
      ${S.retired ? '' : tourOffers()}
      <h2>Hit the road</h2><div class="grid">${trips}</div>`;
  }

  // ---------- events ----------
  function eventModal() {
    if (document.querySelector('.modal.ev')) return;
    const m = document.createElement('div'); m.className = 'modal ev';
    m.innerHTML = `<div class="card"><h3>Something happened</h3><p>${esc(S.event.text)}</p>
      <div class="grid" style="padding:0">${S.event.choices.map((c, i) => `<button data-i="${i}" class="${i ? '' : 'gold'}" style="text-align:center">${esc(c)}</button>`).join('')}</div></div>`;
    document.body.appendChild(m);
    m.querySelectorAll('button').forEach(b => b.onclick = () => { m.remove(); act('choose', b.dataset.i); });
  }

  // ---------- day jobs ----------
  function jobPicker() {
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="card"><h3>Pick up a shift</h3><p class="meter">Play a short job for half to 1.4× pay, or just clock in. One shift a day.</p>
      <div class="list" style="padding:0">
        <button data-j="quick">Quick shift<small>Normal pay, no game</small></button>
        ${D.JOBS.map(j => `<button data-j="${j.id}" class="gold">${j.name}<small>${esc(j.desc)}</small></button>`).join('')}
        <button data-j="x" style="text-align:center">Cancel</button></div></div>`;
    document.body.appendChild(m);
    m.querySelectorAll('button').forEach(b => b.onclick = () => {
      m.remove(); const j = b.dataset.j;
      if (j === 'quick') act('work');
      else {
        A.sfx('tap'); // starting a game or cancelling makes no sound of its own
        if (j === 'bar') barRush(p => act('work', p));
        else if (j === 'records') recordSort(p => act('work', p));
        else if (j === 'barista') barista(p => act('work', p));
      }
    });
  }

  function gameShell(title, hint) {
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="card" style="padding:8px"><div class="row" style="padding:2px 4px 6px"><b style="color:var(--lamp)">${title}</b><span class="meter" id="mgInfo"></span></div>
      <div id="mg" style="position:relative;height:360px;background:#0c0814;border:3px solid var(--edge);overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none"></div>
      <p class="meter" style="margin:6px 4px 0">${hint}</p></div>`;
    document.body.appendChild(m); A.music('Work');
    return { m, box: m.querySelector('#mg'), info: m.querySelector('#mgInfo') };
  }
  function finish(m, label, perf, cb) {
    const pct = Math.round((0.5 + perf * 0.9) * 100);
    m.querySelector('.card').innerHTML = `<h3>Shift over</h3><p>${label}</p><p class="meter">Pay: ${pct}% of a normal shift.</p>
      <button class="gold" style="width:100%;text-align:center">Collect pay</button>`;
    A.sfx(perf > 0.6 ? 'fame' : 'tap');
    m.querySelector('button').onclick = () => { m.remove(); A.music(S.genre); cb(perf); };
  }

  function barRush(cb) {
    const { m, box, info } = gameShell('Bar Rush', 'Tap each glass before it hits the floor. Spilled ones come out of your tips.');
    let caught = 0, dropped = 0, t0 = performance.now(), last = 0, live = [], over = false;
    const H = 360, DUR = 10000;
    function spawn() {
      const g = document.createElement('div');
      const w = box.clientWidth;
      g.style.cssText = `position:absolute;width:44px;height:52px;left:${Math.random() * (w - 48)}px;top:-56px;display:flex;align-items:flex-end;justify-content:center`;
      g.innerHTML = '<div style="width:26px;height:36px;background:linear-gradient(#fff6 0 18%,#ffb648 18%);border:3px solid #f3ecdc;border-top:0;border-radius:0 0 5px 5px"></div>';
      const o = { el: g, y: -56, v: 0.11 + Math.random() * 0.05 + (performance.now() - t0) / DUR * 0.12 };
      g.addEventListener('pointerdown', e => { e.preventDefault(); if (over || o.done) return; o.done = true; caught++; A.sfx('ding'); g.style.transform = 'scale(1.3)'; g.style.opacity = '0'; setTimeout(() => g.remove(), 120); });
      box.appendChild(g); live.push(o);
    }
    function tick(now) {
      const el = now - t0, dt = Math.min(50, now - (last || now)); last = now;
      if (el < DUR && now - (tick.sp || 0) > Math.max(330, 650 - el / 25)) { spawn(); tick.sp = now; }
      for (const o of live) if (!o.done) { o.y += o.v * dt; o.el.style.top = o.y + 'px'; if (o.y > H - 50) { o.done = true; dropped++; A.sfx('splash'); o.el.style.filter = 'grayscale(1)'; o.el.style.opacity = '.4'; } }
      info.textContent = `${Math.max(0, Math.ceil((DUR - el) / 1000))}s · ${caught} caught · ${dropped} spilled`;
      if (el < DUR + 1500 && live.some(o => !o.done) || el < DUR) return requestAnimationFrame(tick);
      over = true; const total = caught + dropped; const perf = total ? caught / total : 0;
      finish(m, `${caught} caught, ${dropped} spilled.`, perf, cb);
    }
    requestAnimationFrame(tick);
  }

  function recordSort(cb) {
    const { m, box, info } = gameShell('Record Store Sort', 'Tap the bin that matches the record. Wrong bins cost you.');
    const G = D.GENRES, colors = ['#ff4f8b', '#5fd39a', '#7fb4ff', '#ffb648', '#c88bff'];
    let right = 0, wrong = 0, cur = 0, t0 = performance.now(), done = false; const DUR = 12000;
    box.innerHTML = `<div id="rec" style="position:absolute;left:50%;top:40px;transform:translateX(-50%);width:150px;height:150px;border-radius:50%;
      background:radial-gradient(circle,#0c0814 0 10%,var(--c) 10% 28%,#111 28% 100%);border:3px solid #333;display:flex;align-items:flex-end;justify-content:center"></div>
      <div id="lbl" style="position:absolute;top:198px;width:100%;text-align:center;font-size:22px;font-weight:700"></div>
      <div style="position:absolute;bottom:8px;left:6px;right:6px;display:grid;grid-template-columns:repeat(5,1fr);gap:4px">
      ${G.map((g, i) => `<button data-g="${i}" style="min-height:64px;padding:4px 2px;text-align:center;font-size:12px;border-color:${colors[i]}">${g}</button>`).join('')}</div>`;
    const rec = box.querySelector('#rec'), lbl = box.querySelector('#lbl');
    function next() { cur = Math.floor(Math.random() * G.length); rec.style.setProperty('--c', colors[Math.floor(Math.random() * 5)]); lbl.textContent = G[cur]; }
    box.querySelectorAll('[data-g]').forEach(b => b.addEventListener('pointerdown', e => {
      e.preventDefault(); if (done) return;
      if (+b.dataset.g === cur) { right++; A.sfx('ding'); lbl.style.color = 'var(--moss)'; } else { wrong++; A.sfx('bad'); lbl.style.color = 'var(--bad)'; }
      setTimeout(() => lbl.style.color = '', 120); next();
    }));
    next();
    (function tick(now) {
      const el = now - t0;
      info.textContent = `${Math.max(0, Math.ceil((DUR - el) / 1000))}s · ${right} filed · ${wrong} wrong`;
      if (el < DUR) return requestAnimationFrame(tick);
      done = true; const perf = Math.max(0, Math.min(1, (right - wrong * 2) / 16));
      finish(m, `${right} filed, ${wrong} in the wrong bin.`, perf, cb);
    })(t0);
  }

  function barista(cb) {
    const { m, box, info } = gameShell('Barista', 'Add ingredients in the order shown. A wrong one dumps the cup. Customers leave if you take too long.');
    const DUR = 25000, names = ['Ms. Dot', 'A tourist', 'Deacon', 'Night nurse', 'Streetcar driver', 'Your landlord', 'A drummer', 'Two-Strings', 'A lawyer', 'Mardi Gras float guy'];
    let served = 0, dumped = 0, walked = 0, order, step, waitT, t0 = performance.now(), done = false;
    box.innerHTML = `<div style="padding:10px 10px 0">
        <div id="who" class="meter"></div><div id="say" style="font-size:20px;font-weight:700;margin:2px 0 6px"></div>
        <div style="height:8px;background:#2a2140;border:2px solid var(--edge)"><b id="pat" style="display:block;height:100%;background:var(--moss)"></b></div>
        <div id="rec" style="display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 0;min-height:30px"></div>
        <div id="cup" style="margin:10px auto 0;width:70px;height:64px;border:3px solid #f3ecdc;border-top:0;border-radius:0 0 14px 14px;display:flex;flex-direction:column-reverse;overflow:hidden"></div>
      </div>
      <div style="position:absolute;left:6px;right:6px;bottom:6px;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px">
        ${D.INGREDIENTS.map(g => `<button data-ing="${g}" style="min-height:52px;padding:2px 1px;text-align:center;font-size:10.5px;line-height:1.15;letter-spacing:-.03em;overflow-wrap:anywhere">${g}</button>`).join('')}</div>`;
    const $b = sel => box.querySelector(sel);
    const COL = { Espresso: '#3b2416', Chicory: '#4a2c1a', 'Cold brew': '#2a1a10', 'Hot water': '#7fb4ff55', 'Steamed milk': '#efe2c8', 'Cold milk': '#f6f1e7', Foam: '#fffaf0', Ice: '#bfe6ff', Chocolate: '#5a2e1a', Caramel: '#c98a3c' };
    function newOrder() {
      order = D.DRINKS[Math.floor(Math.random() * D.DRINKS.length)]; step = 0;
      const el = performance.now() - t0; waitT = { start: performance.now(), len: Math.max(4200, 8000 - el / 8) };
      $b('#who').textContent = names[Math.floor(Math.random() * names.length)] + ' says:';
      $b('#say').textContent = `"${order.name}, please."`; $b('#cup').innerHTML = ''; drawRecipe();
    }
    function drawRecipe() {
      $b('#rec').innerHTML = order.recipe.map((g, i) => `<span class="tag" style="font-size:13px;padding:4px 8px;${i < step ? 'color:var(--moss);border-color:var(--moss)' : i === step ? 'color:var(--ink);border-color:var(--lamp)' : ''}">${i < step ? '✓ ' : `${i + 1}. `}${g}</span>`).join('');
    }
    box.querySelectorAll('[data-ing]').forEach(b => b.addEventListener('pointerdown', e => {
      e.preventDefault(); if (done) return;
      const g = b.dataset.ing;
      if (g === order.recipe[step]) {
        step++; A.sfx('pour'); const layer = document.createElement('div'); layer.style.cssText = `height:${60 / order.recipe.length}px;background:${COL[g]}`; $b('#cup').appendChild(layer);
        if (step === order.recipe.length) { served++; A.sfx('cash'); $b('#say').textContent = 'Thanks!'; $b('#say').style.color = 'var(--moss)'; setTimeout(() => { if (!done) { $b('#say').style.color = ''; newOrder(); } }, 250); }
        else drawRecipe();
      } else { dumped++; A.sfx('splash'); step = 0; $b('#cup').innerHTML = ''; $b('#say').style.color = 'var(--bad)'; setTimeout(() => $b('#say').style.color = '', 200); drawRecipe(); }
    }));
    newOrder();
    (function tick(now) {
      const el = now - t0;
      const left = 1 - (now - waitT.start) / waitT.len;
      $b('#pat').style.width = Math.max(0, left * 100) + '%'; $b('#pat').style.background = left < 0.3 ? 'var(--bad)' : 'var(--moss)';
      if (left <= 0 && step < order.recipe.length) { walked++; A.sfx('bad'); newOrder(); }
      info.textContent = `${Math.max(0, Math.ceil((DUR - el) / 1000))}s · ${served} served`;
      if (el < DUR) return requestAnimationFrame(tick);
      done = true; const perf = Math.max(0, Math.min(1, (served - dumped * 0.5 - walked * 0.5) / 8));
      finish(m, `${served} drinks served, ${dumped} dumped, ${walked} walked out.`, perf, cb);
    })(t0);
  }

  // ---------- new game ----------
  function startScreen() {
    const fits = g => D.CITIES[0].fit[g] >= 1.15 ? 'NOLA favorite' : D.CITIES[0].fit[g] < 0.9 ? 'tough in NOLA' : '';
    return `<div class="start"><h1>BANDSTAND<br>STAR</h1>
      <p>You just moved to New Orleans with a cheap guitar case and $${D.START_MONEY}. Rent is $${D.RENT} a week. Make it to the Hall of Fame.</p>
      <label for="nm">Stage name</label><input id="nm" maxlength="18" placeholder="e.g. Tanner Lee" value="${esc(setup.name)}">
      <label>You play</label><div class="pills">${D.INSTRUMENTS.map(i => `<button data-ins="${i}" class="${setup.instrument === i ? 'sel' : ''}">${i}</button>`).join('')}</div>
      <label>Genre</label><div class="pills">${D.GENRES.map(g => `<button data-gen="${g}" class="${setup.genre === g ? 'sel' : ''}">${g}<small class="muted" style="display:block">${fits(g)}</small></button>`).join('')}</div>
      <button id="helpStart" style="width:100%;text-align:center;margin-top:22px">How to play</button>
      <button class="hot" id="go" style="width:100%;text-align:center;margin-top:10px;font-size:17px">Start your career</button></div>`;
  }
  function bindStart() {
    const nm = $('nm'); nm.oninput = () => setup.name = nm.value;
    $('helpStart').onclick = () => { A.sfx('tap'); helpModal(); };
    document.querySelectorAll('[data-ins]').forEach(b => b.onclick = () => { A.sfx('tap'); setup.instrument = b.dataset.ins; render(); });
    document.querySelectorAll('[data-gen]').forEach(b => b.onclick = () => { A.sfx('tap'); setup.genre = b.dataset.gen; render(); });
    $('go').onclick = () => {
      A.sfx('tap');
      S = E.newGame(setup.name.trim() || 'Rookie', setup.instrument, setup.genre, (Math.random() * 2 ** 32) >>> 0);
      S.log = ['D1 You land in New Orleans with $400 and a pawnshop instrument.'];
      tab = 'day'; save(); render();
    };
  }

  S = load();
  render();
})();

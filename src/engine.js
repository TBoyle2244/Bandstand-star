// Bandstand Star — game engine. Pure logic, no DOM.
(function (root) {
  const D = (typeof require !== 'undefined') ? require('./data.js') : root.BS_DATA;
  const VERSION = 1;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const r1 = v => Math.round(v * 10) / 10;

  function rng(s) {
    let t = (s.rngState = (s.rngState + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const pick = (s, arr) => arr[Math.floor(rng(s) * arr.length)];
  const city = s => D.CITIES.find(c => c.id === s.city);

  function newGame(name, instrument, genre, seed) {
    const s = {
      v: VERSION, name: name || 'You', instrument: instrument || 'Guitar', genre: D.GENRES.includes(genre) ? genre : 'Rock',
      rngState: (seed ?? Date.now()) >>> 0, day: 1, slot: 0, city: 'nola',
      money: D.START_MONEY, fame: 0, hunger: 8, hygiene: 8, energy: 10,
      stats: {}, gear: { instrument: 1, amp: 1 }, songs: [], band: [], pool: [], nextId: 1,
      evictionWarning: false, gameOver: false, hallOfFame: false, gigs: 0, bestCrowd: 0, log: [],
    };
    s.stats = { creativity: 2 + Math.floor(rng(s) * 2), inspiration: 2 + Math.floor(rng(s) * 2),
      technique: 2 + Math.floor(rng(s) * 3), luck: 1 + Math.floor(rng(s) * 4) };
    refreshPool(s);
    return s;
  }

  function makeRecruit(s, instrument, fameReq) {
    const lvl = 1 + fameReq / 120;
    const stat = () => r1(clamp(lvl + rng(s) * 3, 0, 10));
    return { id: 'r' + (s.nextId++), name: `${pick(s, D.FIRST_NAMES)} "${pick(s, D.NICKS)}"`,
      instrument, fameReq, stats: { creativity: stat(), inspiration: stat(), technique: stat(), luck: stat() } };
  }

  function refreshPool(s) {
    const tier = city(s).tier;
    const base = [0, 40, 200, 600][tier];
    s.pool = [];
    for (let i = 0; i < 6; i++) {
      const req = Math.round(base + i * (base * 0.4 + 15) * rng(s) * (i > 1 ? 1 : 0));
      s.pool.push(makeRecruit(s, pick(s, D.INSTRUMENTS.filter(x => x !== s.instrument)), req));
    }
  }
  const recruitPool = s => s.pool;
  const venuesHere = s => D.VENUES.filter(v => v.city === s.city);
  const gearMult = s => 0.8 + (s.gear.instrument - 1) * 0.06 + (s.gear.amp - 1) * 0.04;

  // Actions that use a time slot, and their energy cost
  const SLOT_COST = { work: 3, write: 3, rehearse: 2, practice: 2, show: 1, gig: 4, travel: 1 };

  function useSlot(s) { s.slot += 1; s.hunger = clamp(s.hunger - 1, 0, 10); s.hygiene = clamp(s.hygiene - 1, 0, 10); }

  function sleep(s, log) {
    s.day += 1; s.slot = 0; s.energy = 10;
    s.hunger = clamp(s.hunger - 2, 0, 10); s.hygiene = clamp(s.hygiene - 1, 0, 10);
    log.push(`Day ${s.day}. You wake up${s.hunger <= 2 ? ' starving' : ''}.`);
    if (s.day % 7 === 1) {
      if (s.money >= D.RENT) {
        s.money -= D.RENT; s.evictionWarning = false;
        log.push(`Rent paid: $${D.RENT}.`);
      } else if (s.evictionWarning) {
        s.gameOver = true;
        log.push('Second missed rent. The landlord changed the locks. Game over.');
      } else {
        s.evictionWarning = true;
        log.push(`Couldn't make rent ($${D.RENT}). Eviction warning! Miss it again and you're out.`);
      }
      refreshPool(s);
    }
  }

  function setlist(s) { return [...s.songs].sort((a, b) => b.quality - a.quality).slice(0, 5); }

  function gig(s, venueId, log) {
    const v = D.VENUES.find(x => x.id === venueId);
    if (!v || v.city !== s.city) return log.push("That venue isn't in this city."), null;
    if (!s.songs.length) return log.push('You need at least one song to play a gig.'), null;
    if (s.fame < v.minFame) return log.push(`${v.name} won't book you until you have ${v.minFame} fame.`), null;
    const c = city(s);
    const set = setlist(s);
    const hasBand = s.band.length > 0;
    let songScore = set.reduce((a, x) => a + x.quality / 5 * 0.55 + x.player / 10 * 0.25 + (hasBand ? x.band / 10 * 0.2 : 0.05), 0) / set.length;
    songScore *= 0.8 + Math.min(set.length, 5) / 5 * 0.2;
    const techs = [s.stats.technique, ...s.band.map(b => b.stats.technique)];
    const tech = techs.reduce((a, b) => a + b, 0) / techs.length;
    const bandMult = Math.min(1.05, 0.75 + 0.1 * s.band.length);
    const needs = s.hunger <= 0 ? 0.6 : 0.85 + s.hunger * 0.015;
    const luck = 0.85 + rng(s) * 0.3 + s.stats.luck * 0.01;
    const score = songScore * c.fit[s.genre] * (0.7 + tech * 0.04) * gearMult(s) * bandMult * needs * luck;
    const draw = clamp(0.3 + s.fame / (v.minFame * 1.5 + 40), 0.1, 1) * clamp(0.6 + score * 0.5, 0.5, 1.1);
    const crowd = Math.max(1, Math.round(Math.min(v.cap, v.cap * draw * (s.hygiene <= 0 ? 0.75 : 1))));
    const gross = Math.round(crowd * c.ticket * v.cut * clamp(score, 0.2, 1.3));
    const pay = Math.round(gross / (1 + s.band.length));
    const fameGain = r1((Math.sqrt(crowd) * 1.1 + crowd * 0.004) * score + 1);
    s.money += pay; s.fame = r1(s.fame + fameGain); s.gigs += 1; s.bestCrowd = Math.max(s.bestCrowd, crowd);
    for (const x of set) x.player = r1(clamp(x.player + 0.3, 0, 10));
    const verdict = score > 1 ? 'They went wild.' : score > 0.7 ? 'Solid show.' : score > 0.45 ? 'Polite applause.' : 'Rough night. The bartender turned the TV back on.';
    log.push(`Gig at ${v.name}: ${crowd} people. ${verdict} Your cut: $${pay}${s.band.length ? ` (split ${s.band.length + 1} ways)` : ''}. +${fameGain} fame.`);
    if (!s.hallOfFame && s.fame >= D.FAME_HALL) { s.hallOfFame = true; log.push('🏆 You made the Hall of Fame!'); }
    return { crowd, score: r1(score * 100) / 100, pay, fameGain };
  }

  function doAction(state, id, arg) {
    const s = JSON.parse(JSON.stringify(state));
    const log = [];
    let result = null;
    const done = () => { s.log = [...log.map(t => `D${s.day} ${t}`), ...s.log].slice(0, 60); return { state: s, log, result }; };
    if (s.gameOver) { log.push('Game over. Start a new career.'); return { state: state, log, result }; }

    if (id === 'sleep') { sleep(s, log); return done(); }
    if (id === 'buy') return buy(s, arg, log), done();
    if (id === 'shower') {
      const cost = s.city === 'nola' ? 0 : 25;
      if (s.money < cost) { log.push("Can't afford a motel shower."); return done(); }
      s.money -= cost; s.hygiene = 10;
      log.push(cost ? 'Motel shower: $25. Worth it.' : 'Cold shower. The water heater is a liar.');
      return done();
    }
    if (id === 'recruit') return recruit(s, arg, log), done();
    if (id === 'fire') {
      const i = s.band.findIndex(b => b.id === arg);
      if (i >= 0) log.push(`${s.band.splice(i, 1)[0].name} left the band.`);
      return done();
    }

    if (!(id in SLOT_COST)) { log.push('Unknown action.'); return done(); }
    if (s.slot > 2) { log.push("It's late. Time to sleep."); return done(); }
    if (s.energy < SLOT_COST[id]) { log.push("You're too tired for that. Sleep or grab a coffee."); return done(); }

    switch (id) {
      case 'work': {
        const pay = Math.round([60, 60, 80][s.slot] * (s.hunger <= 0 ? 0.5 : 1));
        s.money += pay;
        log.push(`${D.SLOTS[s.slot]} shift busing tables: +$${pay}.${s.hunger <= 0 ? ' (Starving, you were useless.)' : ''}`);
        break;
      }
      case 'write': {
        const st = s.stats;
        const raw = st.creativity * 0.25 + st.inspiration * 0.2 + rng(s) * 1.5 + st.luck * 0.05;
        const quality = clamp(Math.round(raw * 2) / 2, 0.5, 5);
        const title = `${pick(s, D.SONG_A)} ${pick(s, D.SONG_B)}`;
        s.songs.push({ id: 's' + (s.nextId++), title, quality, player: 0, band: 0 });
        st.creativity = r1(clamp(st.creativity + 0.15, 0, 10));
        st.inspiration = r1(clamp(st.inspiration - 0.5, 0, 10));
        log.push(`You wrote "${title}" (${quality}★).`);
        break;
      }
      case 'rehearse': {
        const song = s.songs.find(x => x.id === arg);
        if (!song) { log.push('Pick a song to rehearse.'); return done(); }
        song.player = r1(clamp(song.player + 1.5 + s.stats.technique * 0.1, 0, 10));
        if (s.band.length) song.band = r1(clamp(song.band + 1.5, 0, 10));
        log.push(`Rehearsed "${song.title}"${s.band.length ? ' with the band' : ''}.`);
        break;
      }
      case 'practice':
        s.stats.technique = r1(clamp(s.stats.technique + 0.25, 0, 10));
        log.push('Scales in the kitchen. Your technique improves a little.');
        break;
      case 'show': {
        if (s.slot !== 2) { log.push('Shows are at night.'); return done(); }
        const c = city(s);
        if (s.money < c.ticket) { log.push("Can't afford a ticket."); return done(); }
        s.money -= c.ticket;
        s.stats.inspiration = r1(clamp(s.stats.inspiration + 0.8 + rng(s) * 0.6, 0, 10));
        log.push(`Caught a local band for $${c.ticket}. You leave inspired.`);
        break;
      }
      case 'gig': {
        if (s.slot !== 2) { log.push('Gigs happen at night.'); return done(); }
        result = gig(s, arg, log);
        if (!result) return done();
        break;
      }
      case 'travel': {
        const c = D.CITIES.find(x => x.id === arg);
        if (!c || c.id === s.city) { log.push('Pick a different city.'); return done(); }
        if (s.fame < c.fameReq) { log.push(`${c.name} unlocks at ${c.fameReq} fame.`); return done(); }
        const cost = Math.abs(c.travel - city(s).travel) || c.travel || 40;
        if (s.money < cost) { log.push(`Can't afford the $${cost} trip.`); return done(); }
        s.money -= cost; s.city = c.id; refreshPool(s);
        log.push(`Drove to ${c.name} ($${cost} gas and snacks).`);
        break;
      }
    }
    s.energy = clamp(s.energy - SLOT_COST[id], 0, 10);
    useSlot(s);
    if (s.slot > 2) log.push('Night is over. Get some sleep.');
    return done();
  }

  function buy(s, itemId, log) {
    const g = D.GEAR.find(x => x.id === itemId);
    const f = D.GROCERIES.find(x => x.id === itemId);
    const item = g || f;
    if (!item) return log.push('Not for sale.');
    if (s.money < item.price) return log.push(`You can't afford ${item.name}.`);
    if (g) {
      if (s.gear[g.slot] >= g.tier) return log.push('You already have something as good.');
      s.money -= g.price; s.gear[g.slot] = g.tier;
      return log.push(`Bought ${g.name}.`);
    }
    s.money -= f.price;
    if (f.hunger) s.hunger = clamp(s.hunger + f.hunger, 0, 10);
    if (f.energy) s.energy = clamp(s.energy + f.energy, 0, 10);
    if (f.scratch) {
      const roll = rng(s);
      let acc = 0, win = 0;
      for (const [p, pay] of D.SCRATCH_TABLES[f.scratch]) { acc += p * (1 + s.stats.luck * 0.02); if (roll < acc) { win = pay; break; } }
      s.money += win;
      return log.push(win ? `Scratched ${f.name}: won $${win}!` : `Scratched ${f.name}: nothing.`);
    }
    log.push(`Bought ${f.name}.`);
  }

  function recruit(s, id, log) {
    const r = s.pool.find(x => x.id === id);
    if (!r) return log.push("That musician isn't around anymore.");
    if (s.band.length >= D.MAX_BAND) return log.push('Your van only fits four. Let someone go first.');
    if (s.fame < r.fameReq) return log.push(`${r.name} wants a band with ${r.fameReq} fame.`);
    if (s.hygiene <= 0) return log.push(`${r.name} takes one sniff and walks away. Shower first.`);
    s.band.push(r); s.pool = s.pool.filter(x => x.id !== id);
    log.push(`${r.name} (${r.instrument}) joined the band! They take an equal cut of gig pay.`);
  }

  function loadGame(json) {
    try {
      const s = JSON.parse(json);
      if (!s || s.v !== VERSION || !s.stats || !Array.isArray(s.songs) || !Array.isArray(s.band)) return null;
      return s;
    } catch { return null; }
  }

  const API = { newGame, doAction, rng, makeRecruit, recruitPool, venuesHere, gearMult, loadGame, setlist, VERSION };
  if (typeof module !== 'undefined') module.exports = API; else root.BS_ENGINE = API;
})(typeof window !== 'undefined' ? window : globalThis);

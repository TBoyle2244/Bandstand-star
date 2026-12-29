// Bandstand Star — game engine. Pure logic, no DOM.
(function (root) {
  const D = (typeof require !== 'undefined') ? require('./data.js') : root.BS_DATA;
  const VERSION = 1;
  const DEFAULTS = () => ({ home: 'room', van: false, albums: [], billboards: 0, event: null, eventsOn: true,
    setOrder: [], lastCloser: null, workedDay: 0, weeksAtTop: 0, breakout: null, nemesis: null, nextNemesisDay: 0, singles: [], singleChart: [], lastSingleDay: -99, signature: null, awards: [], awardsNight: null, awardsUnseen: false, yearStats: null, staff: {}, formerBands: [], reunionOffer: null, reunion: null, fullTime: false, fameEU: 0, goals: {}, openerOptions: [], born: 1 - 22 * 28, retired: false, retiredDay: 0, legendYear: 0, legendShows: 0, restUntil: 0, lastSongDay: 1, lastAlbumDay: 1, best: {}, shirts: 0, merchUnlocked: false, shirtsSold: 0, label: null, labelOffers: [], recordsSold: 0, rivals: [], lastShow: null, paper: null, paperUnread: false, lastRanks: null, bandName: null, bandOffers: [], lastGigDay: 0, kickedOut: 0, tour: null, tourOffers: [], toursDone: 0, lastPracticeDay: 1, hungryNights: 0, sickOn: true, sickDays: 0, sickDay: 0, buff: null, festivalUntil: 0, stormDay: 0, noBandDay: 0, showerBrokenDay: 0, lastEvent: 0 });
  const home = s => D.HOMES.find(h => h.id === s.home) || D.HOMES[0];
  const royaltyTotal = s => s.albums.reduce((a, x) => a + x.royalty, 0);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const YR = () => D.DAYS_PER_YEAR;
  const ageAt = (s, born) => Math.floor((s.day - born) / YR());
  const age = s => ageAt(s, s.born ?? 1 - D.START_AGE * YR());
  const memberAge = (s, m) => ageAt(s, m.born ?? s.day - 30 * YR());
  const year = s => 1 + Math.floor((s.day - 1) / YR());
  const maxEnergy = s => 10 - Math.max(0, Math.floor((age(s) - 55) / 4));
  const oldestAge = s => Math.max(age(s), ...s.band.map(m => memberAge(s, m)));
  const r1 = v => Math.round(v * 10) / 10;

  function rng(s) {
    let t = (s.rngState = (s.rngState + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const pick = (s, arr) => arr[Math.floor(rng(s) * arr.length)];
  const city = s => D.CITIES.find(c => c.id === s.city);
  const inEU = s => city(s).region === 'eu';
  // Fame earned in Europe mostly counts there; American fame spills over a little. 'global' = albums, billboards.
  function addFame(s, f, where) {
    // the bigger you are, the harder it is to grow: each new fan matters less
    if (f > 0) f = r1(f * 3000 / (3000 + (inEU(s) && where !== 'global' ? (s.fameEU || 0) : s.fame)));
    if (where === 'global') { s.fame = r1(s.fame + f); s.fameEU = r1((s.fameEU || 0) + f * 0.5); }
    else if (inEU(s)) { s.fameEU = r1((s.fameEU || 0) + f); s.fame = r1(s.fame + f * 0.3); }
    else { s.fame = r1(s.fame + f); s.fameEU = r1((s.fameEU || 0) + f * 0.05); }
  }

  function newGame(name, instrument, genre, seed) {
    const s = {
      v: VERSION, name: name || 'You', instrument: instrument || 'Guitar', genre: D.GENRES.includes(genre) ? genre : 'Rock',
      rngState: (seed ?? Date.now()) >>> 0, day: 1, slot: 0, city: 'nola',
      money: D.START_MONEY, fame: 0, hunger: 8, hygiene: 8, energy: 10,
      stats: {}, gear: { instrument: 1, amp: 1 }, songs: [], band: [], pool: [], nextId: 1,
      evictionWarning: false, gameOver: false, hallOfFame: false, gigs: 0, bestCrowd: 0, log: [],
      ...DEFAULTS(),
    };
    s.stats = { creativity: 2 + Math.floor(rng(s) * 2), inspiration: 2 + Math.floor(rng(s) * 2),
      technique: 2 + Math.floor(rng(s) * 3), luck: 1 + Math.floor(rng(s) * 4) };
    s.born = 1 - D.START_AGE * YR();
    makeRivals(s);
    refreshPool(s);
    return s;
  }

  function makeRecruit(s, instrument, fameReq, genre) {
    const lvl = 1 + fameReq / 120;
    const stat = () => r1(clamp(lvl + rng(s) * 3, 0, 10));
    const g = genre || (rng(s) < 0.5 ? s.genre : pick(s, D.GENRES));
    return { id: 'r' + (s.nextId++), name: `${pick(s, D.FIRST_NAMES)} "${pick(s, D.NICKS)}"`,
      instrument, fameReq, mood: 7, genre: g, gear: clamp(1 + Math.floor(fameReq / 300 + rng(s) * 1.6), 1, 5),
      cohesion: g === s.genre ? 4 : 3, born: s.day - Math.floor((19 + rng(s) * 20 + fameReq / 150) * YR()), retireAge: 62 + Math.floor(rng(s) * 7), stats: { creativity: stat(), inspiration: stat(), technique: stat(), luck: stat() } };
  }
  // How well a member's specialty fits the band's genre (1 = same genre)
  const memberFit = (s, m) => D.GENRE_MATCH[s.genre][m.genre || s.genre];
  const memberGearCost = tier => (D.GEAR.find(g => g.slot === 'instrument' && g.tier === tier + 1) || {}).price;
  function growCohesion(s, amt) {
    for (const m of s.band) m.cohesion = r1(clamp((m.cohesion ?? 4) + amt * (memberFit(s, m) >= 1 ? 1 : 0.6), 0, 10));
  }

  function refreshPool(s) {
    const tier = city(s).tier;
    const base = [0, 40, 200, 600][tier];
    s.pool = [];
    for (let i = 0; i < 6; i++) {
      const req = Math.round(base + i * (base * 0.4 + 15) * rng(s) * (i > 1 ? 1 : 0));
      s.pool.push(makeRecruit(s, pick(s, D.INSTRUMENTS.filter(x => x !== s.instrument)), req));
    }
    refreshTours(s);
  }

  // ---- opening-act tours
  function refreshTours(s) {
    s.tourOffers = [];
    const tiers = D.TOUR_TIERS.filter(t => s.fame >= t.minFame * 0.75);
    if (!tiers.length) return;
    const n = 3;
    for (let i = 0; i < n; i++) {
      const t = tiers[Math.max(0, tiers.length - 1 - (i === 2 ? 1 : 0))] || tiers[0];
      const span = (lo, hi) => Math.round(lo + rng(s) * (hi - lo));
      const days = span(...t.days);
      const pool = D.CITIES.filter(c => c.tier >= Math.max(1, t.tier - 1) && c.tier <= t.tier);
      const route = []; let last = null;
      for (let d = 0; d < days; d++) { let c; do { c = pick(s, pool); } while (pool.length > 1 && c.id === last); route.push(c.id); last = c.id; }
      const genre = rng(s) < 0.4 ? s.genre : pick(s, D.GENRES);
      const want = [0, 300, 900, 1800][t.tier];
      const cands = (s.rivals || []).filter(r => r.fame >= want * 0.6 && r.fame <= want * 2.5 && r.name !== s.bandName);
      const star = cands.length ? pick(s, cands) : null;
      s.tourOffers.push({ id: 't' + (s.nextId++), headliner: star ? star.name : `The ${pick(s, D.HEADLINER_A)} ${pick(s, D.HEADLINER_B)}`, genre: star ? star.genre : genre, tier: t.tier,
        minFame: t.minFame, days, route, venue: t.venue, cap: t.cap, pay: span(...t.pay), gas: span(...t.gas) });
    }
  }
  // ---- rival bands and The Daily Riff
  function makeRivals(s) {
    s.rivals = [];
    const used = new Set();
    const name = () => { let n; do { n = `The ${pick(s, D.HEADLINER_A)} ${pick(s, D.HEADLINER_B)}`; } while (used.has(n)); used.add(n); return n; };
    const others = D.CITIES.filter(c => c.id !== 'nola');
    for (let i = 0; i < 20; i++) {
      const fame = Math.round(150 * Math.pow(40, i / 19) * (0.9 + rng(s) * 0.2));
      s.rivals.push({ name: name(), genre: pick(s, D.GENRES), home: rng(s) < 0.12 ? 'nola' : pick(s, others).id, fame, trend: (rng(s) - 0.35) * 0.012 });
    }
    for (let i = 0; i < 7; i++)
      s.rivals.push({ name: name(), genre: pick(s, D.GENRES), home: 'nola', fame: Math.round(5 + rng(s) * rng(s) * 350), trend: (rng(s) - 0.3) * 0.02 });
    for (const r of s.rivals) r.eu = Math.round(r.fame * (0.15 + rng(s) * 0.45));
    addEuroRivals(s, used);
  }
  function addEuroRivals(s, used = new Set(s.rivals.map(r => r.name))) {
    const eu = D.CITIES.filter(c => c.region === 'eu');
    for (let i = 0; i < 12; i++) {
      let n; do { n = `${pick(s, D.EURO_A)} ${pick(s, D.EURO_B)}`; } while (used.has(n)); used.add(n);
      const euF = Math.round(250 * Math.pow(36, i / 11) * (0.9 + rng(s) * 0.2));
      s.rivals.push({ name: n, genre: pick(s, D.GENRES), home: pick(s, eu).id, region: 'eu', eu: euF, fame: Math.round(euF * (0.05 + rng(s) * 0.25)), trend: (rng(s) - 0.35) * 0.01 });
    }
  }
  function evolveRivals(s) {
    for (const r of s.rivals) {
      if (rng(s) < 0.05) r.trend = (rng(s) - 0.4) * (r.fame > 500 ? 0.012 : 0.02);
      // the very biggest acts drift back down over time: nobody stays on top forever
      const top = Math.max(r.fame, r.eu || 0) > 8000 ? -0.004 : 0;
      const g = 1 + r.trend + top + (rng(s) - 0.5) * 0.02;
      r.fame = Math.max(1, r.fame * g); r.eu = Math.max(0, (r.eu || 0) * g);
    }
  }
  const youName = s => s.bandName || s.name;
  function charts(s) {
    const rows = [...s.rivals.map(r => ({ name: r.name, genre: r.genre, home: r.home, us: Math.round(r.fame), eu: Math.round(r.eu || 0), you: false })),
      { name: youName(s), genre: s.genre, home: 'nola', us: Math.round(s.fame), eu: Math.round(s.fameEU || 0), you: true }];
    const by = k => rows.map(x => ({ ...x, fame: k === 'world' ? x.us + x.eu : x[k] })).sort((a, b) => b.fame - a.fame);
    const all = by('us'), eu = by('eu'), world = by('world');
    const nola = all.filter(x => x.home === 'nola');
    const rank = list => list.findIndex(x => x.you) + 1;
    return { us: all, nola, eu, world, usRank: rank(all), nolaRank: rank(nola), euRank: rank(eu), worldRank: rank(world) };
  }
  function checkGoals(s, c, log) {
    s.goals = s.goals || {};
    const g = s.goals, mark = (k, msg) => { if (!g[k]) { g[k] = s.day; log && log.push(msg); } };
    if (s.hallOfFame) g.hof = g.hof || s.day;
    if (c.usRank === 1) mark('us1', '🇺🇸 You are the #1 band in America!');
    if (c.euRank === 1) mark('eu1', '🇪🇺 You are the #1 band in Europe!');
    if (c.worldRank === 1) mark('world1', '🌍 You are the biggest band in the world!');
  }
  const showScore10 = (score, fill) => clamp(Math.round((1 + 9 * clamp((score - 0.15) / 0.95, 0, 1) + (fill - 0.5)) * 2) / 2, 1, 10);
  function writePaper(s) {
    const L = s.lastShow, c = charts(s);
    const prev = s.lastRanks || { us: c.usRank, nola: c.nolaRank };
    const n = L.score10, who = youName(s), whos = who.endsWith('s') ? `${who}'` : `${who}'s`;
    const crowdWord = L.crowd < 20 ? `${L.crowd} brave souls` : `${L.crowd.toLocaleString()} fans`;
    const lines = n >= 9 ? [`${who} didn't just play ${L.venue}. They owned it.`, `Somebody check on the ceiling at ${L.venue}; ${who} nearly took it off.`]
      : n >= 7 ? [`A tight, sweaty set from ${who} had ${crowdWord} singing along by the end.`, `${who} are getting good. Not "almost good." Good.`]
      : n >= 5 ? [`${who} turned in a solid if unspectacular night at ${L.venue}.`, `There were moments. "${L.best}" was one of them. The rest was fine.`]
      : n >= 3 ? [`${who} looked under-rehearsed at ${L.venue}, and ${crowdWord} noticed.`, `Half the room was watching the game on the bar TV during ${whos} set.`]
      : [`We have seen better sound checks than ${whos} entire set at ${L.venue}.`, `${who} played. That is the nicest thing we can say.`];
    const heads = n >= 9 ? 'BRINGS THE HOUSE DOWN' : n >= 7 ? 'WIN OVER THE CROWD' : n >= 5 ? 'PUT IN A DECENT SHIFT' : n >= 3 ? 'STUMBLE THROUGH' : 'BOMB';
    const extra = L.opener ? ` Opening for ${L.opener}, ${L.match >= 1 ? 'they fit right in.' : L.match >= 0.8 ? 'they won over a crowd that came for someone else.' : `they were a strange fit for a ${L.headGenre} crowd.`}`
      : '';
    s.paper = {
      day: s.day, headline: `${who.toUpperCase()} ${heads} AT ${L.venue.toUpperCase()}`,
      feud: s.nemesis ? { name: s.nemesis.name, quote: s.nemesis.quote, ahead: (s.rivals.find(r => r.name === s.nemesis.name) || { fame: 0 }).fame > s.fame } : null,
      singles: (s.singleChart || []).slice(0, 5),
      review: pick(s, lines) + extra, good: L.good || [], bad: L.bad || [], score10: n, city: L.city, crowd: L.crowd, cap: L.cap,
      us: c.us.slice(0, 10).map((x, i) => ({ ...x, rank: i + 1 })), nola: c.nola.slice(0, 5).map((x, i) => ({ ...x, rank: i + 1 })),
      usRank: c.usRank, nolaRank: c.nolaRank, usMove: prev.us - c.usRank, nolaMove: prev.nola - c.nolaRank, usTotal: c.us.length, nolaTotal: c.nola.length,
      intl: s.hallOfFame ? { eu: c.eu.slice(0, 5).map((x, i) => ({ ...x, rank: i + 1 })), world: c.world.slice(0, 5).map((x, i) => ({ ...x, rank: i + 1 })),
        euRank: c.euRank, worldRank: c.worldRank, euMove: (prev.eu || c.euRank) - c.euRank, worldMove: (prev.world || c.worldRank) - c.worldRank } : null,
    };
    s.lastRanks = { us: c.usRank, nola: c.nolaRank, eu: c.euRank, world: c.worldRank };
    ys(s).shows += 1; ys(s).scoreSum += n;
    checkGoals(s, c, s.paperGoalLog = []);
    s.best = s.best || {}; s.best.us = Math.min(s.best.us || 999, c.usRank); s.best.nola = Math.min(s.best.nola || 999, c.nolaRank);
    if (s.band.length) {
      if (n >= 8) moodShift(s, 0.4);
      else if (n <= 2.5) moodShift(s, -0.5);
      if (prev.us - c.usRank <= -5) moodShift(s, -0.3);
    }
    s.paperUnread = true;
  }

  // ---- careers: new music keeps fans, years pass, people age and retire
  function freshnessWeekly(s, log) {
    if (s.fame < 50 || s.retired) return;
    const wSong = (s.day - (s.lastSongDay || 1)) / 7, wAlbum = (s.day - (s.lastAlbumDay || 1)) / 7;
    const stale = Math.min(0.06, Math.max(0, wSong - 3) * 0.01 + (s.fame >= 300 ? Math.max(0, wAlbum - 8) * 0.01 : 0));
    if (stale <= 0) return;
    const loss = r1(s.fame * stale); s.fame = r1(s.fame - loss); if (stale >= 0.03) moodShift(s, -0.3);
    log.push(`📉 Fans want new music. ${wSong > 3 ? `No new songs in ${Math.floor(wSong)} weeks. ` : ''}${s.fame >= 300 && wAlbum > 8 ? `No new album in ${Math.floor(wAlbum)} weeks. ` : ''}Fame -${loss}.`);
  }
  function newYear(s, log) {
    const y = year(s);
    log.push(`🎆 Year ${y} of your career begins. You're ${age(s)}.`);
    if (y >= 2 && s.yearStats) awardsNight(s, y - 1, log);
    s.yearStats = { fame0: s.fame, shows: 0, scoreSum: 0, bestPeak: 99, bestPeakTitle: '', bestAlbum: 0, bestAlbumTitle: '' };
    for (const m of [...s.band]) {
      if (memberAge(s, m) >= (m.retireAge || 65)) {
        s.band = s.band.filter(b => b !== m);
        log.push(`🎩 ${m.name} retired at ${memberAge(s, m)}. Last bow, then off to a quiet porch.`);
      }
    }
    // the charts turn over: a couple of old acts fade out, new young bands break through
    const home = s.rivals.filter(r => r.region !== 'eu').sort((a, b) => a.fame - b.fame);
    for (const r of home.slice(0, 2)) s.rivals = s.rivals.filter(x => x !== r);
    for (let i = 0; i < 2; i++) s.rivals.push({ name: newBandName(s), genre: pick(s, D.GENRES), home: rng(s) < 0.3 ? 'nola' : pick(s, D.CITIES.filter(c => c.region !== 'eu' && c.id !== 'nola')).id,
      fame: Math.round(30 + rng(s) * 200), trend: 0.01 + rng(s) * 0.01, eu: 0 });
    if (!s.retired && (y > D.CAREER_YEARS || age(s) >= D.RETIRE_AGE)) {
      s.retired = true; s.retiredDay = s.day; s.tour = null;
      log.push(`🌅 After ${y - 1} years, ${s.bandName || 'the band'} retires${age(s) >= D.RETIRE_AGE ? ` (you're ${age(s)})` : ''}. No more regular gigs or tours, but you can still play up to ${D.LEGEND_SHOWS_PER_YEAR} huge legend shows a year.`);
    }
    s.legendYear = y; s.legendShows = 0;
  }
  function restAfterTour(s, log) {
    const old = oldestAge(s);
    if (old < 45) return;
    const days = Math.round((Math.round((old - 45) * 1.2) + 2) * (s.staff && s.staff.bus ? 0.5 : 1));
    s.restUntil = s.day + days;
    log.push(`🛋️ At ${old}, ${old === age(s) ? 'you need' : 'the band needs'} ${days} days off the road before the next tour.`);
  }

  // ---- record labels
  function refreshLabelOffers(s) {
    s.labelOffers = [];
    if (s.label) return;
    for (const L of D.LABELS) if (s.bestCrowd >= L.minCrowd)
      s.labelOffers.push({ id: L.id, name: L.name, desc: L.desc, perRecord: L.perRecord, showCut: L.showCut,
        advance: Math.round((L.advance[0] + rng(s) * (L.advance[1] - L.advance[0])) / 100) * 100 });
  }
  function labelWeekly(s, log) {
    if (s.label) {
      let copies = 0;
      for (const a of s.albums) if (a.label) { const w = Math.floor((s.day - a.day) / 7); copies += Math.round(Math.pow(a.rating, 1.4) * (15 + s.fame * 0.4) * Math.pow(0.85, w)); }
      if (copies > 0) { const pay = copies * s.label.perRecord; s.money += pay; s.recordsSold += copies; log.push(`💿 ${s.label.name}: ${copies.toLocaleString()} records sold this week. Your royalties: $${pay.toLocaleString()}.`); }
    } else {
      const had = s.labelOffers.length; refreshLabelOffers(s);
      if (s.labelOffers.length && !had) log.push('📞 A record label called. Check the Songs tab for their offer.');
    }
  }

  const ys = s => s.yearStats || (s.yearStats = { fame0: s.fame, shows: 0, scoreSum: 0, bestPeak: 99, bestPeakTitle: '', bestAlbum: 0, bestAlbumTitle: '' });
  // Crowd changes from your signature hit, a nemesis in town, or a reunion
  function crowdMods(s) {
    let mult = 1, note = '';
    const sig = s.signature && s.songs.find(x => x.id === s.signature);
    if (sig) { mult *= 1.1; note += `The crowd sang every word of "${sig.title}". `; }
    if (s.nemesis && s.nemesis.city === s.city && s.nemesis.until >= s.day) { mult *= 0.75; note += `${s.nemesis.name} played across town tonight and took some of your crowd. `; }
    if (s.reunion && s.reunion.until >= s.day) { mult *= s.reunion.mult; note += 'Reunion fever! '; }
    return { mult, note };
  }

  // ---- staying on top is expensive and nobody stays there for free
  function topWeekly(s, log) {
    // big fame fades a little each week unless you keep earning it
    for (const k of ['fame', 'fameEU']) { const v = s[k] || 0; if (v > D.TOP_DECAY_FLOOR) s[k] = r1(v - (v - D.TOP_DECAY_FLOOR) * 0.01); }
    // the bigger you are, the more people you pay to keep the machine running
    const up = s.retired ? Math.round(D.upkeepCost(s.fame) * 0.25) : D.upkeepCost(s.fame);
    if (up) { s.money -= up; log.push(`Security, lawyers and staff: $${up.toLocaleString()} this week.`); if (s.money < 0) { moodShift(s, -0.5); log.push('⚠️ You are spending more than you make. The band has noticed.'); } }
    const c = charts(s);
    s.weeksAtTop = c.usRank === 1 ? (s.weeksAtTop || 0) + 1 : 0;
    // a hot new act rises fast to challenge a long-reigning #1
    const B = s.breakout && s.rivals.find(r => r.name === s.breakout.name);
    if (B) {
      B.fame *= s.breakout.week < 8 ? 1.12 : 0.97; s.breakout.week += 1; B.trend = 0;
      if (s.breakout.week > 16) { s.breakout = null; }
    } else if (!s.retired && s.weeksAtTop >= 6 && rng(s) < 0.25) {
      const name = newBandName(s);
      s.rivals.push({ name, genre: pick(s, D.GENRES), home: pick(s, D.CITIES.filter(x => x.region !== 'eu')).id, fame: Math.round(s.fame * 0.55), eu: Math.round((s.fameEU || 0) * 0.3), trend: 0 });
      s.breakout = { name, week: 0 };
      log.push(`🌟 ${name} just exploded out of nowhere. Everyone says they're the next big thing.`);
    }
  }

  // ---- nemesis: one rival band that shadows you
  function nemesisWeekly(s, log) {
    if (!s.nemesis) {
      if (s.retired || s.fame < D.NEMESIS_FAME || s.day < (s.nextNemesisDay || 0)) return;
      const pool = s.rivals.filter(r => r.region !== 'eu' && r.name !== s.bandName && !(s.formerBands || []).some(f => f.name === r.name));
      if (!pool.length) return;
      const r = pool.sort((a, b) => Math.abs(a.fame - s.fame) - Math.abs(b.fame - s.fame))[0];
      r.fame = Math.max(r.fame, s.fame * 0.95);
      s.nemesis = { name: r.name, genre: r.genre, ratio: 0.95, start: s.day, city: s.city, until: s.day + 6, quote: '' };
      log.push(`⚔️ ${r.name} called you out in an interview. You have a nemesis.`);
    }
    const N = s.nemesis, r = s.rivals.find(x => x.name === N.name);
    if (!r) { s.nemesis = null; return; }
    N.ratio = clamp(N.ratio + (rng(s) - 0.45) * 0.12, 0.85, 1.2 + Math.min(0.35, (s.weeksAtTop || 0) * 0.02));
    r.fame = Math.max(r.fame * 0.98, s.fame * N.ratio); r.trend = 0.004;
    const cities = D.CITIES.filter(c => c.region !== 'eu' && c.fameReq <= Math.max(50, s.fame));
    N.city = pick(s, cities).id; N.until = s.day + 6;
    N.quote = pick(s, D.NEMESIS_QUOTES).replace('{you}', youName(s));
    const unhappy = s.band.filter(m => (m.mood ?? 7) < 6);
    if (unhappy.length && rng(s) < 0.15) {
      const m = pick(s, unhappy); s.band = s.band.filter(b => b !== m);
      log.push(`🗡️ ${N.name} poached ${m.name}! Keep your bandmates happy.`); moodShift(s, -0.5);
    }
    if (s.day - N.start > 12 * 7 && rng(s) < 0.2) {
      r.fame *= 0.3; r.trend = -0.01;
      log.push(`💥 ${N.name} broke up in a cloud of lawsuits. The feud is over... for now.`);
      s.nemesis = null; s.nextNemesisDay = s.day + 8 * 7;
    }
  }

  // ---- singles and the singles chart
  function singlePoints(s, song) {
    return Math.pow(song.quality, 1.6) * (10 + s.fame * 0.05) * (s.label ? 1.5 : 1) * (0.6 + song.player / 10 * 0.4);
  }
  function releaseSingle(s, songId, log) {
    const song = s.songs.find(x => x.id === songId);
    if (!song) return log.push('Pick a song.');
    if (s.singles.some(x => x.songId === songId)) return log.push('That song was already a single.');
    if (s.day - s.lastSingleDay < D.SINGLE_GAP_DAYS) return log.push(`Give your last single some room. Next one in ${D.SINGLE_GAP_DAYS - (s.day - s.lastSingleDay)} days.`);
    const cost = s.label ? 0 : D.SINGLE_PROMO;
    if (s.money < cost) return log.push(`Radio promotion costs $${cost}.`);
    s.money -= cost; s.lastSingleDay = s.day;
    s.singles.push({ songId, title: song.title, points: r1(singlePoints(s, song)), day: s.day, peak: 99, weeks: 0, rank: 0 });
    log.push(`📻 "${song.title}" is out as a single${s.label ? ` on ${s.label.name}` : ` ($${cost} radio promotion)`}. Watch the singles chart on rent day.`);
  }
  function singlesWeekly(s, log) {
    const mine = s.singles.filter(x => x.points >= 1);
    const field = s.rivals.filter(r => r.region !== 'eu').sort((a, b) => b.fame - a.fame).slice(0, 14)
      .map(r => ({ title: `${pick(s, D.SONG_A)} ${pick(s, D.SONG_B)}`, artist: r.name, points: r.fame * 0.03 * (0.5 + rng(s)), you: false }));
    const entries = [...field, ...mine.map(x => ({ title: x.title, artist: youName(s), points: x.points, you: true, ref: x }))].sort((a, b) => b.points - a.points);
    s.singleChart = entries.slice(0, 10).map((e, i) => ({ rank: i + 1, title: e.title, artist: e.artist, you: e.you }));
    let pay = 0, fame = 0;
    entries.forEach((e, i) => {
      if (!e.you) return;
      const x = e.ref, rank = i + 1; x.rank = rank; x.weeks += 1;
      if (rank < x.peak) x.peak = rank;
      if (rank <= 20) { pay += Math.round(x.points * 2); fame += x.points * 0.05; }
      if (rank <= 10) log.push(`📈 "${x.title}" is #${rank} on the singles chart${rank === x.peak && x.weeks > 1 ? ' (new peak!)' : ''}.`);
      if (rank < ys(s).bestPeak) { ys(s).bestPeak = rank; ys(s).bestPeakTitle = x.title; }
      x.points = r1(x.points * (x.weeks === 1 ? 1.1 : 0.75));
    });
    if (pay) { s.money += pay; log.push(`Radio play paid $${pay.toLocaleString()} this week.`); }
    if (fame) addFame(s, r1(fame));
    const best = [...s.singles].filter(x => x.peak <= 10).sort((a, b) => a.peak - b.peak || b.weeks - a.weeks)[0];
    if (best && s.signature !== best.songId && s.songs.some(x => x.id === best.songId)) {
      const was = s.signature; s.signature = best.songId;
      log.push(`🎶 "${best.title}" is now your signature hit. It's always in the setlist, and crowds come for it.${was ? '' : ''}`);
    }
  }

  // ---- The Golden Riffs: yearly awards
  function awardsNight(s, forYear, log) {
    const st = ys(s), growth = s.fame - (st.fame0 || 0), avg = st.shows ? st.scoreSum / st.shows : 0;
    const c = charts(s), res = [];
    // Voters get tired of giving the same band the same award: each past win in a category cuts your odds there
    const topRivals = c.us.filter(x => !x.you).slice(0, 6);
    const cat = (name, nominee, nominated, winChance) => {
      if (!nominated) return;
      const past = s.awards.filter(a => a.cat === name).length;
      const won = rng(s) < winChance * Math.pow(0.6, past);
      res.push({ cat: name, nominee, won, winner: won ? null : (s.nemesis && rng(s) < 0.5 ? s.nemesis.name : pick(s, topRivals).name) });
    };
    cat('Best New Band', youName(s), forYear <= 3 && growth >= 50, growth >= 150 ? 0.4 : 0.2);
    cat('Song of the Year', `"${st.bestPeakTitle}"`, st.bestPeak <= 10, st.bestPeak === 1 ? 0.3 : st.bestPeak <= 3 ? 0.12 : 0.04);
    cat('Album of the Year', `"${st.bestAlbumTitle}"`, st.bestAlbum >= 3.5, st.bestAlbum >= 4.5 ? 0.25 : st.bestAlbum >= 4 ? 0.1 : 0.03);
    cat('Best Live Act', youName(s), st.shows >= 8 && avg >= 6.5, avg >= 8.5 ? 0.25 : avg >= 7.5 ? 0.1 : 0.03);
    cat('Band of the Year', youName(s), c.usRank <= 5, c.usRank === 1 ? 0.3 : c.usRank <= 3 ? 0.1 : 0.03);
    const wins = res.filter(x => x.won);
    for (const w of wins) { addFame(s, r1(30 + s.fame * 0.03), 'global'); s.awards.push({ year: forYear, cat: w.cat }); }
    if (wins.length) moodShift(s, 1);
    s.awardsNight = { year: forYear, results: res };
    s.awardsUnseen = res.length > 0;
    if (res.length) log.push(`🏆 ${D.AWARDS_NAME} for year ${forYear}: ${res.length} nomination${res.length > 1 ? 's' : ''}, ${wins.length} win${wins.length === 1 ? '' : 's'}.`);
  }

  // ---- crew
  function staffWeekly(s, log) {
    const S = s.staff || (s.staff = {});
    if (S.soundTech) {
      const pay = D.soundTechSalary(s.fame);
      if (s.money >= pay) { s.money -= pay; log.push(`Paid your sound tech $${pay}.`); }
      else { S.soundTech = false; log.push("You couldn't pay your sound tech, so they quit."); }
    }
    if (S.manager) {
      moodShift(s, 0.15);
      if (s.merchUnlocked && s.shirts < 30 && s.money >= 500 + 100 * D.SHIRT.cost) { s.money -= 100 * D.SHIRT.cost; s.shirts += 100; log.push('Your manager printed 100 more T-shirts.'); }
    }
  }

  // ---- breakups and reunions
  function reunionWeekly(s, log) {
    if (s.reunionOffer || s.retired || s.tour) return;
    const i = (s.formerBands || []).findIndex(f => s.day - f.day >= D.REUNION_GAP_DAYS && f.members.some(m => memberAge(s, m) < (m.retireAge || 65)) && !f.offered);
    if (i < 0) return;
    const f = s.formerBands[i], yearsApart = (s.day - f.day) / D.DAYS_PER_YEAR;
    f.offered = true;
    s.reunionOffer = { idx: i, name: f.name, mult: r1(Math.min(2, 1.2 + yearsApart * 0.08)), yearsApart: Math.floor(yearsApart) };
    log.push(`📨 Your old bandmates from ${f.name} want to get back together. Check the Band tab.`);
  }

  // ---- band chemistry
  const bandMood = s => s.band.length ? s.band.reduce((a, b) => a + (b.mood ?? 7), 0) / s.band.length : 10;
  function moodShift(s, d, who) {
    for (const b of s.band) if (!who || b.id === who) b.mood = r1(clamp((b.mood ?? 7) + d, 0, 10));
  }
  const newBandName = s => `The ${pick(s, D.HEADLINER_A)} ${pick(s, D.HEADLINER_B)}`;
  function refreshBandOffers(s) {
    s.bandOffers = [];
    if (s.fame < 20) return;
    for (let i = 0; i < 2; i++) {
      // first offer is a band around your level, second is a reach
      const fame = Math.round(s.fame * (i === 0 ? 0.6 + rng(s) * 0.4 : 1 + rng(s) * 1.2) + 20);
      const others = D.INSTRUMENTS.filter(x => x !== s.instrument);
      const size = 2 + Math.floor(rng(s) * 2);
      const og = pick(s, D.GENRES);
      const members = [];
      for (let k = 0; k < size; k++) { const m = makeRecruit(s, others[(k + Math.floor(rng(s) * others.length)) % others.length], fame, rng(s) < 0.8 ? og : pick(s, D.GENRES)); m.fameReq = 0; m.cohesion = 3; members.push(m); }
      s.bandOffers.push({ id: 'b' + (s.nextId++), name: newBandName(s), genre: og, fame, minFame: Math.round(fame * 0.5), members });
    }
  }
  function bandWeekly(s, log) {
    // Unhappy or outgrown members leave for other bands
    for (const m of [...s.band]) {
      const skill = (m.stats.technique + m.stats.creativity) / 2;
      let chance = m.mood < 3 ? 0.35 : m.mood < 5 ? 0.12 : 0.02;
      if (skill > 4 + s.fame / 150) chance += 0.06; // too good for a band this size
      if (rng(s) < chance) {
        s.band = s.band.filter(b => b !== m);
        log.push(`👋 ${m.name} left to join ${newBandName(s)}.${m.mood < 5 ? ' They said they were tired of the vibe.' : ' Better offer.'}`);
        moodShift(s, -0.5);
      }
    }
    // A miserable band votes you out
    if (s.band.length >= 2 && bandMood(s) <= 2.5) {
      log.push(`💔 ${s.bandName || 'The band'} held a meeting without you. You've been voted out. You keep your songs, but you're on your own.`);
      if (s.bandName) s.rivals.push({ name: s.bandName, genre: s.genre, home: 'nola', fame: Math.round(s.fame * 0.6), trend: 0.006, eu: 0 });
      s.formerBands.push({ name: s.bandName || 'your old band', members: s.band.map(m => ({ ...m })), day: s.day, fame: Math.round(s.fame), genre: s.genre, how: 'voted out' });
      s.band = []; s.bandName = null; s.kickedOut += 1;
      for (const x of s.songs) x.band = 0;
      s.fame = r1(s.fame * 0.9);
    }
    refreshBandOffers(s);
  }

  // ---- your own headline tours
  function refreshOpeners(s) {
    const pool = s.rivals.filter(r => r.region !== 'eu' && r.fame >= s.fame * 0.05 && r.fame <= s.fame * 0.45 && r.name !== s.bandName);
    s.openerOptions = [];
    for (let i = 0; i < 3 && pool.length; i++) { const r = pool.splice(Math.floor(rng(s) * pool.length), 1)[0]; s.openerOptions.push({ name: r.name, genre: r.genre, fame: Math.round(r.fame) }); }
  }
  function openerBoost(s, o) { return o ? 1 + Math.min(0.25, o.fame / Math.max(1, s.fame) * 0.6) * (0.8 + 0.2 * D.GENRE_MATCH[s.genre][o.genre]) : 1; }
  const openerFee = (t, o) => o ? Math.round(t.cap * 0.4 + o.fame * 2) : 0;
  function headlineDraw(s, t, fameNow) { return clamp(Math.pow(fameNow / (t.minFame * 2), 1.5), 0.05, 1); }
  // A rough forecast for the planner, assuming a decent (not great) show
  function estimateHeadline(s, typeId, openerName, region = 'us') {
    const t = D.HEADLINE_TYPES.find(x => x.id === typeId), o = (s.openerOptions || []).find(x => x.name === openerName);
    const f = region === 'eu' ? (s.fameEU || 0) : s.fame;
    const ticket = region === 'eu' ? 46 : 25;
    const crowd = Math.round(Math.min(t.cap, t.cap * headlineDraw(s, t, f) * 0.95 * openerBoost(s, o)));
    const gross = t.festival ? Math.round(1500 + f * 10) : Math.round(crowd * ticket * t.ticketMult * 0.25 * 0.8);
    const costs = t.prod + openerFee(t, o) + t.gas;
    return { crowd, gross, costs, net: gross - costs };
  }
  function planTour(s, opts, log) {
    const t = D.HEADLINE_TYPES.find(x => x.id === opts.type);
    if (!t) return log.push('Pick a type of venue.');
    if (!D.TOUR_LENGTHS.includes(opts.shows)) return log.push('Pick how many shows.');
    const region = opts.region === 'eu' ? 'eu' : 'us';
    if (region === 'eu' && !s.hallOfFame) return log.push('Europe opens up once you make the Hall of Fame.');
    const f = region === 'eu' ? Math.max(s.fameEU || 0, s.fame * 0.3) : s.fame;
    if (f < t.minFame * 0.5) return log.push(`${t.name} won't book you yet. Get to at least ${Math.ceil(t.minFame * 0.5)} fame${region === 'eu' ? ' in Europe' : ''}.`);
    if (t.van && !s.van) return log.push('You need a van for a bar or club tour.');
    if (!s.songs.length) return log.push('You need songs to headline.');
    if (s.slot !== 0) return log.push('Tours leave in the morning.');
    const o = opts.opener ? (s.openerOptions || []).find(x => x.name === opts.opener) : null;
    const travel = region === 'eu' && !inEU(s) ? D.EUROPE_FLIGHT : t.gas;
    const upfront = travel + t.prod;
    if (s.money < upfront) return log.push(`You need $${upfront.toLocaleString()} up front for travel and the first show's production.`);
    const pool = D.CITIES.filter(c => region === 'eu' ? c.region === 'eu' : c.region !== 'eu' && (t.van ? c.fameReq <= s.fame : true));
    const route = []; let last = null;
    for (let d = 0; d < opts.shows; d++) { let c; do { c = pick(s, pool); } while (pool.length > 1 && c.id === last); route.push(c.id); last = c.id; }
    s.money -= travel;
    const name = t.festival ? pick(s, D.FESTIVAL_NAMES) : `${youName(s)} ${pick(s, ['Live', 'On the Road', 'World Tour', 'Summer Tour', 'Homecoming Tour', 'Greatest Hits Tour'])}`;
    s.tour = { kind: 'headline', type: t.id, headliner: name, genre: s.genre, region, days: opts.shows, route, gas: t.gas, cap: t.cap, venue: t.venue,
      opener: o || null, dayIndex: 0, playedDay: 0, missed: 0, shows: 0, earned: 0, gasPaid: travel, tier: 0 };
    s.city = route[0];
    log.push(`🎟️ ${name} is booked: ${opts.shows} ${t.name.toLowerCase()} shows${o ? ` with ${o.name} opening` : ''}. First stop: ${city(s).name}.${travel === D.EUROPE_FLIGHT ? ` Flights: $${travel}.` : ''}`);
  }
  function headlineShow(s, log, show) {
    const T = s.tour, t = D.HEADLINE_TYPES.find(x => x.id === T.type), c = city(s);
    if (T.playedDay === s.day) return log.push("You already played tonight."), null;
    const score = perform(s, t.festival ? 1 : c.fit[s.genre], show);
    const f = inEU(s) ? Math.max(s.fameEU || 0, s.fame * 0.3) : s.fame;
    const cm = crowdMods(s);
    const crowd = Math.max(1, Math.round(Math.min(t.cap, t.cap * headlineDraw(s, t, f) * clamp(0.75 + score * 0.3, 0.7, 1.1) * openerBoost(s, T.opener) * cm.mult)));
    const gross = t.festival ? Math.round(1500 + f * 10) : Math.round(crowd * c.ticket * t.ticketMult * 0.25 * clamp(score, 0.3, 1.2));
    const costs = t.prod + openerFee(t, T.opener);
    const net = gross - costs;
    let money;
    if (net > 0) money = settleShow(s, net, crowd, score, log);
    else {
      s.money += net; // you cover the loss
      money = settleShow(s, 0, crowd, score, log);
      moodShift(s, -0.4);
      money.note = `Ticket money $${gross.toLocaleString()} didn't cover $${costs.toLocaleString()} in production${T.opener ? ' and the opener' : ''}. You lost $${(-net).toLocaleString()}. ` + money.note.replace(/^Fee \$0, \$0 tip to the sound engineer, your cut \$0[^.]*\. ?/, '');
    }
    const fameGain = r1(((Math.sqrt(crowd) * 1.1 + crowd * 0.004) * score * t.fameMult + 1) * (s.reunion && s.reunion.until >= s.day ? s.reunion.mult : 1));
    addFame(s, fameGain); s.gigs += 1; s.bestCrowd = Math.max(s.bestCrowd, crowd);
    moodShift(s, score > 0.7 ? 0.4 : score < 0.45 ? -0.3 : 0.1);
    T.playedDay = s.day; T.shows += 1; T.earned += Math.max(0, money.pay) + (net < 0 ? net : 0);
    s.lastShow = { day: s.day, venue: `${c.name} ${t.venue}`, city: c.name, crowd, cap: t.cap, score10: showScore10(score, crowd / t.cap), best: setlist(s)[0].title, good: s.lastPerf.good, bad: s.lastPerf.bad, headline: T.headliner };
    log.push(`${t.festival ? '🎪' : '🎤'} ${T.headliner} in ${c.name}: ${crowd.toLocaleString()} people${t.festival ? ' at your slot' : ` of ${t.cap.toLocaleString()}`}. ${verdictFor(score)} +${fameGain} fame. ${cm.note}${money.note}`);
    hallCheck(s, log);
    return { crowd, score: r1(score * 100) / 100, pay: money.pay, fameGain, venue: { name: `${c.name} ${t.venue} · ${T.headliner}`, size: t.size, cap: t.cap } };
  }

  function tourTick(s, log) {
    const T = s.tour;
    if (T.playedDay !== s.day - 1) {
      T.missed += 1;
      if (T.kind === 'headline') log.push(T.missed >= 2 ? `You missed a second show. Promoters cancelled the rest of ${T.headliner}.` : `You missed last night's show and fans got refunds. Miss another and promoters cancel the tour.`);
      else log.push(T.missed >= 2 ? `${T.headliner} kicked you off the tour after a second missed show.` : `You missed last night's show. ${T.headliner} is not happy. Miss another and you're off the tour.`);
      if (T.missed >= 2) { s.fame = r1(Math.max(0, s.fame - 10)); s.tour = null; moodShift(s, -2); return; }
    }
    T.dayIndex += 1;
    if (T.dayIndex >= T.days) {
      const bonus = r1(T.kind === 'headline' ? T.days * 3 : T.days * 2 * T.tier);
      s.fame = r1(s.fame + bonus); s.toursDone += 1; s.tour = null; moodShift(s, 1);
      log.push(T.kind === 'headline' ? `🏁 ${T.headliner} is over! ${T.shows} shows, ${T.earned >= 0 ? `$${T.earned.toLocaleString()} earned` : `$${(-T.earned).toLocaleString()} lost`}. +${bonus} fame.` : `🚐 Tour with ${T.headliner} is over! ${T.shows} shows, $${T.earned} earned. Bonus +${bonus} fame for finishing.`);
      if (T.kind === 'headline' && T.earned < 0) moodShift(s, -1);
      restAfterTour(s, log);
      return;
    }
    const gasNow = Math.round(T.gas * (s.staff && s.staff.bus ? 0.7 : 1));
    if (s.money < gasNow) {
      log.push(T.kind === 'headline' ? `You ran out of money for gas. ${T.headliner} is cancelled.` : `You couldn't cover your $${T.gas} share of gas. You had to drop off ${T.headliner}'s tour.`); moodShift(s, -1);
      s.fame = r1(Math.max(0, s.fame - 5)); s.tour = null; return;
    }
    s.money -= gasNow; T.gasPaid += gasNow;
    s.city = T.route[T.dayIndex];
    log.push(T.kind === 'headline' ? `On to ${city(s).name}. Travel: $${gasNow}.` : `Drove to ${city(s).name} with ${T.headliner}. Your share of gas: $${gasNow}.`);
  }
  const recruitPool = s => s.pool;
  const venuesHere = s => D.VENUES.filter(v => v.city === s.city);
  const gearMult = s => 0.8 + (s.gear.instrument - 1) * 0.06 + (s.gear.amp - 1) * 0.04;

  // Actions that use a time slot, and their energy cost
  const SLOT_COST = { legendShow: 4, tourShow: 3, work: 3, write: 3, rehearse: 2, practice: 2, show: 1, gig: 4, travel: 1, listen: 0 };

  function useSlot(s) { s.slot += 1; s.hunger = clamp(s.hunger - 1, 0, 10); s.hygiene = clamp(s.hygiene - 1, 0, 10); }

  function sleep(s, log) {
    dayTick(s, log);
    // Skipping meals: one hungry night is a warning, two in a row and you're sick in bed for a day
    if (!s.gameOver && s.sickOn !== false) {
      if (s.hunger <= 0) {
        s.hungryNights += 1;
        if (s.hungryNights >= 2) {
          s.sickDays += 1; s.hungryNights = 0;
          log.push(`🤒 Too many skipped meals. You got sick and spent all of Day ${s.day} in bed.`);
          s.sickDay = s.day;
          dayTick(s, log);
          s.hunger = 3; s.energy = 6; s.hygiene = clamp(s.hygiene - 2, 0, 10);
          s.stats.technique = r1(clamp(s.stats.technique - 0.2, 0, 10));
          log.push('You feel weak: energy 6, technique -0.2. Eat something.');
        } else log.push('⚠️ You went to bed hungry. Eat today or you\'ll get sick.');
      } else s.hungryNights = 0;
    }
    if (!s.gameOver && s.eventsOn !== false && rng(s) < 0.33) rollEvent(s, log);
  }

  function dayTick(s, log) {
    s.day += 1; s.slot = 0; s.energy = maxEnergy(s);
    const h = home(s);
    s.hunger = clamp(s.hunger - 2, 0, 10);
    s.hygiene = h.hygieneOnSleep && s.showerBrokenDay !== s.day - 1 ? 10 : clamp(s.hygiene - 1, 0, 10);
    if (h.insp) s.stats.inspiration = r1(clamp(s.stats.inspiration + h.insp, 0, 10));
    log.push(`Day ${s.day}. You wake up${s.hunger <= 2 ? ' starving' : ''}.`);
    if (!s.rivals || !s.rivals.length) makeRivals(s);
    if (!s.rivals.some(r => r.region === 'eu')) { for (const r of s.rivals) r.eu = r.eu ?? Math.round(r.fame * 0.3); addEuroRivals(s); }
    evolveRivals(s);
    if (s.lastShow && s.lastShow.day === s.day - 1) { writePaper(s); log.push(`📰 The Daily Riff reviewed last night's show: ${s.paper.score10}/10.`); log.push(...(s.paperGoalLog || [])); }
    if (s.tour) tourTick(s, log);
    if (s.albums.length) {
      const roy = Math.round(royaltyTotal(s));
      if (roy > 0) { s.money += roy; log.push(`Album royalties: +$${roy}.`); }
      for (const a of s.albums) a.royalty = Math.round(a.royalty * 0.97 * 100) / 100;
    }
    const rent = h.rent;
    if (s.day % 7 === 1) {
      if (s.money >= rent) {
        s.money -= rent; s.evictionWarning = false;
        log.push(`Rent paid: $${rent}.`);
      } else if (s.evictionWarning) {
        s.gameOver = true;
        log.push('Second missed rent. The landlord changed the locks. Game over.');
      } else {
        s.evictionWarning = true;
        log.push(`Couldn't make rent ($${rent}). Eviction warning! Miss it again and you're out.`);
        if (s.band.length) { moodShift(s, -1); log.push('The band heard about the rent. They are worried.'); }
      }
      refreshPool(s);
      if (!s.gameOver) bandWeekly(s, log);
      refreshOpeners(s);
      if (!s.gameOver) labelWeekly(s, log);
      if (!s.gameOver) freshnessWeekly(s, log);
      if (!s.gameOver) topWeekly(s, log);
      if (!s.gameOver) { nemesisWeekly(s, log); singlesWeekly(s, log); staffWeekly(s, log); reunionWeekly(s, log); }
    }
    if ((s.day - 1) % YR() === 0) newYear(s, log);
    if (!s.fullTime && (s.fame >= D.FULL_TIME_FAME || s.label)) { s.fullTime = true; log.push('🎉 The music pays the bills now. You quit your day job for good.'); }
    if (s.band.length && s.day - s.lastGigDay > 10 && !s.tour && !s.retired && s.day >= (s.restUntil || 0)) moodShift(s, -0.15);
    // a working band that's playing regularly settles down on its own
    if (s.band.length && s.day - s.lastGigDay <= 3) for (const m of s.band) if ((m.mood ?? 7) < 6) m.mood = r1(m.mood + 0.05);
    // Skills get rusty after 3 days with no practice, rehearsal or gig
    if (s.day - s.lastPracticeDay > 3 && s.stats.technique > 1) {
      s.stats.technique = r1(Math.max(1, s.stats.technique - 0.1));
      log.push('Your chops are getting rusty (technique -0.1). Practice, rehearse or gig.');
    }
    if (s.buff && s.buff.until < s.day) s.buff = null;
  }

  // ---- random events
  const EVENTS = [
    { id: 'storm', w: 3, ok: () => true, run: (s, log) => { s.stormDay = s.day; log.push('⛈️ A storm is rolling in off the Gulf. Every club cancels tonight.'); } },
    { id: 'festival', w: 2, ok: s => s.festivalUntil < s.day, run: (s, log) => { s.festivalUntil = s.day + 2; log.push(`🎺 Festival weekend in ${city(s).name}! Bigger crowds for the next 3 nights.`); } },
    { id: 'theft', w: 2, ok: s => !s.van && (s.gear.amp > 1 || s.gear.instrument > 1), run: (s, log) => {
      const slot = s.gear.amp > 1 ? 'amp' : 'instrument'; s.gear[slot] -= 1;
      log.push(`🚨 Someone broke into the car and took your ${slot}. You're back on the old one. (A van would have prevented this.)`); } },
    { id: 'hungover', w: 2, ok: s => s.band.length > 0, run: (s, log) => { s.noBandDay = s.day; log.push(`🥴 ${s.band[0].name} showed up hungover. No band progress at rehearsal today.`); } },
    { id: 'radio', w: 2, ok: s => s.songs.length > 0, run: (s, log) => {
      const best = setlist(s)[0]; const f = r1(best.quality * 3 + 2); s.fame = r1(s.fame + f);
      log.push(`📻 A late-night DJ played "${best.title}". +${f} fame.`); } },
    { id: 'busker', w: 2, ok: () => true, run: (s, log) => { s.stats.inspiration = r1(clamp(s.stats.inspiration + 1.5, 0, 10)); log.push('🎷 A street player on the corner traded licks with you for an hour. +1.5 inspiration.'); } },
    { id: 'found', w: 2, ok: () => true, run: (s, log) => { s.money += 20; log.push('💵 Found a twenty in the jacket you wore to the last gig.'); } },
    { id: 'foodpoison', w: 1, ok: () => true, run: (s, log) => { s.hunger = clamp(s.hunger - 4, 0, 10); s.energy = 5; log.push('🤢 Bad oysters. You spent the night regretting it. Hunger -4, half energy.'); } },
    { id: 'heater', w: 1, ok: s => s.city === 'nola', run: (s, log) => { s.showerBrokenDay = s.day; log.push('🚿 The water heater died. No showers at home today.'); } },
    { id: 'heat', w: 2, ok: () => true, run: (s, log) => { s.hygiene = clamp(s.hygiene - 3, 0, 10); log.push('🥵 It is 97 degrees and 90% humidity. Hygiene -3.'); } },
    { id: 'raise', w: 2, ok: s => s.band.length > 0, choice: s => {
      const m = s.band[Math.floor(rng(s) * s.band.length)]; const amt = 75 + 75 * city(s).tier;
      return { text: `${m.name} says the split isn't fair and wants a $${amt} bonus to stay.`, choices: [`Pay $${amt}`, 'Refuse'], data: { who: m.id, amt } }; },
      resolve: (s, i, d, log) => {
        const m = s.band.find(b => b.id === d.who); if (!m) return;
        if (i === 0 && s.money >= d.amt) { s.money -= d.amt; moodShift(s, 2, m.id); log.push(`You paid ${m.name}. They're staying, and happier.`); }
        else if (rng(s) < 0.5) { s.band = s.band.filter(b => b !== m); log.push(`${m.name} quit the band.`); }
        else { moodShift(s, -2, m.id); log.push(`${m.name} grumbled but stayed. They won't forget it.`); }
      } },
    { id: 'openmic', w: 2, ok: () => true, choice: () => ({ text: 'A bartender invites you to an open mic this morning. It eats a chunk of your energy.', choices: ['Play it', 'Pass'], data: {} }),
      resolve: (s, i, d, log) => {
        if (i !== 0) return log.push('You passed on the open mic.');
        s.energy = clamp(s.energy - 3, 0, 10); const f = r1(2 + s.stats.technique * 0.4);
        s.fame = r1(s.fame + f); s.stats.inspiration = r1(clamp(s.stats.inspiration + 0.5, 0, 10));
        log.push(`You played the open mic. +${f} fame, +0.5 inspiration, -3 energy.`);
      } },
  ];
  function rollEvent(s, log) {
    const pool = EVENTS.filter(e => e.ok(s));
    let t = rng(s) * pool.reduce((a, e) => a + e.w, 0);
    const e = pool.find(x => (t -= x.w) < 0) || pool[0];
    s.lastEvent = s.day;
    if (e.choice) { const c = e.choice(s); s.event = { id: e.id, ...c }; log.push(c.text); }
    else e.run(s, log);
  }
  function choose(s, i, log) {
    if (!s.event) return log.push('Nothing to decide.');
    const e = EVENTS.find(x => x.id === s.event.id); const ev = s.event; s.event = null;
    e.resolve(s, Number(i) === 1 ? 1 : 0, ev.data || {}, log);
  }

  function setlist(s) {
    const top = [...s.songs].sort((a, b) => b.quality - a.quality).slice(0, 5);
    const sig = s.signature && s.songs.find(x => x.id === s.signature);
    if (sig && !top.includes(sig)) top[top.length - 1] = sig;
    return top;
  }

  // ---- playing the show yourself: song order, timing and the encore. A quick show or fast-forward is an average night (1.0).
  const songStrength = x => x.quality / 5 * 0.6 + x.player / 10 * 0.25 + x.band / 10 * 0.15;
  // The order you used last time, with new songs slotted in first. To start: weakest first, best last.
  function showOrder(s) {
    const ids = setlist(s).map(x => x.id).reverse(), kept = (s.setOrder || []).filter(id => ids.includes(id));
    return [...ids.filter(id => !kept.includes(id)), ...kept];
  }
  // A strong opener helps, a strong closer helps twice as much. Closing with the same song two shows running halves it.
  function setFlow(s, order) {
    const songs = order.map(id => s.songs.find(x => x.id === id));
    if (songs.length < 2) return { bonus: 0, stale: false };
    const avg = songs.reduce((a, x) => a + songStrength(x), 0) / songs.length;
    const close = songs[songs.length - 1], stale = s.lastCloser === close.id && s.signature !== close.id;
    const end = songStrength(close) - avg;
    return { bonus: clamp((songStrength(songs[0]) - avg + 2 * end * (stale && end > 0 ? 0.5 : 1)) / 3 * 0.15, -0.03, 0.03), stale };
  }
  const canEncore = (groove, opening) => !opening && groove >= 0.6;
  // show = { groove: 0-1, order: [song ids], encore: 0-1 or null }. Anything odd counts as an average night.
  function readShow(s, show, opening) {
    if (!show || !Number.isFinite(show.groove)) return null;
    const ids = setlist(s).map(x => x.id), o = Array.isArray(show.order) ? show.order : [];
    const order = o.length === ids.length && ids.every(id => o.includes(id)) ? o : showOrder(s);
    const groove = clamp(show.groove, 0, 1), flow = setFlow(s, order);
    const encore = Number.isFinite(show.encore) && canEncore(groove, opening) ? clamp(show.encore, 0, 1) : null;
    const encoreMult = encore === null ? 1 : encore >= 0.7 ? 1.05 : encore < 0.45 ? 0.95 : 1;
    return { groove, order, flow: flow.bonus, encore, mult: (0.9 + 0.2 * groove) * (1 + flow.bonus) * encoreMult };
  }

  // How well you play tonight (about 0.3 bad to 1.3 great). fit = how much this crowd likes your genre.
  function perform(s, fit, show, opening) {
    const set = setlist(s);
    const played = readShow(s, show, opening);
    const hasBand = s.band.length > 0;
    let songScore = set.reduce((a, x) => a + x.quality / 5 * 0.55 + x.player / 10 * 0.25 + (hasBand ? x.band / 10 * 0.2 : 0.05), 0) / set.length;
    songScore *= 0.8 + Math.min(set.length, 5) / 5 * 0.2;
    // Members play best in their own specialty genre
    const techs = [s.stats.technique, ...s.band.map(b => b.stats.technique * (0.7 + 0.3 * memberFit(s, b)))];
    const tech = techs.reduce((a, b) => a + b, 0) / techs.length;
    const avgCoh = hasBand ? s.band.reduce((a, b) => a + (b.cohesion ?? 4), 0) / s.band.length : 0;
    const avgGear = hasBand ? s.band.reduce((a, b) => a + (b.gear ?? 1), 0) / s.band.length : 1;
    const bandMult = Math.min(1.05, 0.75 + 0.1 * s.band.length) * (hasBand ? (0.85 + avgCoh * 0.025) * (0.9 + (avgGear - 1) * 0.05) : 1);
    const needs = s.hunger <= 0 ? 0.6 : 0.85 + s.hunger * 0.015;
    const luck = 0.85 + rng(s) * 0.3 + s.stats.luck * 0.01;
    const buff = s.buff && s.buff.until >= s.day ? s.buff.bonus : 0;
    s.lastPerf = critique(s, set, { tech, fit, buff, hasBand, avgCoh, avgGear, played });
    s.lastCloser = played ? played.order[played.order.length - 1] : null;
    if (played) s.setOrder = played.order;
    growCohesion(s, 0.15);
    for (const m of s.band) if (memberFit(s, m) < 0.7) m.mood = r1(clamp(m.mood - 0.1, 0, 10));
    s.lastPracticeDay = s.day; s.lastGigDay = s.day; if (buff) s.buff = null;
    for (const x of set) x.player = r1(clamp(x.player + 0.3, 0, 10));
    const crew = s.staff && s.staff.soundTech ? 1.08 : 1;
    return songScore * fit * (0.7 + tech * 0.04) * gearMult(s) * bandMult * needs * luck * (1 + buff) * crew * (played ? played.mult : 1);
  }
  // What a critic would notice: strengths and weaknesses, strongest first
  function critique(s, set, k) {
    const good = [], bad = [];
    const add = (arr, w, t) => arr.push({ w, t });
    const first = m => m.name.split(' ')[0];
    const byQ = [...set].sort((a, b) => b.quality - a.quality);
    const top = byQ[0], low = byQ[byQ.length - 1];
    if (top.quality >= 3.5) add(good, top.quality, `"${top.title}" was the song of the night.`);
    const weak = set.length > 1 && low.quality <= 2;
    const unrehearsed = set.filter(x => x.player < 3);
    const raw = unrehearsed.find(x => !weak || x !== low);
    if (weak && unrehearsed.includes(low)) add(bad, 6 - low.quality, `"${low.title}" is a weak song, and they barely knew it.`);
    else if (weak) add(bad, 5 - low.quality, `"${low.title}" is a weak song and the room knew it.`);
    if (raw && raw !== low) add(bad, 3.5, `They barely knew "${raw.title}"; it needed more rehearsal.`);
    else if (raw && !weak) add(bad, 3.5, `They barely knew "${raw.title}"; it needed more rehearsal.`);
    const know = set.reduce((a, x) => a + x.player, 0) / set.length;
    if (know >= 7) add(good, know - 3, 'They knew every song cold.');
    if (k.tech >= 6) add(good, k.tech - 2, 'Sharp technique: the playing was clean and confident.');
    else if (k.tech <= 3.5) add(bad, 7 - k.tech, k.played && k.played.groove >= 0.85 ? 'Right on the beat, but the playing is still basic. Keep practicing.' : "Sloppy playing. The technique just isn't there yet.");
    if (k.hasBand) {
      const ranked = [...s.band].sort((a, b) => b.stats.technique - a.stats.technique);
      const star = ranked[0], weakest = ranked[ranked.length - 1];
      if (star.stats.technique >= 7) add(good, star.stats.technique - 3, `${first(star)} on ${star.instrument.toLowerCase()} stole the show.`);
      if (weakest.stats.technique <= 3) add(bad, 6.5 - weakest.stats.technique, `${first(weakest)}'s playing on ${weakest.instrument.toLowerCase()} was shaky.`);
      const misfit = s.band.find(m => memberFit(s, m) < 0.7);
      if (misfit) add(bad, 3.2, `${first(misfit)} is a ${misfit.genre} player stuck in a ${s.genre} band, and it showed.`);
      const fitter = s.band.find(m => m.genre === s.genre && m.stats.technique >= 5);
      if (fitter && !misfit) add(good, 2.2, `${first(fitter)} brings real ${s.genre} feel.`);
      if (k.avgGear <= 1.3) add(bad, 2.4, "The band's gear is held together with tape.");
      else if (k.avgGear >= 3.5) add(good, 2.6, "The whole band's rig sounded expensive.");
      const coh = (set.reduce((a, x) => a + x.band, 0) / set.length + k.avgCoh) / 2;
      if (coh >= 6) add(good, coh - 2, 'Great cohesion: the band was locked in together.');
      else if (coh <= 3) add(bad, 6 - coh, 'No cohesion. The band never gelled; they need more rehearsals together.');
    } else add(bad, 2.5, "A solo act can only do so much. This sound needs a full band.");
    if (set.length < 3) add(bad, 3, `A ${set.length}-song set felt thin.`);
    if (s.gear.instrument + s.gear.amp >= 7) add(good, 3, 'The gear sounded huge.');
    else if (s.gear.instrument + s.gear.amp <= 2) add(bad, 2, 'That cheap gear sounded thin and buzzy.');
    if (k.fit >= 1.15) add(good, 3 + k.fit, `The crowd here loves ${s.genre}.`);
    else if (k.fit <= 0.9) add(bad, 3 + (1 - k.fit) * 5, `This crowd wasn't in the mood for ${s.genre}.`);
    if (s.hunger <= 2) add(bad, 4, 'They looked half-starved up there.');
    if (s.hygiene <= 1) add(bad, 3, 'You could smell the stage from the bar.');
    if (k.played) {
      const P = k.played, closer = s.songs.find(x => x.id === P.order[P.order.length - 1]);
      if (P.groove >= 0.85) add(good, 5.5, 'The timing was dead on all night.');
      else if (P.groove < 0.35) add(bad, 5.5, 'The timing fell apart. They kept losing the beat.');
      if (P.encore !== null && P.encore >= 0.7) add(good, 5, 'The encore brought the house down.');
      else if (P.encore !== null && P.encore < 0.45) add(bad, 5, 'They should have skipped the encore.');
      if (P.flow >= 0.015) add(good, 2.8, `Closing with "${closer.title}" sent everyone home happy.`);
      else if (P.flow <= -0.01) add(bad, 2.8, `Closing with "${closer.title}" let the air out of the room.`);
    }
    if (k.buff) add(good, 2.5, 'They came out fired up.');
    const top2 = arr => arr.sort((a, b) => b.w - a.w).slice(0, 2).map(x => x.t);
    return { good: top2(good), bad: top2(bad) };
  }
  const verdictFor = score => score > 1 ? 'They went wild.' : score > 0.7 ? 'Solid show.' : score > 0.45 ? 'Polite applause.' : 'Rough night. The bartender turned the TV back on.';
  function hallCheck(s, log) { if (!s.hallOfFame && s.fame >= D.FAME_HALL) { s.hallOfFame = true; log.push('🏆 You made the Hall of Fame!'); } }

  // After every show: tip the sound engineer, split the fee, then sell merch and records at the table
  function settleShow(s, fee, crowd, score, log) {
    const tip = Math.min(D.ENGINEER_TIP.max, Math.round(fee * D.ENGINEER_TIP.rate));
    const share = Math.round((fee - tip) / (1 + s.band.length));
    const mgr = s.staff && s.staff.manager ? Math.round(share * D.STAFF.manager.cut) : 0;
    const pay = share - mgr;
    s.money += pay;
    const parts = [`Fee $${fee}, $${tip} tip to the sound engineer, your cut $${pay}${s.band.length ? ` (split ${s.band.length + 1} ways)` : ''}${mgr ? ` after $${mgr} to your manager` : ''}.`];
    if (s.band.length && pay < 15) moodShift(s, -0.2);
    if (!s.merchUnlocked && crowd >= D.SHIRT.unlockCrowd) { s.merchUnlocked = true; parts.push('👕 You drew 25+ people: you can sell T-shirts now (Band tab).'); }
    let merch = 0, recs = 0;
    if (s.merchUnlocked && s.shirts > 0) {
      const sold = Math.min(s.shirts, Math.round(crowd * clamp(0.04 + score * 0.06, 0.03, 0.12)));
      if (sold > 0) { merch = sold * D.shirtPrice(s.fame); s.shirts -= sold; s.shirtsSold += sold; s.money += merch; parts.push(`Sold ${sold} T-shirts for $${merch}.`); }
    }
    if (s.label && s.albums.some(a => a.label)) {
      const sold = Math.round(crowd * clamp(0.02 + score * 0.03, 0.02, 0.06));
      if (sold > 0) { recs = sold * s.label.showCut; s.money += recs; s.recordsSold += sold; parts.push(`Sold ${sold} records at the merch table: $${recs}.`); }
    }
    if (s.merchUnlocked && s.shirts === 0 && merch === 0) parts.push('No shirts left to sell!');
    return { pay, tip, merch, recs, note: parts.join(' ') };
  }

  function gig(s, venueId, log, show) {
    const v = D.VENUES.find(x => x.id === venueId);
    if (!v || v.city !== s.city) return log.push("That venue isn't in this city."), null;
    if (!s.songs.length) return log.push('You need at least one song to play a gig.'), null;
    if (s.fame < v.minFame) return log.push(`${v.name} won't book you until you have ${v.minFame} fame.`), null;
    if (s.stormDay === s.day) return log.push('The storm shut every club down tonight. Try tomorrow.'), null;
    const c = city(s);
    const score = perform(s, c.fit[s.genre], show);
    const draw = clamp(0.3 + s.fame / (v.minFame * 1.5 + 40), 0.1, 1) * clamp(0.6 + score * 0.5, 0.5, 1.1);
    const fest = s.festivalUntil >= s.day ? 1.5 : 1;
    const cm = crowdMods(s);
    const crowd = Math.max(1, Math.round(Math.min(v.cap, v.cap * draw * fest * cm.mult * (s.hygiene <= 0 ? 0.75 : 1))));
    const gross = Math.round(crowd * c.ticket * v.cut * clamp(score, 0.2, 1.3));
    const money = settleShow(s, gross, crowd, score, log), pay = money.pay;
    const fameGain = r1((Math.sqrt(crowd) * 1.1 + crowd * 0.004) * score + 1);
    addFame(s, fameGain); s.gigs += 1; s.bestCrowd = Math.max(s.bestCrowd, crowd);
    moodShift(s, score > 0.7 ? 0.5 : score < 0.45 ? -0.5 : 0.1);
    s.lastShow = { day: s.day, venue: v.name, city: c.name, crowd, cap: v.cap, score10: showScore10(score, crowd / v.cap), best: setlist(s)[0].title, good: s.lastPerf.good, bad: s.lastPerf.bad };
    log.push(`Gig at ${v.name}: ${crowd} people. ${verdictFor(score)} +${fameGain} fame. ${cm.note}${money.note}`);
    hallCheck(s, log);
    return { crowd, score: r1(score * 100) / 100, pay, fameGain, fee: gross, tip: money.tip, merch: money.merch, recs: money.recs, venue: { name: v.name, size: v.size, cap: v.cap } };
  }

  function legendShow(s, log, show) {
    const c = city(s), score = perform(s, 1.1, show);
    const cap = 60000, crowd = Math.round(Math.min(cap, 8000 + s.fame * 18) * clamp(0.75 + score * 0.2, 0.7, 1));
    const fee = Math.round(crowd * c.ticket * 2.5 * 0.5);
    const money = settleShow(s, fee, crowd, score, log);
    const fameGain = r1(Math.sqrt(crowd) * 0.5 * score + 5);
    addFame(s, fameGain); s.gigs += 1; s.legendShows += 1; s.bestCrowd = Math.max(s.bestCrowd, crowd);
    s.lastShow = { day: s.day, venue: `${c.name} Stadium`, city: c.name, crowd, cap, score10: showScore10(score, crowd / cap), best: setlist(s)[0].title, good: s.lastPerf.good, bad: s.lastPerf.bad, legend: true };
    log.push(`🌟 Legend show at ${c.name} Stadium: ${crowd.toLocaleString()} people came to see you one more time. +${fameGain} fame. ${money.note} (${D.LEGEND_SHOWS_PER_YEAR - s.legendShows} left this year)`);
    return { crowd, score: r1(score * 100) / 100, pay: money.pay, fameGain, venue: { name: `${c.name} Stadium · legend show`, size: 'Stadium', cap } };
  }

  function tourShow(s, log, show) {
    const T = s.tour;
    if (T.playedDay === s.day) return log.push("You already played tonight's set."), null;
    if (!s.songs.length) return log.push('You need songs to open a show.'), null;
    const match = D.GENRE_MATCH[T.genre][s.genre];
    const score = perform(s, match, show, true);
    // Openers play to a half-full room that fills as people arrive for the headliner
    const crowd = Math.max(1, Math.round(T.cap * clamp(0.3 + score * 0.35, 0.3, 0.85)));
    const fameGain = r1(((Math.sqrt(crowd) * 1.1 + crowd * 0.004) * score * match * 0.7) + 1);
    const insp = 0.3;
    const fee = Math.round(T.pay * (s.staff && s.staff.manager ? 1.2 : 1)), money = settleShow(s, fee, crowd, score, log), pay = money.pay;
    addFame(s, fameGain); s.gigs += 1; s.bestCrowd = Math.max(s.bestCrowd, crowd);
    s.stats.inspiration = r1(clamp(s.stats.inspiration + insp, 0, 10));
    T.playedDay = s.day; T.shows += 1; T.earned += pay;
    moodShift(s, score > 0.7 ? 0.4 : score < 0.45 ? -0.3 : 0.1);
    s.lastShow = { day: s.day, venue: `${city(s).name} ${T.venue}`, city: city(s).name, crowd, cap: T.cap, score10: showScore10(score, 0.5 + score * 0.3), best: setlist(s)[0].title, opener: T.headliner, match, headGenre: T.genre, good: s.lastPerf.good, bad: s.lastPerf.bad };
    const fitNote = match >= 1 ? '' : match >= 0.8 ? ` Their ${T.genre} fans warmed up to you.` : ` A ${T.genre} crowd wasn't sure what to make of you.`;
    log.push(`Opened for ${T.headliner} in ${city(s).name}: ${crowd.toLocaleString()} people. ${verdictFor(score)}${fitNote} +${fameGain} fame. Watching them play: +${insp} inspiration. ${money.note}`);
    hallCheck(s, log);
    return { crowd, score: r1(score * 100) / 100, pay, fameGain, fee, tip: money.tip, merch: money.merch, recs: money.recs, venue: { name: `${city(s).name} ${T.venue} · opening for ${T.headliner}`, size: T.venue, cap: T.cap } };
  }

  // show (optional) = how you played it yourself: { groove, order, encore }. Only the show actions use it.
  function doAction(state, id, arg, show) {
    const s = JSON.parse(JSON.stringify(state));
    const log = [];
    let result = null;
    const done = () => { s.log = [...log.map(t => `D${s.day} ${t}`), ...s.log].slice(0, 60); return { state: s, log, result }; };
    if (s.gameOver) { log.push('Game over. Start a new career.'); return { state: state, log, result }; }

    if (id === 'readPaper') { s.paperUnread = false; return done(); }
    if (id === 'choose') { choose(s, arg, log); return done(); }
    if (s.event && id !== 'buy') { log.push('Decide on the event first.'); return done(); }
    if (id === 'sleep') { sleep(s, log); return done(); }
    const TOUR_BLOCK = { planTour: "You're already on tour.", work: "You can't work shifts while you're on the road.", gig: "You're booked as an opener this week. No side gigs.",
      travel: 'The tour decides where you go next.', show: 'You see the headliner every night already.', move: "You can't move apartments from the road.",
      record: 'No studio time while you are on tour.', joinBand: 'Finish the tour before switching bands.', tourAccept: "You're already on a tour." };
    if (s.tour && TOUR_BLOCK[id]) { log.push(TOUR_BLOCK[id]); return done(); }
    const RETIRED_BLOCK = { work: "You're retired. No more day jobs.", gig: 'Retired legends only play legend shows now.', tourAccept: 'The band has retired from touring.',
      planTour: 'The band has retired from touring.', joinBand: "You're retired.", recruit: "You're retired." };
    if (s.retired && RETIRED_BLOCK[id]) { log.push(RETIRED_BLOCK[id]); return done(); }
    if ((id === 'tourAccept' || id === 'planTour') && s.day < (s.restUntil || 0)) { log.push(`You need ${s.restUntil - s.day} more days off the road first.`); return done(); }
    if (id === 'releaseSingle') { releaseSingle(s, arg, log); return done(); }
    if (id === 'hire') {
      if (arg !== 'manager' && arg !== 'soundTech') { log.push('Hire who?'); return done(); }
      s.staff = s.staff || {};
      if (s.staff[arg]) { log.push('Already on the payroll.'); return done(); }
      s.staff[arg] = true; log.push(arg === 'manager' ? '🤝 You hired a manager. They take 15% of your show money.' : `🎚️ You hired a sound tech: $${D.soundTechSalary(s.fame)} a week.`);
      return done();
    }
    if (id === 'fireStaff') { if (s.staff && s.staff[arg] && arg !== 'bus') { s.staff[arg] = false; log.push(`You let your ${D.STAFF[arg].name.toLowerCase()} go.`); } return done(); }
    if (id === 'breakUp') {
      if (!s.band.length) { log.push("There's no band to break up."); return done(); }
      if (s.tour) { log.push('Finish the tour first.'); return done(); }
      s.formerBands.push({ name: s.bandName || 'your old band', members: s.band.map(m => ({ ...m })), day: s.day, fame: Math.round(s.fame), genre: s.genre, how: 'broke up' });
      if (s.bandName) s.rivals.push({ name: s.bandName, genre: s.genre, home: 'nola', fame: Math.round(s.fame * 0.3), trend: -0.005, eu: 0 });
      log.push(`💔 You broke up ${s.bandName || 'the band'}. Everyone goes their own way. Maybe someday...`);
      s.band = []; s.bandName = null; for (const x of s.songs) x.band = 0; s.fame = r1(s.fame * 0.95);
      return done();
    }
    if (id === 'reunite' || id === 'declineReunion') {
      const o = s.reunionOffer;
      if (!o) { log.push('No reunion offer right now.'); return done(); }
      s.reunionOffer = null;
      if (id === 'declineReunion') { log.push(`You told ${o.name} no. Some doors should stay closed.`); return done(); }
      if (s.tour) { log.push('Finish the tour first.'); return done(); }
      const f = s.formerBands[o.idx];
      const back = f.members.filter(m => memberAge(s, m) < (m.retireAge || 65)).slice(0, D.MAX_BAND).map(m => ({ ...m, mood: 8, cohesion: Math.max(m.cohesion ?? 4, 7) }));
      if (s.band.length && s.bandName) s.formerBands.push({ name: s.bandName, members: s.band.map(m => ({ ...m })), day: s.day, fame: Math.round(s.fame), genre: s.genre, how: 'left for a reunion' });
      s.band = back; s.bandName = f.name; s.genre = f.genre || s.genre;
      s.rivals = s.rivals.filter(r => r.name !== f.name);
      s.formerBands.splice(o.idx, 1);
      s.reunion = { name: f.name, mult: o.mult, until: s.day + 56 };
      log.push(`🔥 ${f.name} is back together after ${o.yearsApart} years! For the next 2 years, reunion shows draw ${Math.round((o.mult - 1) * 100)}% bigger crowds and more fame.`);
      return done();
    }
    if (id === 'seenAwards') { s.awardsUnseen = false; return done(); }
    if (id === 'buyShirts') {
      const n = Number(arg);
      if (!s.merchUnlocked) { log.push('Draw 25 people at a show before anybody wants your shirt.'); return done(); }
      if (!D.SHIRT.packs.includes(n)) { log.push('Pick a pack size.'); return done(); }
      const cost = n * D.SHIRT.cost;
      if (s.money < cost) { log.push(`${n} shirts cost $${cost}.`); return done(); }
      s.money -= cost; s.shirts += n; log.push(`Printed ${n} T-shirts for $${cost}. You sell them for $${D.shirtPrice(s.fame)} each at shows.`);
      return done();
    }
    if (id === 'signLabel') {
      const o = s.labelOffers.find(x => x.id === arg);
      if (!o || s.label) { log.push('That offer is off the table.'); return done(); }
      s.label = { name: o.name, perRecord: o.perRecord, showCut: o.showCut, advance: o.advance, signedDay: s.day };
      s.money += o.advance; s.labelOffers = [];
      log.push(`🖋️ You signed with ${o.name}! $${o.advance.toLocaleString()} advance. They pay for your next albums, $${o.perRecord} per record sold each week, and $${o.showCut} per record you sell at shows.`);
      return done();
    }
    if (id === 'memberGear') {
      const m = s.band.find(b => b.id === arg);
      if (!m) { log.push("They're not in the band."); return done(); }
      if ((m.gear ?? 1) >= 5) { log.push(`${m.name} already has top-shelf gear.`); return done(); }
      const cost = memberGearCost(m.gear ?? 1);
      if (s.money < cost) { log.push(`New gear for ${m.name} costs $${cost}.`); return done(); }
      s.money -= cost; m.gear = (m.gear ?? 1) + 1; m.mood = r1(clamp(m.mood + 1, 0, 10));
      log.push(`Bought ${m.name} a new ${m.instrument.toLowerCase()} rig (gear ${m.gear}/5). They're thrilled.`);
      return done();
    }
    if (id === 'joinBand') {
      const o = (s.bandOffers || []).find(x => x.id === arg);
      if (!o) { log.push('That band found someone else.'); return done(); }
      if (s.fame < o.minFame) { log.push(`${o.name} wants someone with ${o.minFame} fame.`); return done(); }
      if (s.band.length && s.bandName) s.rivals.push({ name: s.bandName, genre: s.genre, home: 'nola', fame: Math.round(s.fame * 0.5), trend: 0.004 });
      if (s.band.length) log.push(`You left ${s.bandName || 'your band'}. ${s.band.map(b => b.name).join(', ')} will carry on without you.`);
      s.band = o.members.slice(0, D.MAX_BAND); s.bandName = o.name; s.genre = o.genre;
      const boost = Math.round(o.fame * 0.25); s.fame = r1(s.fame + boost);
      for (const x of s.songs) x.band = 0;
      s.bandOffers = s.bandOffers.filter(x => x.id !== o.id);
      log.push(`🎸 You joined ${o.name}! You're playing ${o.genre} now. Their fans bring +${boost} fame. New bandmates means rehearsing your songs together from scratch.`);
      return done();
    }
    if (id === 'planTour') {
      if (s.tour) { log.push("You're already on tour."); return done(); }
      let o; try { o = typeof arg === 'string' ? JSON.parse(arg) : arg; } catch (e) { o = null; }
      if (!o) { log.push('Plan the tour first.'); return done(); }
      planTour(s, o, log); return done();
    }
    if (id === 'refreshOpeners') { refreshOpeners(s); return done(); }
    if (id === 'tourQuit') {
      if (!s.tour) { log.push("You're not on a tour."); return done(); }
      log.push(`You left ${s.tour.headliner}'s tour early. Word gets around: -8 fame.`);
      s.fame = r1(Math.max(0, s.fame - 8)); s.tour = null; moodShift(s, -1); return done();
    }
    if (id === 'tourAccept') {
      const o = s.tourOffers.find(x => x.id === arg);
      if (!o) { log.push('That tour offer is gone.'); return done(); }
      if (s.fame < o.minFame) { log.push(`${o.headliner} wants an opener with ${o.minFame} fame.`); return done(); }
      if (!s.van) { log.push('You need a van to go on tour. Check the shop.'); return done(); }
      if (!s.songs.length) { log.push('Write some songs before you go on tour.'); return done(); }
      if (s.slot !== 0) { log.push('Tours leave in the morning.'); return done(); }
      if (s.money < o.gas) { log.push(`You need $${o.gas} for your share of gas on the first drive.`); return done(); }
      s.money -= o.gas;
      s.tour = { ...o, dayIndex: 0, playedDay: 0, missed: 0, shows: 0, earned: 0, gasPaid: o.gas };
      s.tourOffers = s.tourOffers.filter(x => x.id !== o.id);
      s.city = o.route[0];
      log.push(`🚐 You're opening for ${o.headliner} on a ${o.days}-show tour! First stop: ${city(s).name}. Gas share: $${o.gas}.`);
      return done();
    }
    if (id === 'move') {
      const h = D.HOMES.find(x => x.id === arg);
      if (!h || h.id === s.home) { log.push('Pick a different place.'); return done(); }
      if (s.money < h.fee) { log.push(`You can't afford the $${h.fee} move-in cost.`); return done(); }
      s.money -= h.fee; s.home = h.id; log.push(`Moved into the ${h.name}. Rent is now $${h.rent}/week.`); return done();
    }
    if (id === 'billboard') {
      const cost = D.billboardCost(s.billboards);
      if (s.money < cost) { log.push(`A billboard costs $${cost}.`); return done(); }
      const f = r1(cost / 60); s.money -= cost; s.billboards += 1; addFame(s, f, 'global');
      log.push(`Your face is on a billboard over the interstate. +${f} fame.`);
      if (!s.hallOfFame && s.fame >= D.FAME_HALL) { s.hallOfFame = true; log.push('🏆 You made the Hall of Fame!'); }
      return done();
    }
    if (id === 'record') {
      const fresh = s.songs.filter(x => !x.recorded);
      const cost = s.label ? 0 : D.albumCost(s.albums.length);
      if (fresh.length < 5) { log.push('An album needs 5 songs you haven\'t recorded yet.'); return done(); }
      if (s.slot !== 0) { log.push('Studio time takes the whole day. Book it in the morning.'); return done(); }
      if (s.money < cost) { log.push(`Studio time costs $${cost}.`); return done(); }
      const tracks = fresh.sort((a, b) => b.quality - a.quality).slice(0, 5);
      const rating = r1(tracks.reduce((a, x) => a + x.quality + x.player * 0.1, 0) / tracks.length);
      const n = s.albums.length + 1;
      const fame = r1(rating * 12 * (1 + s.albums.length * 0.4));
      const royalty = s.label ? 0 : Math.round(rating * (8 + s.fame * 0.06));
      const title = `${pick(s, D.SONG_A)} ${pick(s, ['Sessions', 'Nights', 'Tapes', 'Gospel', 'Hymns', 'Live in the Den'])}`;
      tracks.forEach(x => x.recorded = true);
      s.money -= cost; addFame(s, fame, 'global'); s.slot = 3; s.energy = clamp(s.energy - 4, 0, 10);
      s.albums.push({ n, title, rating, royalty, label: s.label ? s.label.name : null, day: s.day });
      s.lastAlbumDay = s.day;
      if (rating > ys(s).bestAlbum) { ys(s).bestAlbum = rating; ys(s).bestAlbumTitle = title; }
      log.push(s.label ? `Recorded album #${n}, "${title}" (${rating}★) for ${s.label.name}. They paid for the studio. +${fame} fame. Sales get paid weekly, and you can sell copies at shows.`
        : `Recorded album #${n}, "${title}" (${rating}★). +${fame} fame, about $${royalty}/day in royalties to start.`);
      if (!s.hallOfFame && s.fame >= D.FAME_HALL) { s.hallOfFame = true; log.push('🏆 You made the Hall of Fame!'); }
      return done();
    }
    if (id === 'buy') return buy(s, arg, log), done();
    if (id === 'shower') {
      if (s.city === 'nola' && s.showerBrokenDay === s.day) { log.push('No hot water today. The water heater is dead.'); return done(); }
      const cost = s.city === 'nola' ? 0 : 25;
      if (s.money < cost) { log.push("Can't afford a motel shower."); return done(); }
      s.money -= cost; s.hygiene = 10;
      log.push(cost ? 'Motel shower: $25. Worth it.' : 'Cold shower. The water heater is a liar.');
      return done();
    }
    if (id === 'recruit') return recruit(s, arg, log), done();
    if (id === 'fire') {
      const i = s.band.findIndex(b => b.id === arg);
      if (i >= 0) { log.push(`You let ${s.band.splice(i, 1)[0].name} go. The others are a little nervous.`); moodShift(s, -0.5); }
      return done();
    }

    if (!(id in SLOT_COST)) { log.push('Unknown action.'); return done(); }
    if (s.slot > 2) { log.push("It's late. Time to sleep."); return done(); }
    if (s.energy < SLOT_COST[id]) { log.push("You're too tired for that. Sleep or grab a coffee."); return done(); }

    switch (id) {
      case 'work': {
        if (s.fullTime) { log.push("You're a full-time musician now. No more day jobs."); return done(); }
        if (s.workedDay === s.day) { log.push('Your manager only gives you one shift a day.'); return done(); }
        s.workedDay = s.day;
        const perf = Number(arg); const mult = arg === undefined || !Number.isFinite(perf) ? 1 : 0.5 + clamp(perf, 0, 1) * 0.9;
        const pay = Math.round([45, 45, 60][s.slot] * (s.hunger <= 0 ? 0.5 : 1) * mult);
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
        s.lastSongDay = s.day;
        st.creativity = r1(clamp(st.creativity + 0.15, 0, 10));
        st.inspiration = r1(clamp(st.inspiration - 0.5, 0, 10));
        log.push(`You wrote "${title}" (${quality}★).`);
        break;
      }
      case 'rehearse': {
        const song = s.songs.find(x => x.id === arg);
        if (!song) { log.push('Pick a song to rehearse.'); return done(); }
        const hb = s.city === 'nola' ? home(s).rehearseBonus : 1;
        song.player = r1(clamp(song.player + (1.5 + s.stats.technique * 0.1) * hb, 0, 10));
        if (s.band.length && s.noBandDay !== s.day) { song.band = r1(clamp(song.band + 1.5 * hb, 0, 10)); growCohesion(s, 0.3); }
        s.lastPracticeDay = s.day;
        if (s.band.length) moodShift(s, s.hygiene <= 0 ? -0.3 : 0.2);
        log.push(`Rehearsed "${song.title}"${s.band.length ? ' with the band' : ''}.`);
        break;
      }
      case 'practice': {
        const gain = r1(Math.max(0.1, 0.45 * (1 - s.stats.technique / 12)));
        s.stats.technique = r1(clamp(s.stats.technique + gain, 0, 10));
        for (const x of s.songs) x.player = r1(clamp(x.player + 0.2, 0, 10));
        s.lastPracticeDay = s.day;
        log.push(`Scales in the kitchen. Technique +${gain}, and every song feels a bit smoother.`);
        break;
      }
      case 'listen': {
        const gain = r1(s.stats.inspiration >= 8 ? 0.2 : 0.5);
        s.stats.inspiration = r1(clamp(s.stats.inspiration + gain, 0, 10));
        s.stats.creativity = r1(clamp(s.stats.creativity + 0.05, 0, 10));
        if (!s.buff || s.buff.bonus < 0.05) s.buff = { name: 'In the groove', bonus: 0.05, until: s.day + 1 };
        log.push(`Spun some records on the porch. Inspiration +${gain}, and you're in the groove for your next gig.`);
        break;
      }
      case 'show': {
        if (s.slot !== 2) { log.push('Shows are at night.'); return done(); }
        const c = city(s);
        if (s.money < c.ticket) { log.push("Can't afford a ticket."); return done(); }
        s.money -= c.ticket;
        const gain = r1(0.8 + rng(s) * 0.6);
        s.stats.inspiration = r1(clamp(s.stats.inspiration + gain, 0, 10));
        s.buff = { name: 'Fired up', bonus: 0.12, until: s.day + 2 };
        log.push(`Caught a local band for $${c.ticket}. Inspiration +${gain}, and you're fired up: +12% on your next gig.`);
        break;
      }
      case 'tourShow': {
        if (!s.tour) { log.push("You're not on a tour."); return done(); }
        if (s.slot !== 2) { log.push('The doors open at night.'); return done(); }
        result = s.tour.kind === 'headline' ? headlineShow(s, log, show) : tourShow(s, log, show);
        if (!result) return done();
        break;
      }
      case 'legendShow': {
        if (!s.retired) { log.push('Legend shows are for after you retire.'); return done(); }
        if (s.slot !== 2) { log.push('Legend shows are at night.'); return done(); }
        if (s.legendYear !== year(s)) { s.legendYear = year(s); s.legendShows = 0; }
        if (s.legendShows >= D.LEGEND_SHOWS_PER_YEAR) { log.push(`You've played all ${D.LEGEND_SHOWS_PER_YEAR} legend shows this year.`); return done(); }
        if (!s.songs.length) { log.push('You need songs.'); return done(); }
        result = legendShow(s, log, show);
        break;
      }
      case 'gig': {
        if (s.slot !== 2) { log.push('Gigs happen at night.'); return done(); }
        result = gig(s, arg, log, show);
        if (!result) return done();
        break;
      }
      case 'travel': {
        const c = D.CITIES.find(x => x.id === arg);
        if (!c || c.id === s.city) { log.push('Pick a different city.'); return done(); }
        if (s.fame < c.fameReq) { log.push(`${c.name} unlocks at ${c.fameReq} fame.`); return done(); }
        const cost = travelCost(s, c);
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

  function travelCost(s, c) {
    const here = city(s);
    if (c.region === 'eu' || here.region === 'eu') return (c.region === 'eu') === (here.region === 'eu') ? 150 : D.EUROPE_FLIGHT;
    const base = Math.abs(c.travel - here.travel) || c.travel || 40; return s.van ? Math.round(base / 2) : base;
  }
  function buy(s, itemId, log) {
    if (itemId === 'bus') {
      s.staff = s.staff || {};
      if (s.staff.bus) return log.push('You already have the bus.');
      if (s.money < D.STAFF.bus.price) return log.push(`The tour bus costs $${D.STAFF.bus.price.toLocaleString()}.`);
      s.money -= D.STAFF.bus.price; s.staff.bus = true; return log.push('🚌 Bought a tour bus. Bunks, a tiny kitchen, and a bathroom nobody uses.');
    }
    if (itemId === 'van') {
      if (s.van) return log.push('You already have the van.');
      if (s.money < D.VAN.price) return log.push(`You can't afford the van ($${D.VAN.price}).`);
      s.money -= D.VAN.price; s.van = true; return log.push('Bought the van. It smells like old fries and freedom.');
    }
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
    if (!s.bandName) s.bandName = newBandName(s);
    log.push(`${r.name} (${r.instrument}) joined the band! They take an equal cut of gig pay.`);
  }

  // ---- fast-forward: play your usual routine until something needs you
  const MEALS = ['groceries', 'poboy', 'redbeans'];
  function autoEat(s, run) {
    if (s.hunger < 5) for (const id of MEALS) { const f = D.GROCERIES.find(x => x.id === id); if (s.money >= f.price + (id === 'groceries' ? 150 : 0)) { s = run('buy', id); break; } }
    if (s.hygiene < 4 && (s.city === 'nola' || s.money > 100)) s = run('shower');
    return s;
  }
  function autoDay(s, mode, run) {
    s = autoEat(s, run);
    const weakest = () => [...s.songs].sort((a, b) => (a.player + a.band) - (b.player + b.band))[0];
    let guard = 0;
    while (s.slot < 2 && guard++ < 4) {
      const reserve = s.tour || mode === 'routine' ? 4 : 0;
      const can = c => s.energy - c >= reserve || (s.energy >= c && mode === 'rest');
      const before = s.slot;
      if (mode === 'rest') s = run('listen');
      else if (!s.tour && !s.retired && !s.fullTime && s.workedDay !== s.day && s.money < E_rentOf(s) * 2 && can(3)) s = run('work');
      else if ((s.songs.length < 5 || s.stats.inspiration >= 4 || s.day - (s.lastSongDay || 0) > 14) && can(3)) s = run('write');
      else if (s.songs.length && can(2)) s = run('rehearse', weakest().id);
      else if (can(2)) s = run('practice');
      else s = run('listen');
      if (s.slot === before) break;
      s = autoEat(s, run);
    }
    if (s.slot <= 2 && mode !== 'rest') {
      while (s.slot < 2) { const b = s.slot; s = run('listen'); if (s.slot === b) break; }
      if (s.slot === 2) {
        if (s.tour) s = run('tourShow');
        else if (!s.retired && s.songs.length && s.energy >= 4) {
          const v = D.VENUES.filter(x => x.city === s.city && x.minFame <= s.fame).pop();
          if (v) s = run('gig', v.id);
        }
      }
    }
    s = autoEat(s, run);
    return run('sleep');
  }
  const E_rentOf = s => home(s).rent;
  function autoRun(state, opts) {
    const mode = opts.mode === 'rest' ? 'rest' : 'routine';
    const maxDays = clamp(Math.floor(opts.days || 7), 1, 56);
    let s = state; const all = [];
    const run = (id, arg) => { const r = doAction(s, id, arg); all.push(...r.log); s = r.state; return s; };
    const start = { day: s.day, money: s.money, fame: s.fame, eu: s.fameEU || 0, gigs: s.gigs };
    let stop = '';
    for (let d = 0; d < maxDays; d++) {
      if (s.gameOver) { stop = 'Game over.'; break; }
      if (s.event) { stop = 'Something happened that needs your decision.'; break; }
      const pre = { reunion: !!s.reunionOffer, awards: !!s.awardsUnseen, band: s.band.length, kicked: s.kickedOut, tour: !!s.tour, labels: (s.labelOffers || []).length, goals: Object.keys(s.goals || {}).length, retired: s.retired, sick: s.sickDays, hof: s.hallOfFame };
      s = autoDay(s, mode, run);
      s.paperUnread = false;
      if (opts.untilTourEnds && !s.tour) { stop = 'The tour is over.'; break; }
      if (s.gameOver) { stop = 'Game over.'; break; }
      if (s.event) { stop = 'Something happened that needs your decision.'; break; }
      if (s.kickedOut > pre.kicked) { stop = 'The band voted you out.'; break; }
      if (s.band.length < pre.band) { stop = 'Someone left the band.'; break; }
      if (pre.tour && !s.tour) { stop = 'The tour is over.'; break; }
      if ((s.labelOffers || []).length > pre.labels) { stop = 'A record label called.'; break; }
      if (s.reunionOffer && !pre.reunion) { stop = 'Your old band wants a reunion.'; break; }
      if (s.awardsUnseen && !pre.awards) { stop = `It's awards night: ${D.AWARDS_NAME}!`; break; }
      if (Object.keys(s.goals || {}).length > pre.goals || (s.hallOfFame && !pre.hof)) { stop = 'You reached a career goal!'; break; }
      if (s.retired && !pre.retired) { stop = 'The band retired.'; break; }
      if (s.sickDays > pre.sick) { stop = 'You got sick.'; break; }
      if (s.evictionWarning) { stop = "You couldn't make rent."; break; }
      if (s.hunger <= 1 && s.money < 6) { stop = "You're out of money for food."; break; }
    }
    const keep = /⚔️|🗡️|💥|📈|🎶|📨|🔥|🏆|🎉|📞|🖋️|👋|💔|🎩|🌅|🎆|🚐|🏁|🎟️|🇺🇸|🇪🇺|🌍|🤒|⚠️|📉|💿|Eviction|kicked|cancelled|left to join|left the band|joined|stranded|lost \$/;
    const highlights = all.filter(t => keep.test(t)).slice(-10);
    if (all.some(t => /No shirts left/.test(t))) highlights.push('👕 You ran out of T-shirts. Print more on the Band tab.');
    return { state: s, log: all, summary: { days: s.day - start.day, money: Math.round(s.money - start.money), fame: r1(s.fame - start.fame), eu: r1((s.fameEU || 0) - start.eu), shows: s.gigs - start.gigs, stop: stop || `${s.day - start.day} days went by.`, highlights } };
  }

  function loadGame(json) {
    try {
      const s = JSON.parse(json);
      if (!s || s.v !== VERSION || !s.stats || !Array.isArray(s.songs) || !Array.isArray(s.band)) return null;
      const out = { ...DEFAULTS(), ...s };
      out.band = out.band.map(b => ({ mood: 7, genre: out.genre, gear: 1, cohesion: 4, born: out.day - 28 * 28, retireAge: 65, ...b }));
      return out;
    } catch { return null; }
  }

  const API = { showOrder, setFlow, canEncore, topWeekly, crowdMods, nemesisWeekly, singlesWeekly, awardsNight, staffWeekly, reunionWeekly, releaseSingle, autoRun, estimateHeadline, refreshOpeners, openerBoost, checkGoals, addFame, age, memberAge, year, maxEnergy, freshnessWeekly, newYear, refreshLabelOffers, labelWeekly, settleShow, memberFit, memberGearCost, charts, showScore10, makeRivals, bandMood, refreshBandOffers, refreshTours, travelCost, royaltyTotal, home, newGame, doAction, rng, makeRecruit, recruitPool, venuesHere, gearMult, loadGame, setlist, VERSION };
  if (typeof module !== 'undefined') module.exports = API; else root.BS_ENGINE = API;
})(typeof window !== 'undefined' ? window : globalThis);

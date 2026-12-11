// Bandstand Star — game data. All names, venues and items are original.
const GENRES = ['Rock', 'Punk', 'Metal', 'Blues', 'Funk'];

// fit: how much each city's crowds like each genre (multiplier on performance)
const CITIES = [
  { id: 'nola', name: 'New Orleans', tier: 0, fameReq: 0, travel: 0, ticket: 12,
    fit: { Rock: 1.0, Punk: 0.95, Metal: 0.85, Blues: 1.15, Funk: 1.3 }, sky: '#3b1f4a' },
  { id: 'batonrouge', name: 'Baton Rouge', tier: 1, fameReq: 50, travel: 40, ticket: 10,
    fit: { Rock: 1.1, Punk: 0.9, Metal: 0.95, Blues: 1.15, Funk: 1.0 }, sky: '#4a2a1f' },
  { id: 'lafayette', name: 'Lafayette', tier: 1, fameReq: 50, travel: 50, ticket: 10,
    fit: { Rock: 0.95, Punk: 0.85, Metal: 0.8, Blues: 1.2, Funk: 1.15 }, sky: '#2f3d1f' },
  { id: 'houston', name: 'Houston', tier: 1, fameReq: 50, travel: 90, ticket: 15,
    fit: { Rock: 1.05, Punk: 1.0, Metal: 1.2, Blues: 1.1, Funk: 1.0 }, sky: '#1f3a4a' },
  { id: 'memphis', name: 'Memphis', tier: 1, fameReq: 50, travel: 110, ticket: 14,
    fit: { Rock: 1.05, Punk: 0.9, Metal: 0.9, Blues: 1.35, Funk: 1.15 }, sky: '#3a1f2a' },
  { id: 'austin', name: 'Austin', tier: 2, fameReq: 200, travel: 160, ticket: 20,
    fit: { Rock: 1.2, Punk: 1.15, Metal: 1.0, Blues: 1.1, Funk: 0.95 }, sky: '#4a3a1f' },
  { id: 'nashville', name: 'Nashville', tier: 2, fameReq: 200, travel: 170, ticket: 20,
    fit: { Rock: 1.15, Punk: 0.85, Metal: 0.8, Blues: 1.15, Funk: 0.9 }, sky: '#1f2a4a' },
  { id: 'atlanta', name: 'Atlanta', tier: 2, fameReq: 200, travel: 180, ticket: 22,
    fit: { Rock: 1.0, Punk: 1.05, Metal: 1.0, Blues: 0.95, Funk: 1.25 }, sky: '#2a1f4a' },
  { id: 'chicago', name: 'Chicago', tier: 3, fameReq: 600, travel: 320, ticket: 35,
    fit: { Rock: 1.1, Punk: 1.15, Metal: 1.05, Blues: 1.3, Funk: 1.0 }, sky: '#1f2f3a' },
  { id: 'la', name: 'Los Angeles', tier: 3, fameReq: 600, travel: 450, ticket: 45,
    fit: { Rock: 1.2, Punk: 1.2, Metal: 1.25, Blues: 0.9, Funk: 1.05 }, sky: '#4a1f3a' },
  { id: 'nyc', name: 'New York', tier: 3, fameReq: 600, travel: 420, ticket: 45,
    fit: { Rock: 1.15, Punk: 1.3, Metal: 1.0, Blues: 1.0, Funk: 1.15 }, sky: '#1f1f2a' },
  // Europe opens up after the Hall of Fame. Flights cost the same from anywhere in the US.
  { id: 'london', name: 'London', region: 'eu', tier: 4, fameReq: 1500, travel: 1200, ticket: 50,
    fit: { Rock: 1.2, Punk: 1.25, Metal: 1.0, Blues: 1.1, Funk: 0.95 }, sky: '#2a2f3a' },
  { id: 'paris', name: 'Paris', region: 'eu', tier: 4, fameReq: 1500, travel: 1200, ticket: 48,
    fit: { Rock: 1.05, Punk: 1.0, Metal: 0.9, Blues: 1.2, Funk: 1.25 }, sky: '#3a2a3f' },
  { id: 'berlin', name: 'Berlin', region: 'eu', tier: 4, fameReq: 1500, travel: 1200, ticket: 42,
    fit: { Rock: 1.05, Punk: 1.2, Metal: 1.25, Blues: 0.9, Funk: 1.0 }, sky: '#22262f' },
  { id: 'amsterdam', name: 'Amsterdam', region: 'eu', tier: 4, fameReq: 1500, travel: 1200, ticket: 45,
    fit: { Rock: 1.1, Punk: 1.05, Metal: 1.0, Blues: 1.1, Funk: 1.15 }, sky: '#1f2f3f' },
  { id: 'stockholm', name: 'Stockholm', region: 'eu', tier: 4, fameReq: 1500, travel: 1200, ticket: 46,
    fit: { Rock: 1.1, Punk: 1.0, Metal: 1.35, Blues: 0.9, Funk: 0.9 }, sky: '#1f2a3a' },
  { id: 'madrid', name: 'Madrid', region: 'eu', tier: 4, fameReq: 1500, travel: 1200, ticket: 40,
    fit: { Rock: 1.15, Punk: 1.05, Metal: 1.05, Blues: 1.0, Funk: 1.1 }, sky: '#4a2f1f' },
];

// Venue sizes by tier; each city gets a named set
const VENUE_TYPES = [
  { size: 'Dive bar', cap: 40, minFame: 0, cut: 0.6 },
  { size: 'Club', cap: 150, minFame: 30, cut: 0.55 },
  { size: 'Theater', cap: 800, minFame: 250, cut: 0.5 },
  { size: 'Arena', cap: 6000, minFame: 800, cut: 0.4 },
  { size: 'Stadium', cap: 30000, minFame: 1300, cut: 0.35 },
];

const VENUE_NAMES = {
  nola: ["Lucille's Back Room", 'The Wet Cat Lounge', 'Ironwork Hall', 'Crescent Arena', 'Levee Field'],
  batonrouge: ['Third Street Tap', 'The Red Stick Club', 'Capitol Playhouse', 'River Center Arena', 'Tiger Field'],
  lafayette: ['Boudin Bar & Stage', 'The Cypress Room', 'Vermilion Theater', 'Acadiana Dome', 'Prairie Grounds'],
  houston: ['Westheimer Icehouse', 'The Bayou Room', 'Montrose Theater', 'Gulf Coast Arena', 'Ship Channel Stadium'],
  memphis: ['Beale Back Door', 'The Pyramid Club', 'Main Street Playhouse', 'Riverside Arena', 'Delta Bowl'],
  austin: ["Sixth St. Shoebox", 'The Moonlight Tower', 'Congress Avenue Theater', 'Capital Arena', 'Hill Country Field'],
  nashville: ['Honky Hole', 'The Broadway Loft', 'Lower Broad Theater', 'Music City Arena', 'Cumberland Stadium'],
  atlanta: ['Little Five Basement', 'The Peachtree Room', 'Ponce Theater', 'Downtown Arena', 'Southern Dome'],
  chicago: ['Wicker Park Basement', 'The Lake Effect', 'Uptown Theater House', 'Lakeshore Arena', 'Windy Field'],
  la: ['Sunset Strip Closet', 'The Palm Room', 'Hollywood Hall', 'Pacific Arena', 'Canyon Bowl'],
  london: ['Camden Cellar', 'The Lock Tavern Room', 'Southbank Hall', 'Thames Arena', 'Wembley Fields'],
  paris: ['Cave Pigalle', 'Le Petit Néon', 'Théâtre du Canal', 'Arena Seine', 'Stade de la Lune'],
  berlin: ['Kreuzberg Keller', 'Club Spree', 'Tempelhof Halle', 'Berlin Ostarena', 'Olympiafeld'],
  amsterdam: ['De Kelder', 'Paradijs Club', 'Canal Theater', 'Amstel Arena', 'Polder Stadium'],
  stockholm: ['Södermalm Källare', 'Klubb Norr', 'Skeppsholm Teater', 'Nordic Arena', 'Friends Fields'],
  madrid: ['Sótano Malasaña', 'Sala Luna', 'Teatro Gran Vía', 'Arena Castellana', 'Estadio del Sol'],
  nyc: ['Bowery Basement', 'The Subway Car', 'Broadway Music Hall', 'Five Boroughs Arena', 'Meadowlands Field'],
};

const VENUES = [];
for (const c of CITIES) {
  VENUE_NAMES[c.id].forEach((name, i) => {
    const t = VENUE_TYPES[i];
    VENUES.push({ id: `${c.id}-${i}`, city: c.id, name, size: t.size, cap: t.cap, minFame: t.minFame, cut: t.cut });
  });
}

// Gear: tier 1 is the starter you own. Price, stars and a deadpan note.
const GEAR = [
  { id: 'inst1', slot: 'instrument', tier: 1, name: 'Pawnshop Special', price: 0, stars: 1,
    desc: 'Came with a sticker from a band nobody remembers. Stays in tune for about one song.' },
  { id: 'inst2', slot: 'instrument', tier: 2, name: 'Bayou Starliner', price: 500, stars: 2,
    desc: 'Honest, sturdy, boring. The sedan of instruments.' },
  { id: 'inst3', slot: 'instrument', tier: 3, name: 'Magnolia Custom', price: 1500, stars: 3,
    desc: 'People at the bar ask what it is. That is half the point.' },
  { id: 'inst4', slot: 'instrument', tier: 4, name: 'Delta Royale', price: 4000, stars: 4,
    desc: 'Hand-finished by a man who will not tell you his name.' },
  { id: 'inst5', slot: 'instrument', tier: 5, name: 'The Gilded Gator', price: 10000, stars: 5,
    desc: 'Costs more than your car. Sounds better than your car, too.' },
  { id: 'amp1', slot: 'amp', tier: 1, name: 'Hand-me-down Practice Amp', price: 0, stars: 1,
    desc: 'Buzzes when the fridge kicks on.' },
  { id: 'amp2', slot: 'amp', tier: 2, name: 'Streetcar 30', price: 400, stars: 2,
    desc: 'Loud enough to annoy the neighbors. A big step up.' },
  { id: 'amp3', slot: 'amp', tier: 3, name: 'Second Story Stack', price: 1200, stars: 3,
    desc: 'Needs two people and a bad back to carry up stairs.' },
  { id: 'amp4', slot: 'amp', tier: 4, name: 'Thunderhead 100', price: 3500, stars: 4,
    desc: 'Rattles the glasses behind the bar on purpose.' },
  { id: 'amp5', slot: 'amp', tier: 5, name: 'Hurricane Wall', price: 9000, stars: 5,
    desc: 'Named after a weather event. Comes with a liability waiver.' },
];

const GROCERIES = [
  { id: 'redbeans', name: 'Red Beans Plate', price: 6, hunger: 4, desc: 'Monday special, any day of the week.' },
  { id: 'poboy', name: 'Fried Shrimp Po-boy', price: 12, hunger: 7, desc: 'Dressed. Crumbs end up in the guitar case.' },
  { id: 'groceries', name: 'Week of Groceries', price: 35, hunger: 10, desc: 'Rice, eggs, hot sauce and good intentions.' },
  { id: 'coffee', name: 'Chicory Coffee', price: 3, energy: 2, desc: 'Strong enough to rehearse after a double.' },
  { id: 'scratch5', name: 'Lucky Pelican Scratch-off', price: 5, scratch: 'small',
    desc: 'Could make you rich. A stack of them definitely makes you broke.' },
  { id: 'scratch20', name: 'Gold Rush 7s Scratch-off', price: 20, scratch: 'big',
    desc: 'Four times the price, four times the regret.' },
];

// [chance, payout] rows; expected value just under the ticket price
const SCRATCH_TABLES = {
  small: [[0.0003, 5000], [0.0015, 500], [0.018, 50], [0.05, 15], [0.18, 5]],
  big: [[0.0002, 50000], [0.002, 2000], [0.02, 200], [0.08, 40], [0.2, 20]],
};

const INSTRUMENTS = ['Guitar', 'Bass', 'Drums', 'Keys', 'Vocals', 'Horns'];

const FIRST_NAMES = ['Dee', 'Rory', 'Junie', 'Marcus', 'Tasha', 'Beau', 'Lyle', 'Nadine', 'Theo', 'Simone',
  'Earl', 'Paz', 'Gus', 'Ivy', 'Dante', 'Remy', 'Coco', 'Wade', 'Odessa', 'Hank', 'Lulu', 'Raf', 'Birdie', 'Sal'];
const NICKS = ['Two-Strings', 'Sticks', 'Low End', 'Big Hat', 'Shades', 'Late Again', 'Lefty', 'Tex',
  'Brass', 'Biscuit', 'Smokey', 'Doc', 'Static', 'Chug', 'Slim', 'Pockets'];

const SONG_A = ['Levee', 'Neon', 'Streetcar', 'Midnight', 'Busted', 'Crawfish', 'Humidity', 'Rent Check',
  'Hurricane', 'Second-Hand', 'Backbeat', 'Gutter', 'Satellite', 'Fever', 'Ferry', 'Pothole', 'Gasoline', 'Sweet Tea'];
const SONG_B = ['Blues', 'Riot', 'Heart', 'Shuffle', 'Highway', 'Lullaby', 'Breakdown', 'Ghost', 'Parade',
  'Static', 'Prayer', 'Hangover', 'Swamp', 'Thunder', 'Romance', 'Alibi', 'Jukebox', 'Lights'];

const RENT = 300;
const START_MONEY = 400;
const FAME_HALL = 1500;
const SLOTS = ['Morning', 'Afternoon', 'Night'];
const MAX_BAND = 3; // bandmates besides you

const DATA = { GENRES, CITIES, VENUES, GEAR, GROCERIES, SCRATCH_TABLES, INSTRUMENTS, FIRST_NAMES, NICKS,
  SONG_A, SONG_B, RENT, START_MONEY, FAME_HALL, SLOTS, MAX_BAND };
if (typeof module !== 'undefined') module.exports = DATA; else globalThis.BS_DATA = DATA;

// ---- v1.1: homes, van, albums, billboards, minigame jobs
const HOMES = [
  { id: 'room', name: 'Mid-City back room', rent: 300, fee: 0, insp: 0, hygieneOnSleep: false, rehearseBonus: 1,
    desc: 'Window unit, roommate who works nights, one outlet that works.' },
  { id: 'shotgun', name: 'Marigny shotgun double', rent: 700, fee: 700, insp: 0.3, hygieneOnSleep: true, rehearseBonus: 1.2,
    desc: 'High ceilings, a porch, and hot water most days. Neighbors who clap from their stoop.' },
  { id: 'house', name: 'Garden District walk-up', rent: 1800, fee: 3000, insp: 0.6, hygieneOnSleep: true, rehearseBonus: 1.5,
    desc: 'A real practice room. The landlord asks for your autograph instead of the rent being late.' },
];
const VAN = { price: 2500, desc: 'A rust-colored cargo van with a working AC on one side. Halves travel costs and keeps your gear from being stolen.' };
const albumCost = n => 2000 + 2500 * n;
const billboardCost = n => Math.round(1500 * Math.pow(1.4, n));
const JOBS = [
  { id: 'bar', name: 'Bar Rush', desc: 'Tap the glasses before they hit the floor.' },
  { id: 'records', name: 'Record Store Sort', desc: 'Send each record to the right genre bin.' },
  { id: 'barista', name: 'Barista', desc: 'Build each order in the right order before the customer walks out.' },
];
const INGREDIENTS = ['Espresso', 'Chicory', 'Cold brew', 'Hot water', 'Steamed milk', 'Cold milk', 'Foam', 'Ice', 'Chocolate', 'Caramel'];
const DRINKS = [
  { name: 'Café au lait', recipe: ['Chicory', 'Steamed milk'] },
  { name: 'Americano', recipe: ['Espresso', 'Hot water'] },
  { name: 'Latte', recipe: ['Espresso', 'Steamed milk', 'Foam'] },
  { name: 'Cappuccino', recipe: ['Espresso', 'Foam', 'Foam'] },
  { name: 'Mocha', recipe: ['Chocolate', 'Espresso', 'Steamed milk'] },
  { name: 'Caramel latte', recipe: ['Caramel', 'Espresso', 'Steamed milk'] },
  { name: 'Iced coffee', recipe: ['Ice', 'Cold brew', 'Cold milk'] },
  { name: 'Iced chicory', recipe: ['Ice', 'Chicory', 'Cold milk'] },
  { name: 'Iced mocha', recipe: ['Ice', 'Chocolate', 'Espresso', 'Cold milk'] },
];
Object.assign(DATA, { HOMES, VAN, albumCost, billboardCost, JOBS, INGREDIENTS, DRINKS });

// ---- v1.3: opening-act tours
// How well a headliner's crowd takes to your genre (row = headliner genre, col = yours)
const GENRE_MATCH = {
  Rock:  { Rock: 1, Punk: 0.85, Metal: 0.85, Blues: 0.85, Funk: 0.7 },
  Punk:  { Rock: 0.85, Punk: 1, Metal: 0.8, Blues: 0.55, Funk: 0.6 },
  Metal: { Rock: 0.85, Punk: 0.8, Metal: 1, Blues: 0.55, Funk: 0.5 },
  Blues: { Rock: 0.85, Punk: 0.55, Metal: 0.55, Blues: 1, Funk: 0.85 },
  Funk:  { Rock: 0.7, Punk: 0.6, Metal: 0.5, Blues: 0.85, Funk: 1 },
};
const HEADLINER_A = ['Velvet', 'Rusted', 'Midnight', 'Copper', 'Hollow', 'Electric', 'Gator', 'Saint', 'Thunder', 'Bayou',
  'Broken', 'Golden', 'Static', 'Wild', 'Iron', 'Crooked', 'Neon', 'Sugar', 'Ghost', 'Lone Star'];
const HEADLINER_B = ['Kings', 'Saints', 'Riot', 'Hounds', 'Prophets', 'Mavericks', 'Engines', 'Choir', 'Wolves', 'Daughters',
  'Outlaws', 'Machine', 'Revival', 'Parade', 'Brothers', 'Cartel', 'Swamp Rats', 'Society', 'Comets', 'Undertow'];
// What each level of headliner offers. Tier = which cities the tour hits.
const TOUR_TIERS = [
  { tier: 1, minFame: 40, venue: 'Theater', cap: 700, days: [3, 6], pay: [70, 160], gas: [35, 60] },
  { tier: 2, minFame: 200, venue: 'Arena', cap: 4000, days: [4, 9], pay: [250, 700], gas: [55, 100] },
  { tier: 3, minFame: 600, venue: 'Stadium', cap: 20000, days: [6, 14], pay: [1200, 4000], gas: [90, 160] },
];
Object.assign(DATA, { GENRE_MATCH, HEADLINER_A, HEADLINER_B, TOUR_TIERS });

// ---- v1.4: sound engineer, merch, record labels
const ENGINEER_TIP = { rate: 0.10, max: 250 };
const SHIRT = { cost: 5, unlockCrowd: 25, packs: [25, 50, 100, 250] };
const shirtPrice = fame => fame >= 1000 ? 35 : fame >= 600 ? 30 : fame >= 200 ? 25 : 20;
const LABELS = [
  { id: 'crescent', name: 'Crescent Moon Records', minCrowd: 250, advance: [1500, 3000], perRecord: 1, showCut: 5,
    desc: 'A scrappy local label run out of a former laundromat on St. Claude.' },
  { id: 'gulf', name: 'Gulfstream Music Group', minCrowd: 1500, advance: [8000, 15000], perRecord: 2, showCut: 7,
    desc: 'A national label with radio connections and a very long contract.' },
];
Object.assign(DATA, { ENGINEER_TIP, SHIRT, shirtPrice, LABELS });

// ---- v1.5: ages, years and retirement
const DAYS_PER_YEAR = 28;          // one game year = 4 weeks
const START_AGE = 22;
const CAREER_YEARS = 40;            // the band retires after this many years...
const RETIRE_AGE = 65;              // ...or when you reach this age
const LEGEND_SHOWS_PER_YEAR = 4;    // farewell/reunion shows allowed each year after retiring
Object.assign(DATA, { DAYS_PER_YEAR, START_AGE, CAREER_YEARS, RETIRE_AGE, LEGEND_SHOWS_PER_YEAR });

// ---- v1.6: headline tours, openers, festivals, Europe and world charts
// fameReq = recommended fame. You can book at half that, but expect empty seats and a loss.
const HEADLINE_TYPES = [
  { id: 'bars', name: 'Bars', venue: 'Bar', cap: 80, minFame: 60, ticketMult: 1, prod: 40, gas: 40, fameMult: 0.6, size: 'Dive bar', van: true },
  { id: 'clubs', name: 'Clubs', venue: 'Club', cap: 350, minFame: 120, ticketMult: 1.3, prod: 250, gas: 50, fameMult: 0.8, size: 'Club', van: true },
  { id: 'theaters', name: 'Theaters', venue: 'Theater', cap: 1800, minFame: 300, ticketMult: 2, prod: 4000, gas: 120, fameMult: 0.9, size: 'Theater' },
  { id: 'outdoor', name: 'Outdoor amphitheaters', venue: 'Amphitheater', cap: 9000, minFame: 700, ticketMult: 3, prod: 40000, gas: 250, fameMult: 1, size: 'Stadium' },
  { id: 'arenas', name: 'Arenas', venue: 'Arena', cap: 16000, minFame: 1100, ticketMult: 4, prod: 90000, gas: 400, fameMult: 1, size: 'Arena' },
  { id: 'stadiums', name: 'Stadiums', venue: 'Stadium', cap: 55000, minFame: 1800, ticketMult: 5, prod: 350000, gas: 800, fameMult: 1.1, size: 'Stadium' },
  { id: 'festival', name: 'Touring festival', venue: 'Festival', cap: 40000, minFame: 800, ticketMult: 0, prod: 0, gas: 300, fameMult: 1.2, size: 'Stadium', festival: true },
];
const TOUR_LENGTHS = [3, 5, 8, 12];
const FESTIVAL_NAMES = ['Swamp Stomp Tour', 'Big Sky Noise Caravan', 'Hurricane Season Fest', 'Coast to Coast Riot', 'Lowlands Roadshow', 'Midsummer Thunder Tour'];
const EUROPE_FLIGHT = 1200;
Object.assign(DATA, { HEADLINE_TYPES, TOUR_LENGTHS, FESTIVAL_NAMES, EUROPE_FLIGHT });
const EURO_A = ['Fjordlys', 'Les Fantômes', 'Velvet Tram', 'Kaiserhof', 'Blue Canal', 'Midnattsljus', 'Los Perros del Sur', 'Rauschen', 'Café Riot', 'Grey Harbour', 'Neon Kathedrale', 'La Brume'];
const EURO_B = ['Collective', 'Orchestra', 'Brigade', 'Society', 'Express', 'Kids', 'Engine', 'Club', 'Machine', 'Choir'];
Object.assign(DATA, { EURO_A, EURO_B });

// ---- v1.7: full-time musicians and fast-forward
const FULL_TIME_FAME = 200;   // at this fame (or with a record deal) you quit your day job for good
Object.assign(DATA, { FULL_TIME_FAME });

// ---- v1.8: nemesis, singles, awards, crew, reunions
const NEMESIS_FAME = 150;
const NEMESIS_QUOTES = [
  '{you}? My grandmother plays tighter sets, and she plays the spoons.',
  'We saw {you} last week. The opening act was better, and there was no opening act.',
  "Tell {you} we're coming to their town next. They should probably stay home.",
  '{you} wrote one good song and have been rewriting it ever since.',
  "We don't have a feud with {you}. You need two real bands for a feud.",
  "{you}'s fans are fine people. We're taking them anyway.",
];
const SINGLE_PROMO = 300;           // self-released singles cost this much to push to radio
const SINGLE_GAP_DAYS = 14;         // one single every two weeks
const AWARDS_NAME = 'The Golden Riffs';
const STAFF = {
  manager: { name: 'Manager', cut: 0.15, desc: 'Takes 15% of your show money. Keeps the band calmer, gets you 20% more on support tours, and reprints T-shirts when you run low.' },
  soundTech: { name: 'Sound tech', desc: 'Paid weekly. Your shows sound about 8% better.' },
  bus: { name: 'Tour bus', price: 60000, desc: 'Tour travel costs 30% less, and you need half as much rest after tours.' },
};
const soundTechSalary = fame => Math.min(3000, 150 + Math.round(fame * 0.5));
const REUNION_GAP_DAYS = 56;        // two years apart before a reunion makes sense
Object.assign(DATA, { NEMESIS_FAME, NEMESIS_QUOTES, SINGLE_PROMO, SINGLE_GAP_DAYS, AWARDS_NAME, STAFF, soundTechSalary, REUNION_GAP_DAYS });

// ---- v1.9: late-game balance
const TOP_DECAY_FLOOR = 2000;     // fame above this slowly fades every week (1%): you have to keep earning it
const UPKEEP_FAME = 1000;         // above this fame you pay weekly for security, lawyers and staff
const upkeepCost = fame => fame > UPKEEP_FAME ? Math.round((fame - UPKEEP_FAME) * 12) : 0;
Object.assign(DATA, { TOP_DECAY_FLOOR, UPKEEP_FAME, upkeepCost });

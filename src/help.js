// Bandstand Star — in-game help guide.
// KEEP THIS UP TO DATE: every change to gameplay must update the matching section here
// and add a line to WHATS_NEW (see CLAUDE.md).
(function (root) {
  const UPDATED = 'December 29, 2026';

  const WHATS_NEW = [
    'Music and sound effects now have their own switches on every screen, and the crowd reacts between songs, after encores and on awards night.',
    'More sound: every genre\'s music now has a second half, day-job minigames and the end of a career have their own tunes, and the crowd murmurs before a show and boos a bad one.',
    'Play your own shows: put your songs in order, tap along to the beat, and risk an encore. Quick show is still there if you just want the result.',
    'Late-game balance: big fame fades unless you keep earning it, stars pay weekly upkeep, a long-reigning #1 attracts breakout bands and a stronger nemesis, and awards are much harder to win.',
    'Nemesis: a rival band shadows your fame, trash-talks you in the paper, steals crowds and poaches unhappy bandmates.',
    'Singles: release songs to radio, climb the weekly singles chart, and earn a signature hit.',
    'The Golden Riffs: a yearly awards night judged on your past year.',
    'Crew: hire a manager and a sound tech, and buy a tour bus.',
    'Breakups and reunions: break up the band, then get back together years later for nostalgia crowds.',
    'Fast-forward: run your week, play out a whole tour, or take time off in one tap. It stops when something needs you.',
    'Once you hit 200 fame or sign a record deal, you quit your day job for good.',
    'Careers that last a lifetime: years and ages, rest breaks for older players, retirement at 65 or after 40 years, and legend shows after that.',
    'Fame fades if you stop putting out new music, and the band revolts over bad reviews, money losses and falling chart spots.',
    'Book your own headline tours: bars, clubs, theaters, outdoor amphitheaters, arenas, stadiums or a touring festival, with a hired opening band.',
    'After the Hall of Fame: tour Europe, and chase #1 in America, then Europe, then the world.',
    'Show money: the sound engineer gets a 10% tip (up to $250), T-shirt sales at shows, and record label deals with weekly sales and records sold at shows.',
    'The Daily Riff now looks like a real newspaper, with a masthead, a press photo of your band, a Riff Rating, charts and classified ads.',
    'Bandmates now have their own technique, gear and cohesion scores and a specialty genre. You can buy them better gear.',
    'The Daily Riff reviews now spell out what was good and what was bad about your show.',
    'This help guide.',
    'The Daily Riff: show reviews and national and New Orleans charts every morning after you play.',
    'Band moods, members leaving for other bands, getting voted out, and joining other bands.',
    'Opening-act tours with real headliners from the charts.',
  ];

  const SECTIONS = [
    { title: 'The goal', body: [
      'You arrive in New Orleans at 22, broke, with a pawnshop instrument and $400. Build a band, write songs, play gigs and climb to the Hall of Fame at 1,500 fame.',
      'After the Hall of Fame the goals keep going: become #1 in America, then #1 in Europe, then #1 in the world. Your progress shows in the Career goals card on the Today tab.',
      'Pay rent every 7 days. Miss rent once and you get an eviction warning. Miss it twice in a row and the game is over.',
      'The game saves itself on your phone after every tap. Today → New career wipes the save and starts over.',
    ] },
    { title: 'Years, ages and retirement', body: [
      'One game year is 4 weeks (28 days). You start at 22, and every bandmate has their own age.',
      'After 45, whoever is oldest in the band needs days off the road after each tour (more the older they are) before the next one can start.',
      'In your late 50s and 60s your daily energy goes down a little.',
      'Bandmates retire around 62–68. They leave the band at the start of a new year.',
      'The band retires after 40 years, or when you turn 65, whichever comes first. After that, regular gigs, tours and day jobs end, but you can play up to 4 huge legend shows a year in any city. Tap Career summary to see your whole career.',
    ] },
    { title: 'Staying popular', body: [
      'Nobody stays on top forever. Once you have 50+ fame, going more than 3 weeks without writing a new song makes fame slip every rent day. At 300+ fame, going more than 8 weeks (2 years) without a new album does too.',
      'Rival bands rise and fall, the biggest ones slowly fade, and new young bands break into the charts every year.',
      'Above 2,000 fame, 1% of everything over 2,000 fades every rent day, in America and Europe. You have to keep earning it with shows, singles and albums.',
      'Above 1,000 fame, you pay weekly upkeep for security, lawyers and staff ($12 for every fame point over 1,000). If it puts you in the red, the band gets nervous.',
      'If you stay #1 in America for 6+ weeks, a breakout band can explode out of nowhere and race up the charts for a couple of months, and your nemesis gets stronger the longer you stay on top.',
    ] },
    { title: 'Fast-forward', body: [
      'The Fast-forward buttons on the Today tab play your usual routine for you so a 40-year career doesn\'t take forever.',
      'Run my week: 7 days of eating, showering, writing when inspired, rehearsing your weakest songs, working a shift if money is tight, and playing the biggest gig you can book each night.',
      'Play out the tour: plays every remaining tour show. Take time off: rest days with records and no shows (a week, or a whole year of 4 weeks). Good for rest breaks and retirement.',
      'Fast-forward stops early when something needs you: an event choice, a bandmate leaving, getting voted out, a label calling, the tour ending, a career goal, getting sick, missing rent, or running out of food money. Then you get a summary.',
      'It never plays minigames or makes big decisions for you. Buying gear, booking tours, signing deals and recording albums are still up to you.',
    ] },
    { title: 'Days, time and energy', body: [
      'Every day has three parts: Morning, Afternoon and Night. Most actions use up one part of the day.',
      'Energy (0–10) refills when you sleep. Costs: work 3, write 3, play a gig 4, opening set on tour 3, rehearse 2, practice 2, see a show 1, travel 1, listen to records 0.',
      'After Night you can only sleep. Sleep any time to skip to the next morning.',
      'Shopping, showering and recruiting are free: they don\'t use any time.',
    ] },
    { title: 'Hunger, hygiene and getting sick', body: [
      'Hunger and hygiene each drop by 1 with every action, and hunger drops by 2 overnight.',
      'Eat from the Shop → Corner store: red beans (+4), a po-boy (+7), a week of groceries (+10). Chicory coffee gives +2 energy.',
      'Shower on the Today tab. It\'s free at home and $25 at a motel anywhere else. Nicer apartments let you wake up clean.',
      'Hunger at 0: gigs go badly and shifts pay half. Go to bed hungry and you get a warning. Do it two nights in a row and you get sick: you lose a whole day in bed and wake up weak.',
      'Hygiene at 0: smaller crowds, and nobody will join your band.',
    ] },
    { title: 'Your stats', body: [
      'Creativity: makes better songs. It grows a little each time you write.',
      'Inspiration: also makes better songs, but writing uses some up. Refill it by seeing shows, listening to records, nicer apartments, some events, and on tour watching the headliner.',
      'Technique: makes every show better. Raise it with Practice. It grows fast when you\'re green and slowly near the top. If you go 3 days without practicing, rehearsing or gigging, it gets rusty and drops 0.1 a night.',
      'Luck: nudges gig results and scratch-off odds.',
    ] },
    { title: 'Day jobs', body: [
      'Work a shift pays rent while you build up. It pays $45 in the morning or afternoon and $60 at night. You only get one shift a day, and none while you\'re on tour.',
      'Once you reach 200 fame or sign with a record label, you quit your day job for good. You\'re a full-time musician.',
      'Quick shift: normal pay, no game.',
      'Bar Rush (10 seconds): tap the glasses before they hit the floor. Spills cost you.',
      'Record Store Sort (12 seconds): tap the genre bin that matches the label. Ignore the record\'s color; it\'s there to trick you. Wrong bins count double against you.',
      'Barista (25 seconds): a customer orders a drink and the recipe shows in numbered steps. Tap the ingredients in that order. A wrong one dumps the cup. If the patience bar runs out, they walk. About 8 drinks gets top pay.',
      'Minigames pay from half to 1.4× a normal shift, depending on how you do.',
    ] },
    { title: 'Songs and rehearsal', body: [
      'Write a song (Today tab): quality is 0.5–5 stars, from your creativity, inspiration and a bit of luck.',
      'Every song has two practice levels. "You" is how well you know it; rehearsing and practicing raise it. "Band" is how tight the band is on it; only rehearsing with bandmates raises it.',
      'Your 5 best songs are your setlist. Songs with low stars or low practice drag the show down, and The Daily Riff will call them out by name.',
      'Albums (Songs tab): need 5 songs you haven\'t recorded yet and take a whole day, starting in the morning. You get fame right away plus royalties every morning that slowly fade. Each album costs more than the last.',
    ] },
    { title: 'Gigs', body: [
      'Gigs are at Night. Go to the City tab and pick a venue. The bigger the room, the more fame it needs: dive bar 0, club 30, theater 250, arena 800, stadium 1,300.',
      'A great show comes from: good songs, knowing them well, band cohesion, technique, good gear, a full band, a crowd that likes your genre, being fed and clean, and being fired up from seeing a show.',
      'Each city likes some genres more than others; the City tab tells you.',
      'Show money: from every show fee, 10% (up to $250) goes to the sound engineer as a tip. The rest is split evenly between you and your bandmates. Merch and record sales come on top.',
      'Every gig, tour show and legend show lets you pick Play the show or Quick show. See Playing the show.',
      'Storms cancel every gig that night. Festival weekends bring 1.5× crowds for 3 nights.',
    ] },
    { title: 'Playing the show', body: [
      'Quick show skips the tapping and counts as an average night, so it never helps or hurts you. Fast-forward always does this.',
      'Play the show: you tap along to your opener, one song from the middle and your closer. It takes about 25 seconds.',
      'Notes fall down three lanes. Tap a lane when its note reaches the box at the bottom. On a computer, use the left, down and right arrow keys, or A, S and D.',
      'Your timing makes the show up to 10% better, or up to 10% worse if you miss everything. Tapping when there is no note costs you a little, so mashing doesn\'t work.',
      'Songs you know well give you more room for error, so rehearsing makes the tapping easier.',
      'Song order: your 5 best songs are the set, and you choose the order. A strong opener helps and a strong closer helps twice as much, worth up to 3% either way. Closing with the same song two shows in a row counts for less, unless it\'s your signature hit.',
      'Encore: with timing of 60% or better, the crowd wants one more. The encore is busier and less forgiving. Reach 70% timing and the whole show gets 5% better. Fall below 45% and it gets 5% worse. You can always say good night instead. Opening acts don\'t get encores.',
      'Skip the rest ends the show early: what you already played counts, and the rest counts as average.',
    ] },
    { title: 'Your nemesis', body: [
      'Around 150 fame, one rival band calls you out and becomes your nemesis. Their fame shadows yours, sometimes ahead and sometimes behind, so staying on top takes work.',
      'Each week they play a different city. If they\'re in your city, your shows draw 25% smaller crowds (the City tab tells you). Go somewhere else or wait them out.',
      'They try to poach bandmates whose mood is below Happy. Their trash talk runs in the paper\'s Feud Watch box.',
      'After about 3 years they may break up. A new nemesis shows up a couple of years later.',
    ] },
    { title: 'Singles and your signature hit', body: [
      'On the Songs tab, release any song as a single, one every 2 weeks. It costs $300 for radio promotion unless you have a record label, which does it for free.',
      'Every rent day the singles chart comes out (Songs tab and The Daily Riff). Good songs that you know well chart higher; fame and a label help. Singles in the top 20 earn radio money and fame each week, then slowly fade.',
      'Your best-charting top-10 single becomes your signature hit. It\'s always in your setlist, and crowds are 10% bigger because people come to hear it.',
    ] },
    { title: 'The Golden Riffs (awards)', body: [
      'At the start of every year, The Golden Riffs judge your previous year in five categories: Best New Band (first 3 years, big growth), Song of the Year (your best single\'s peak), Album of the Year (your best album that year), Best Live Act (your average review score over at least 8 shows) and Band of the Year (your U.S. chart spot).',
      'Do well enough in a category and you\'re nominated, but winning is hard: even a #1 single or a #1 band only wins about a quarter to a third of the time, and voters get tired of repeat winners, so each past win in a category lowers your odds there. A great 40-year career wins roughly 10–20 trophies. When you lose, the paper names who beat you.',
      'Each win adds fame in America and Europe, and cheers up the band.',
    ] },
    { title: 'Crew', body: [
      'On the Band tab. Manager (from 100 fame): takes 15% of your show money, keeps the band a little happier every week, gets you 20% more on support tours, and reprints 100 T-shirts when you run low.',
      'Sound tech: paid every rent day (more as you get famous, up to $3,000). Every show is about 8% better. If you can\'t pay, they quit.',
      'Tour bus ($60,000): tour travel costs 30% less, and you need half the rest after tours. That matters a lot in your 50s and 60s.',
    ] },
    { title: 'Breakups and reunions', body: [
      'On the Band tab you can break up the band. Your songs stay with you, but the members go and you lose a little fame. Getting voted out also counts as a breakup.',
      'Two or more years later, your old band may want to reunite (only members who haven\'t retired). Reuniting replaces your current lineup, brings back their old genre, and for 2 years every show draws bigger crowds and earns more fame: 20% bigger after 2 years apart, up to double after 10 or more.',
    ] },
    { title: 'Merch and record deals', body: [
      'T-shirts: once a show draws 25 or more people, the Merch table opens on the Band tab. You print shirts in packs for $5 each, then sell them at every gig and tour show. They sell for $20 at first, $25 at 200 fame, $30 at 600 and $35 at 1,000. Better shows sell more. When you run out, you sell nothing, so keep stock.',
      'Record labels: once you play to 250+ people in one night, Crescent Moon Records calls; at 1,500+ people, Gulfstream Music Group does too. Offers show up on the Songs tab, next to Albums.',
      'Signing pays an advance right away. After that, the label pays for your albums. Every rent day you get paid per record sold that week, and sales fade as an album gets older. At every show you also sell records at the merch table for a cut per copy.',
      'Before you sign, albums cost money to record and pay small daily royalties instead.',
    ] },
    { title: 'The Daily Riff (newspaper)', body: [
      'The morning after any show, The Daily Riff runs a review that scores your show out of 10. It names what worked and what didn\'t: specific songs, technique, band cohesion, gear, crowd fit, bandmates by name (who stole the show, who was shaky, who is in the wrong genre), even if you looked starving.',
      'It also prints the 10 biggest bands in America and the New Orleans top 5, with your spot and how far you moved.',
      'Rival bands rise and fall every day. Bands you leave stay on the charts.',
      'Re-read today\'s paper from the button at the top of the Today tab.',
    ] },
    { title: 'Your band', body: [
      'Recruit musicians on the Band tab. You can have up to 3 bandmates. Some only join once you have enough fame, and nobody joins if you stink. New faces show up every week and in every city.',
      'Every bandmate has four things that shape your shows. Technique: how well they play. Gear (1–5): their instrument rig; buy them upgrades on the Band tab, and it cheers them up. Cohesion (0–10): how well they gel with you; it grows each time you rehearse or gig together, faster for players in their own genre. Specialty genre: members play best in their own genre. In a far-off genre their technique counts for less, and they slowly get unhappy.',
      'Recruits show all of this before you invite them, with a colored tag for how well their genre fits your band.',
      'You are the band leader, but the band can revolt. Bad decisions hurt their mood: terrible reviews (2.5/10 or lower), shows where their cut is tiny, losing money on a tour, missed rent, spending more than you make, falling 5+ spots on the charts and fans badly losing interest. Great reviews and good tours lift it, and a band that plays regularly slowly settles down on its own.',
      'Every bandmate has a mood. Good gigs, rehearsing together, finishing tours and paying them when they ask for a bonus make them happier. Bad gigs, more than 10 days without a gig (rest breaks don\'t count), missed rent, refusing a bonus and firing someone make them unhappier.',
      'Each rent day, unhappy members may leave for other bands. Very skilled members may also leave if your band is too small-time for them.',
      'If you have 2 or more bandmates and the average mood gets very low, they vote you out. You keep your songs but lose the band, 10% of your fame and all band rehearsal progress.',
      'Other bands looking for your instrument post 2 offers a week. Joining one swaps you to their members and their genre and gives you fame from their fans. You keep your songs but have to rehearse them with the new band.',
    ] },
    { title: 'Your own headline tours', body: [
      'At about 30 fame, the City tab lets you book your own tour. Pick the venues: bars, clubs, theaters, outdoor amphitheaters, arenas, stadiums, or a touring festival. Then pick 3, 5, 8 or 12 shows and, if you want, a smaller band to open.',
      'Each venue type says the fame it works best at. You can book at half that, but big rooms you can\'t fill lose money: production costs are fixed and you cover any loss. The planner shows the expected crowd, ticket money, costs and roughly what you\'ll make per show.',
      'An opening band costs a fee every show but brings a bigger crowd. Bigger openers, and openers in a genre close to yours, help more. New opener choices show up each week.',
      'Touring festivals pay a flat fee per show with no production costs and give big fame.',
      'Bars and clubs need the van. You pay travel and the first show\'s production up front. Just like support tours: no day job, one show a night, miss two and the tour is cancelled.',
    ] },
    { title: 'Europe and the world', body: [
      'After the Hall of Fame, Europe opens: London, Paris, Berlin, Amsterdam, Stockholm and Madrid. Flights cost $1,200 each way; travel inside Europe is $150.',
      'You have separate fame for Europe. Shows there build European fame (plus a little at home), shows at home add a little in Europe, and albums and billboards count in both.',
      'Plan a European tour by switching the tour planner to Europe. The Daily Riff adds Europe and world charts once you\'re in the Hall of Fame. World rank combines both.',
    ] },
    { title: 'Opening-act tours', body: [
      'Headliners start offering tours at about 30 fame (City tab). You can join the first ones at 40 fame. Bigger tours unlock at 200 and 600 fame.',
      'Each offer shows the headliner\'s genre, the cities, your pay per show, your gas share per day, how their crowd will take your genre, and roughly what you\'ll clear after gas and rent.',
      'You need a van (Shop), enough cash for the first tank of gas, and you leave in the morning.',
      'On tour: tap Play opening set every night. Each morning you drive to the next city and pay your gas share. You can\'t work, play your own gigs, travel, see shows, record, move or switch bands. Rent back home is still due.',
      'Miss a show and you get a warning; miss two and you\'re kicked off. If you can\'t pay gas, you\'re stranded. Leaving early costs fame. Finishing a tour gives bonus fame.',
    ] },
    { title: 'Shop', body: [
      'Corner store: food, coffee and scratch-offs. A scratch-off is a gamble that usually loses money.',
      'Music shop and amps: four upgrades each. Better gear makes every show better.',
      'Tour van ($2,500): halves travel costs, stops gear theft, and you need it for tours.',
      'Billboards: buy fame directly. Each one costs 40% more than the last.',
      'Places to live: the Mid-City back room ($300/week), the Marigny shotgun ($700/week: wake up clean, +0.3 inspiration a day, better rehearsals) and the Garden District walk-up ($1,800/week: even better). You pay a move-in cost.',
    ] },
    { title: 'Cities and travel', body: [
      'New cities unlock at 50 fame (Baton Rouge, Lafayette, Houston, Memphis), 200 (Austin, Nashville, Atlanta) and 600 (Chicago, Los Angeles, New York).',
      'Travel uses a part of the day plus gas money. Bigger cities have bigger ticket prices. Rent back home is still due while you\'re away.',
    ] },
    { title: 'Random events', body: [
      'About one morning in three, something happens: a storm, a festival, theft from your car, a hungover bandmate, radio play, a busker jam, finding $20, bad oysters, a dead water heater, a heat wave.',
      'Some events make you choose: a bandmate wants a bonus, or you\'re invited to an open mic.',
    ] },
    { title: 'Sound', body: [
      'Each genre has its own chiptune music. Day-job minigames and the end of a career have their own tunes too.',
      'The crowd murmurs while you pick the set, cheers louder for a good show in a full room, and boos a bad one. In a show you play, they react after each song, and your encore can bring the house down or draw a groan. They also clap at awards night.',
      'Music and sound effects each have a switch: ♪ and FX at the top right of every screen, and two buttons at the bottom of the Today tab. Your choice is remembered.',
      'You can play shows with the sound off. Just follow the notes on screen.',
      'Sound starts after your first tap or key press.',
    ] },
  ];

  const HELP = { UPDATED, WHATS_NEW, SECTIONS };
  if (typeof module !== 'undefined') module.exports = HELP; else root.BS_HELP = HELP;
})(typeof window !== 'undefined' ? window : globalThis);

# Band career life-sim "Bandstand Star" — Design

## Intent
Tanner wants his own game in the spirit of the Steam game Legends of Rock (which he hasn't played; he sent the
store page and screenshots). It's an original game, not a copy: own name, characters, items and art. Hosted
publicly (GitHub Pages / artifact), played on his iPhone/iPad in Safari, the same way as Gridiron GM / Hardwood GM.

## Goals
- Start broke in New Orleans. Day-by-day turns: work, write, rehearse, shop, see shows, gig, sleep.
- Survival pressure: Hunger, Hygiene, Energy, money, and rent due every 7 days.
- Musician stats: Creativity, Inspiration, Technique, Luck (0–10).
- Songs have a Quality (stars), plus how well you know each one (Player) and how tight the band is on it (Band).
- Gigs pay out from song quality, practice, Technique, gear, crowd genre fit and some Luck.
- Recruit bandmates with their own stats and instruments.
- Shops: gear tiers (price + stars + deadpan descriptions) and groceries (food, soap, scratch-offs).
- Seeing other bands' shows raises Inspiration.
- Genre is a choice at start: Rock, Punk, Metal, Blues, Funk. Each city has a fondness for each genre.
- Fame unlocks travel: New Orleans → regional (Baton Rouge, Lafayette, Houston, Memphis) →
  big (Austin, Nashville, Atlanta) → major (Chicago, Los Angeles, New York).
- Travel costs money and a day. Rent at home keeps coming due while you're away.
- Hall of Fame as the long-term goal (fame milestones).

## Non-goals (v1)
- Day-job minigames (phase 2; v1 shifts are a plain action).
- Detailed per-city maps (each city is a skyline backdrop plus a venue list).
- Real audio.

## Anti-goals
- Nothing from Legends of Rock: no name, characters, item names or art.
- Not a rhythm game.

## Constraints
- A single self-contained HTML/JS file that works in mobile Safari, portrait-first, with tap targets ≥44px.
- Saves in localStorage (wrapped in try/catch), with a new-game option.

## Approaches
1. **Single-file HTML/JS with CSS/emoji pixel-style UI (chosen).** Same stack as his other games. Fast to iterate, no build step.
2. Canvas game engine (Phaser): better animation, but heavier and needs a library plus art assets we don't have.
3. Native app: needs a paid Apple developer account, which he avoided before.

## Calls made by Claude (check these)
- Title "Bandstand Star" (chosen by Tanner).
- Actions cost time slots: each day has Morning, Afternoon and Night. Gigs are Night only.
- Rent is $300/week to start. Fame thresholds unlock city tiers at 50 / 200 / 600, and the Hall of Fame at 1500.

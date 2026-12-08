# The 20th Key

A fantasy alchemy expedition. Twenty ingredients, twenty spells, twenty keys, one divine creation.

This repository is the **public website**. It is plain HTML, CSS and JavaScript with no build step, hosted free on GitHub Pages. All game rules run in a separate private Cloudflare Worker (`the-20th-key-worker`), and data lives in Firebase on the free Spark plan.

**Setting it up:** follow [SETUP.md](SETUP.md).

## Milestone status

| Milestone | Status |
|---|---|
| 1. Foundation: accounts, unique explorer names, email verification, Gold Coin economy, daily offering, laboratory shell, prologue, Security Rules, hosting | **Delivered** |
| 2. Expedition core: Jungle Keeper, 15 × 15 map, location search, cages, spells with server timer, outcomes, tutorial | **Delivered** |
| 3. Keeper-made accounts, the Chronicle of Alchemists (leaderboard) on the laboratory home view, 40-question pool, the Keeper's Chamber (player management) | **Delivered** |
| 4. World and content: full location stories, ingredient legends, unique cages and keys, final avatars, laboratory evolution, audio | |
| 5. Chamber of Genesis, Aetheryon revelation, certificate | |
| 6. The Keeper's Chamber (admin portal) | |

## What works

- Landing page with the twenty-rune ring.
- Sign in, sign out and session restoration after refresh. (Registration was replaced in Milestone 3; see below.)
- Usernames are unique ignoring capitals, spaces, hyphens and underscores (`Moon Mage` = `moon_mage`).
- The prologue plays automatically on an explorer's first visit (skippable) and can be replayed from the Grimoire.
- Gold Coins: 3 on registration (counting as that day's offering), 3 each IST day credited on the first visit, no back-pay, no maximum, a full ledger in the Golden Pouch. All coin changes happen on the server, exactly once, even with several tabs or devices.
- The laboratory: Golden Pouch, Daily Offering (with countdown to the next IST midnight), Explorer's Mirror (change alchemist, account details, sign out), Celestial Hourglass, Alchemical Circle, Keyring, Grimoire, Rules. The Jungle Portal, Chronicle and Chamber of Genesis are present and sealed until their milestones.
- Privacy Policy and Terms of Play pages; installable PWA shell; offline reconnection screen; reduced-motion support; keyboard navigation.

**Milestone 3**

- **No public registration.** The Keeper creates each explorer's username and password (Keeper's Chamber at `admin.html`, or `scripts/create-player.mjs`). Anyone with those details can sign in. No email addresses are collected, so email confirmation and password-recovery emails are gone; the Keeper sets new passwords.
- **First sign-in**: the explorer chooses an alchemist and accepts the terms, then the prologue and tutorial play.
- **The Chronicle on the home view**: the laboratory shows your rank, the top five and your own row, and opens the full Chronicle.
- **The Chronicle of Alchemists**: the Celestial Altar for ranks 1–3 (gold, silver and bronze auras; tied explorers share the same aura), tiers from 20 ingredients down to 0, portraits with rank, title, twenty ingredient lights, total time and average; search, Find me, and a compact list view. Ranking: ingredients, then lowest total time, ties share a rank (1, 2, 2, 4). Keepers are not ranked; suspended explorers are hidden.
- **40 spells**, 20 correct to clear the game.

**Milestone 2**

- **The Jungle Keeper** with dialogue that changes with progress (first visit, after a failure, at 5, 10, 15 and 19 ingredients, out of gold, completion). Two coins open an expedition; refreshing never charges twice.
- **The 15 × 15 jungle** (A–O, 1–15), the same for every player: forests, rivers, bridges, mountains, ruins, mushrooms, flowers and the twenty locations from the brief, all reachable from the entrance at H15. Walk with arrow keys or WASD, the on-screen arrows, or tap a tile to walk there. Zoom in and out; drag to pan on phones.
- **Search and cage**: one search per expedition; a random ingredient you do not yet have appears in an enchanted cage. No clock runs while you read.
- **Spells**: fifteen runes fade one per second around a numeric timer; four shuffled inscriptions; the first choice is final. The deadline is set by the server, with a 1-second network grace. Copying and the context menu are blocked on the question; leaving the tab is recorded.
- **Outcomes**: success (ingredient, Mystic Key, +1 coin, recorded time), backfire (16 s), fade (15 s), abandoned spell (16 s) or abandoned expedition (coins forfeited, no time). The correct answer is never revealed.
- **Resume anywhere**: refresh or close the browser at any stage and you return to the same place, the same cage or the same spell with the same deadline.
- **Laboratory**: the Alchemical Circle lights each acquired ingredient, the Keyring shows your keys, the Grimoire lists legends and explored places, and the Hourglass shows level, total time and average score.
- **Tutorial**: a nine-step guided tour of the laboratory on first visit, a practice spell that never counts, and one-time tips the first time you enter the jungle and find a cage. Replay any time from the Rules scroll or the Grimoire.

## Files

```
index.html            the game (single page)
admin.html            the Keeper's Chamber: create and manage explorer accounts
privacy.html, terms.html
manifest.json, service-worker.js
firestore.rules       Security Rules: clients may read only; nothing may be written from a browser
firestore.indexes.json, firebase.json
CNAME.example         what GitHub's CNAME file will contain once your subdomain is set
css/                  main, laboratory, animations, responsive
js/config.js          the only file you edit (Firebase web config, Worker URL)
js/app.js             boot, session and routing
js/firebase-config.js Firebase Authentication (+ optional App Check)
js/api.js             calls to the Worker
js/auth.js            username sign-in and first-visit alchemist choice
js/leaderboard.js     the Chronicle and the home-view leaderboard
js/admin.js           the Keeper's Chamber (admin.html)
js/laboratory.js      the laboratory and its objects
js/story.js           the prologue
js/avatars.js         the twelve alchemists (placeholder SVG portraits)
js/expeditions.js     Keeper, search, cage, outcome flow
js/jungle.js          the map, sprite and movement
js/pathfinding.js     tap-to-walk route finding
js/map-data.js        the 15 × 15 terrain (identical copy lives in the Worker)
js/spells.js          spell screen and rune timer
js/tutorial.js        guided tour, practice spell, first-time tips
js/content.js         ingredient, location and Keeper text; placeholder cage, orb and key art
data/avatars.json     alchemist names and descriptions
data/story.json       prologue text
data/ingredients.json the twenty ingredients, essences and keys
data/locations.json   the twenty locations and their short descriptions
data/dialogue.json    the Keeper's lines
assets/icons/         app icons
```

See [ASSETS.md](ASSETS.md) for replacing artwork and [TESTING.md](TESTING.md) for test results.

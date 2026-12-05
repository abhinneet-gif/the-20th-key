# The 20th Key

A fantasy alchemy expedition. Twenty ingredients, twenty spells, twenty keys, one divine creation.

This repository is the **public website**. It is plain HTML, CSS and JavaScript with no build step, hosted free on GitHub Pages. All game rules run in a separate private Cloudflare Worker (`the-20th-key-worker`), and data lives in Firebase on the free Spark plan.

**Setting it up:** follow [SETUP.md](SETUP.md).

## Milestone status

| Milestone | Status |
|---|---|
| 1. Foundation: accounts, unique explorer names, email verification, Gold Coin economy, daily offering, laboratory shell, prologue, Security Rules, hosting | **Delivered** |
| 2. Expedition core: Jungle Keeper, 15 × 15 map, location search, cages, spells with server timer, outcomes | Next |
| 3. World and content: location stories, ingredient legends, cages, keys, final avatars, laboratory evolution, audio | |
| 4. The Chronicle of Alchemists (leaderboard) and competition window | |
| 5. Chamber of Genesis, Aetheryon revelation, certificate | |
| 6. The Keeper's Chamber (admin portal) | |

## What works in Milestone 1

- Landing page with the twenty-rune ring.
- Registration in two steps: choose one of twelve alchemists, then sign the manuscript (explorer name, email, password, acceptance of terms).
- Explorer names are unique ignoring capitals, spaces, hyphens and underscores (`Moon Mage` = `moon_mage`), with live availability checking.
- Sign in, sign out, password recovery, session restoration after refresh.
- Email verification with resend and "I have confirmed it"; the Jungle Portal stays sealed until confirmed.
- The prologue plays automatically after first registration (skippable) and can be replayed from the Grimoire.
- Gold Coins: 3 on registration (counting as that day's offering), 3 each IST day credited on the first visit, no back-pay, no maximum, a full ledger in the Golden Pouch. All coin changes happen on the server, exactly once, even with several tabs or devices.
- The laboratory: Golden Pouch, Daily Offering (with countdown to the next IST midnight), Explorer's Mirror (change alchemist, account details, sign out), Celestial Hourglass, Alchemical Circle, Keyring, Grimoire, Rules. The Jungle Portal, Chronicle and Chamber of Genesis are present and sealed until their milestones.
- Privacy Policy and Terms of Play pages; installable PWA shell; offline reconnection screen; reduced-motion support; keyboard navigation.

## Files

```
index.html            the game (single page)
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
js/auth.js            registration, sign-in, recovery
js/laboratory.js      the laboratory and its objects
js/story.js           the prologue
js/avatars.js         the twelve alchemists (placeholder SVG portraits)
data/avatars.json     alchemist names and descriptions
data/story.json       prologue text
assets/icons/         app icons
```

See [ASSETS.md](ASSETS.md) for replacing artwork and [TESTING.md](TESTING.md) for test results.

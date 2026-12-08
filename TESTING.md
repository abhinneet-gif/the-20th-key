# Testing

## 1. Automated backend tests: run and passing

Run in the Worker folder with `npm test` (Node 18+, no extra packages). The tests drive the real Worker code end to end. Firestore is replaced by an in-memory imitation of its REST API that enforces transactions, preconditions and contention (conflicting commits are rejected and retried, as in real Firestore). Firebase login tokens are signed with locally generated RSA keys.

Result on 5 December 2026: **20 of 20 passed.**

| # | Test | Covers (prompt §37) |
|---|---|---|
| 1 | Service-account token exchange signs a valid assertion and caches it | Backend auth to Firestore |
| 2 | IST day boundaries (23:59:59 vs 00:00:00 IST, next-midnight calculation) | Daily reward at midnight IST |
| 3 | Explorer name rules | Registration |
| 4 | Alchemical titles follow the table | Titles |
| 5 | Firestore value encoding round-trips | Data integrity |
| 6 | Rejects missing, forged, expired, wrong-audience, wrong-issuer and unsigned tokens | Unauthorized access |
| 7 | CORS: allowed origin gets headers, foreign origin is refused | Hosting security |
| 8 | App Check enforce mode requires a valid token | App Check |
| 9 | Registration creates explorer with 3 coins, welcome ledger entry, public profile without email; repeating is idempotent | New user registration; emails never public |
| 10 | Duplicate names refused regardless of capitals, spaces, hyphens, underscores | Duplicate username prevention |
| 11 | Four simultaneous registrations for one name: exactly one succeeds | Concurrency |
| 12 | Registration validation (terms, avatar, name); unregistered state | Registration |
| 13 | "Registration closed" setting honoured | Admin settings |
| 14 | Daily offering once per IST day, carries forward, no back-pay for missed days, ledger balances correct | Daily reward credited exactly once; coin accumulation |
| 15 | Six simultaneous requests on a new day credit the offering exactly once | Multiple tabs / devices |
| 16 | No offering for completed or suspended explorers; suspended explorers cannot change avatar | Post-completion rule; suspension |
| 17 | Avatar change updates private and public records, progress untouched | Avatar changes |
| 18 | Rate limiting returns 429 | Rate limiting |
| 19 | Unknown paths and malformed JSON | Robustness |
| 20 | Base64url encoding of all byte values | Token handling |

## 2. Browser checks: run and passing

Run with Playwright in Chrome at 1366 × 860 (desktop) and 390 × 844 (phone), with Firebase and the Worker replaced by stand-ins so the screens could be exercised offline. No JavaScript errors were raised in any run.

- Landing: the rune ring ignites and the title and buttons appear; reduced-motion shows the finished state immediately.
- Registration: alchemist choice (mouse and arrow keys), live "name taken" / "name free" hints, account creation, prologue starts automatically, Escape and Skip end it, laboratory opens.
- Finishing an account that has no explorer: email and password fields are hidden; only alchemist and name are asked.
- Sign in with a wrong password shows "That email and password do not match"; correct sign-in opens the laboratory; sign out returns to the landing page.
- Password recovery shows the neutral confirmation message.
- Laboratory on desktop and phone: every object opens its panel; Golden Pouch lists the ledger; Daily Offering counts down; Explorer's Mirror changes the alchemist; the email-verification notice appears for unverified explorers.

## 3. Still to verify by you, with the real services

These need your Firebase project and Cloudflare account, so they could not run here.

| Check | How |
|---|---|
| Real registration, sign-in and recovery emails | SETUP.md step 8 |
| Email verification unlocks the notice | Click the link in the email, then **I have confirmed it** |
| Security Rules | Firebase → Firestore → Rules → **Rules Playground**. Signed in as user A: reading `users/A` is allowed; reading `users/B` is denied; any write (for example to `playerProgress/A`) is denied; reading `explorerNames/x` is denied; reading `publicProfiles/B` is allowed. |
| Direct writes to coins are impossible | In the browser console on the game site, try writing to Firestore with the Firebase SDK; it must fail with "Missing or insufficient permissions". |
| Daily offering after midnight IST | Leave the laboratory open past midnight, switch tabs and come back; the offering arrives once. |
| Several devices | Sign in on a phone and a computer at the same time; coins stay consistent. |
| iPhone Safari and Android Chrome | Register, use the laboratory, add to home screen. |
| GitHub Pages and custom subdomain | SETUP.md steps 7 and 9; confirm HTTPS is enforced. |
| Worker health | `https://<your-worker>/v1/health` returns `ok: true`. |

## 4. Milestone 2: expeditions, spells and tutorial

### Automated backend tests: run and passing

`npm test` now runs **38 tests, all passing** (the 20 above plus 18 new):

| Test | Covers (prompt §37) |
|---|---|
| Map is 15 × 15, twenty distinct locations, all reachable from H15 | All twenty locations reachable |
| Question validation (four distinct options, one correct answer) | Admin question rules |
| Four simultaneous "enter" requests: one expedition, one 2-coin charge | Duplicate jungle entry; multiple tabs |
| Insufficient gold refused; unverified email refused | Insufficient balance |
| Competition not started / ended refused | Competition window |
| Blocked tiles refused; search only when standing on the location; refresh keeps the same ingredient; one search per expedition | Location selection and movement; refresh during cage discovery |
| Reveal sends four options and no answer; refresh returns the same spell and deadline | Refresh during active spell; no answers in client data |
| Option order differs across reveals | Answer option randomisation |
| Correct answer: +1 coin, level, ingredient, key, explored location, exact recorded time, public profile; three duplicate submissions change nothing; explored location cannot be searched again | Correct answer reward; duplicate prevention |
| Two simultaneous different answers resolve exactly once | Simultaneous submissions |
| Wrong answer records exactly 16 s; ingredient, question and location return to the pools | Incorrect answer penalty |
| Late answer and silent deadline both record exactly 15 s; a reconnecting player cannot answer afterwards | Timeout penalty; submission after deadline; reconnection after timeout |
| Answer inside the 1 s grace counts, time capped at 15 s | Network grace |
| Abandon before the spell: coins forfeited, no time; abandon during the spell: 16 s | Voluntary abandonment |
| Fair-play signal recorded | Tab switching detection |
| Missing question bank gives a clear message | Setup safety |
| Full journey of twenty successes: no repeated ingredient, question or location; completion; no further expeditions or daily coins; title "The Creator of Divinity" | Completion after twenty spells |
| State reports the active expedition; re-entering resumes without paying | Refresh during exploration |

### Full browser playthrough: run and passing

The website was driven in Chrome against the **real Worker code** running locally (with the in-memory database), at desktop and phone sizes. No JavaScript errors occurred. Results:

- Registered a new explorer → prologue → **tutorial tour (9 steps)** → **practice spell** answered → laboratory.
- Paid the Keeper (3 → 1 coins) → **jungle tips** → moved with the keyboard (H15 → H14) → tapped The Door to Nowhere (H10); pathfinding walked there → searched → **cage tip** → revealed the spell → answered correctly: *Spell Successful, 3.37 s, +1 coin, 1 of 20*. Laboratory showed 2 coins and the lit Circle slot; the Keyring listed the key.
- Second expedition to The Altar of the First Light (O15) → wrong answer: *Spell Backfired, 16.00 s*. The Keeper then said "The jungle took nothing from you…".
- Third expedition → revealed a spell → **reloaded the page**: the same question and deadline returned → let it run out: *Spell Faded, 15.00 s*.
- Hourglass: total 34.37 s, average 34.37 s, 1 broken, 2 failed or faded.
- Phone: laboratory, Keeper, on-screen arrows, tap-to-walk, cage and spell all usable at 390 × 844. A spell that faded while away was shown once on the new device.

### Still to verify by you

| Check | How |
|---|---|
| Question import into your real Firestore | SETUP.md step 11 |
| A real expedition on github.io | Pay the Keeper, search, cast a spell |
| Two devices at once | Start an expedition on the phone, open the laboratory on the computer: it offers "Return to the jungle", and the Keeper does not charge again |
| Firestore usage after a day of play | Firebase → Firestore → Usage |


## 5. Milestone 3: Keeper-made accounts, the Chronicle and 40 spells

### Automated backend tests: run and passing

`npm test` now runs **42 tests, all passing**. Registration tests were replaced by:

| Test | Covers |
|---|---|
| The old registration endpoints are gone; an unknown login is "not registered" | No public sign-up |
| A Keeper-made explorer starts with 3 coins, the welcome ledger entry and a Chronicle entry; first-visit setup requires terms and a valid alchemist | Account creation, setup |
| Usernames unique ignoring capitals and separators; invalid names and short passwords refused; a failed creation leaves no login behind | Duplicate username prevention |
| Three simultaneous creations of one username: exactly one succeeds | Concurrency |
| Admin endpoints refuse non-administrators; the Keeper creates, resets a password, suspends (login disabled, removed from the Chronicle), reinstates and deletes (name freed for reuse) | Keeper's Chamber, unauthorised access |
| Ranking: ingredients, then time; exact ties share a rank (1, 2, 2, 4); averages and titles | Leaderboard sorting, shared ranks, zero-level players |
| The leaderboard lists every active explorer incl. level 0, with no private data | Leaderboard privacy |
| A missing Chronicle entry is restored on the explorer's next visit | Self-healing |
| Keepers are not ranked | Leaderboard |
| Full journey with a 40-question pool: 20 correct spells clear the game | 40 questions, 20 to clear |
| Each spell result and avatar change updates the Chronicle in the same transaction | Leaderboard consistency |

### Browser playthrough: run and passing

Driven in Chrome against the real Worker code (local in-memory database, stand-in for Firebase Authentication):

- The Keeper signed in to `admin.html`, created **Rune Weaver**, then created **Star Seeker** and **River Sage** in one batch (a blank-ish line "x" was refused with a clear reason), and suspended River Sage.
- Rune Weaver: wrong password refused; correct password → choose alchemist and accept terms → prologue → tutorial (its Chronicle step points at the home leaderboard) → laboratory showing "rank 1 of 2".
- After one correct spell, the home view immediately showed "1 of 20 ingredients and 2.66 s"; the full Chronicle showed the altar, the tiers, search, Find me, expanded portrait and compact view.
- River Sage (suspended) could not sign in. An ordinary explorer opening `admin.html` saw "This chamber is for the Keeper".
- Phone (390 × 844): setup, laboratory with the leaderboard at the top, and the Chronicle all usable. No JavaScript errors.

### Still to verify by you

| Check | How |
|---|---|
| Public sign-up is off | Firebase → Authentication → Settings → User actions (SETUP step 2) |
| Your Keeper account and the Keeper's Chamber | SETUP step 10 |
| Creating an explorer from the Chamber on your live site | It needs the redeployed Worker |
| 40 questions imported | SETUP step 11 |

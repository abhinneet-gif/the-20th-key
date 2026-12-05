# Testing (Milestone 1)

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

## 4. Not yet applicable

Expeditions, spells, timers, penalties, leaderboard ranking, completion, certificate and the admin portal arrive in Milestones 2 to 6, with their tests.

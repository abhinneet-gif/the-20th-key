# The 20th Key: setup guide

This guide connects the game to your own free services and publishes it on a subdomain of **audigital.in**. No step needs a credit card or billing account. If any screen asks you to upgrade or add billing, stop: you have taken a wrong turn.

You will set up three free services:

| Service | What it does in the game | Plan |
|---|---|---|
| **Firebase** (Google) | Accounts and logins (Authentication), and the database (Cloud Firestore) | Spark (free, no card) |
| **Cloudflare Workers** | The game's referee: checks logins and runs every rule about coins, names and progress | Workers Free (no card) |
| **GitHub Pages** | Hosts the website files | Free for public repositories |

Two folders came with this milestone:

- `the-20th-key/` is the **public** website. It contains no secrets and no answers.
- `the-20th-key-worker/` is the **private** backend. Never put it in a public repository.

Allow about an hour the first time.

---

## Before you start

- A Google account (for Firebase).
- A GitHub account.
- A Cloudflare account. Sign up free at dash.cloudflare.com. You do not need to move your domain to Cloudflare.
- **Node.js 18 or newer** installed on your computer (nodejs.org, "LTS"). Open a terminal and run `node --version` to check.
- Access to your Squarespace domain settings for audigital.in (only needed for step 9).

---

## Step 1: Create the Firebase project

1. Go to **console.firebase.google.com** and choose **Create a project**. A name like `the-20th-key` is fine.
2. Google Analytics is optional. You can switch it off.
3. When the project opens, check the plan shown at the bottom of the left menu. It must say **Spark**. Do not upgrade.
4. Open **Project settings** (gear icon) → **General** and note two values:
   - **Project ID** (for example `the-20th-key-ab12c`)
   - **Project number** (a long number)

## Step 2: Switch on sign-in, and switch off public sign-up

Explorers never register themselves. You (the Keeper) create a username and password for each one. Behind the scenes each username becomes a private sign-in address such as `star-seeker@the-20th-key.firebaseapp.com`; it is never shown and never receives email.

1. In the left menu: **Build → Authentication → Get started**.
2. Under **Sign-in method**, choose **Email/Password**, turn on the first switch (not "Email link"), and save.
3. Under **Settings → User actions**, **untick "Enable create (sign-up)"** and save. This stops anyone creating an account from outside the game. Your Worker and scripts can still create accounts.

Even if sign-up were left on, an account the Keeper did not create has no explorer records, so the game refuses it.

## Step 3: Create the database

1. **Build → Firestore Database → Create database**.
2. Choose **Standard edition** if asked.
3. Location: **asia-south1 (Mumbai)** is closest to most players in India. *The location cannot be changed later.*
4. Start in **production mode**.
5. When it is created, open the **Rules** tab, delete what is there, paste in the whole of `the-20th-key/firestore.rules`, and click **Publish**.

## Step 4: Register the website with Firebase

1. **Project settings → General → Your apps →** the web icon `</>`.
2. Nickname: `The 20th Key web`. Do **not** tick "Also set up Firebase Hosting".
3. Firebase shows a `firebaseConfig` block. Copy these four values into `the-20th-key/js/config.js`, inside `firebase: { … }`:
   `apiKey`, `authDomain`, `projectId`, `appId`.

These values are designed to be public. They are safe in a public repository.

## Step 5: Create the backend's key (keep this private)

1. **Project settings → Service accounts → Generate new private key → Generate key**.
2. A `.json` file downloads. This file is a master key to your database.
   - Keep it somewhere private on your computer, **outside** both project folders.
   - Never upload it to GitHub, email it or paste it in chat.
   - If it ever leaks, delete it in the same screen and generate a new one.

## Step 6: Deploy the backend Worker

Open a terminal in the `the-20th-key-worker` folder.

1. Install the Cloudflare tool (one time):
   ```
   npm install
   ```
2. Edit `wrangler.toml` and replace:
   - `FIREBASE_PROJECT_ID` with your Project ID from step 1
   - `FIREBASE_PROJECT_NUMBER` with your Project number from step 1
   - in `ALLOWED_ORIGINS`, replace `YOUR-GITHUB-USERNAME` with your GitHub username. Leave `GAME_SUBDOMAIN` for now.
3. Sign in to Cloudflare:
   ```
   npx wrangler login
   ```
4. Store the key from step 5 as a secret. Use the path to your downloaded file.
   - macOS / Linux:
     ```
     npx wrangler secret put GOOGLE_SERVICE_ACCOUNT < /path/to/your-key.json
     ```
   - Windows PowerShell:
     ```
     Get-Content C:\path\to\your-key.json -Raw | npx wrangler secret put GOOGLE_SERVICE_ACCOUNT
     ```
   If asked whether to create the Worker, answer yes.
5. Publish:
   ```
   npx wrangler deploy
   ```
   The last lines show your Worker's address, for example
   `https://the-20th-key-api.yourname.workers.dev`.
6. Check it works: open that address followed by `/v1/health` in a browser. You should see `{"ok":true,…}`.
7. Copy the Worker address (without `/v1/health`) into `the-20th-key/js/config.js` as `apiBase`.

Optional but recommended: run `npm test` in this folder. All tests should pass.

## Step 7: Publish the website on GitHub Pages

1. On GitHub, create a **new public repository** named `the-20th-key`.
2. Upload everything inside the `the-20th-key` folder (including the hidden `.nojekyll` file). The easiest way is **Add file → Upload files**, then drag the folder contents in.
3. Repository **Settings → Pages**. Under *Build and deployment*, choose **Deploy from a branch**, branch **main**, folder **/ (root)**, and save.
4. After a minute, the site is live at `https://YOUR-GITHUB-USERNAME.github.io/the-20th-key/`.

Optional: put the Worker folder in a **separate private repository** so you have a backup. Its `.gitignore` already keeps secrets out.

## Step 8: Allow sign-in from GitHub Pages

1. Firebase console → **Authentication → Settings → Authorized domains → Add domain**.
2. Add `YOUR-GITHUB-USERNAME.github.io`.

Then create your own Keeper account (step 10) and sign in to check that everything works.

## Step 9: Move to your subdomain (when you have chosen it)

Replace `GAME_SUBDOMAIN` below with your choice, for example `key` for `key.audigital.in`.

1. **Squarespace** (where audigital.in's DNS lives): **Domains → audigital.in → DNS → DNS settings → Add record**.
   - Type: **CNAME**
   - Host: `GAME_SUBDOMAIN`
   - Data / points to: `YOUR-GITHUB-USERNAME.github.io`
   
   Your main audigital.in site is not affected. A subdomain is a separate record.
2. **GitHub** → the `the-20th-key` repository → **Settings → Pages → Custom domain** → enter `GAME_SUBDOMAIN.audigital.in` → **Save**. GitHub checks the DNS; this can take from a few minutes to a few hours.
3. When the check passes, tick **Enforce HTTPS**.
4. In the repository, GitHub creates a `CNAME` file automatically. (`CNAME.example` in this project shows what it contains; you can delete the example.)
5. Update the three places that know the address:
   - `js/config.js`: set `gameUrl` to `https://GAME_SUBDOMAIN.audigital.in/`
   - `the-20th-key-worker/wrangler.toml`: in `ALLOWED_ORIGINS`, replace `GAME_SUBDOMAIN` with your choice, then run `npx wrangler deploy` again
   - Firebase → **Authentication → Settings → Authorized domains**: add `GAME_SUBDOMAIN.audigital.in`
6. When everything works on the subdomain, you may remove the github.io entries from `ALLOWED_ORIGINS` and the authorized domains.

## Step 10: Create your Keeper account, then your explorers

**Your own administrator account** (once). In the `the-20th-key-worker` folder:

```
node scripts/create-player.mjs "C:\Users\rudra\Downloads\Abhilav\20thkey-private\firebase-key.json" "Abhineet" "choose-a-strong-password" --admin
```

Keepers are not ranked in the Chronicle. If you also want to play as an explorer, create a second, ordinary account for yourself.

**Explorers.** Open `https://YOUR-GAME-ADDRESS/admin.html` (the Keeper's Chamber), sign in with your Keeper username and password, and:

- **Create an explorer**: type a username, keep or change the generated password, and choose **Create explorer**. Copy the card it shows and send it privately to the explorer.
- **Create many explorers at once**: one per line, `username,password` (leave the password out to have one generated).
- **New password**: replaces a forgotten password immediately.

On their first sign-in, explorers may choose their own password instead of yours (optional), and they can change it later in the Explorer's Mirror. If someone forgets theirs, set a new one here.
- **Suspend / Reinstate**: a suspended explorer cannot sign in and leaves the Chronicle; their progress is kept.
- **Delete**: removes the account, its progress and its Chronicle entry; the username becomes free again.
- **Export CSV**: the list of explorers with their progress.

You can also create explorers from the command line, singly as above (without `--admin`) or from a CSV file with a `username,password` header: `node scripts/create-player.mjs <key.json> --csv players.csv`.

An account made before usernames existed (with an email address) still works: type the email address in the Username box.

## Step 11: Load the spells (question bank)

Expeditions need questions. They are stored in Firestore in a collection browsers cannot read, so the answers never reach players.

In the `the-20th-key-worker` folder, run (Windows Command Prompt, using your own key path):

```
node scripts/import-questions.mjs "C:\Users\rudra\Downloads\Abhilav\20thkey-private\firebase-key.json" private-data\seed-questions.json
```

You should see `Imported 40 questions`.

The jungle holds **40 spells**. Each explorer needs **20 correct** to clear the game; a spell an explorer has broken never comes back to them, while failed ones can return. Different explorers therefore meet different questions.

**To replace the temporary questions before launch**, edit `private-data/seed-questions.csv` in Excel or Google Sheets (keep the header row: `id,question,optionA,optionB,optionC,optionD,correct`, where `correct` is A, B, C or D; keep 40 rows with ids Q01–Q40), save it as CSV, and run the same command with `seed-questions.csv` instead.

The script refuses to import anything with fewer than twenty questions, duplicate ids, repeated answers or a missing correct answer, and tells you exactly what to fix. Never put the file with live answers in the public website repository.

## Updating to a new milestone

1. **Worker:** copy the new milestone's Worker files over your existing `the-20th-key-worker` folder (keep `node_modules`), then run `npx wrangler deploy`.
2. **Website:** in your GitHub repository, choose **Add file → Upload files**, drag in everything from the new website folder, and commit. Files with the same name are replaced. `js/config.js` in each delivery already contains your settings.
3. Open the game and press **Ctrl+Shift+R** once to load the new version.

## Step 12: App Check (optional; read before enabling)

App Check adds a check that requests come from your real website. It uses Google reCAPTCHA, whose free tier without billing allows **10,000 checks per month** across your whole Google account. Beyond that, reCAPTCHA returns errors.

Because of that cap, the recommended zero-cost setting is:

- Leave `APP_CHECK_MODE = "off"` for launch, or use `"monitor"` to only log failures.
- Do **not** use `"enforce"` unless you are sure your monthly traffic stays well under the cap. If the cap is reached in enforce mode, players would be locked out until the next month.

The game stays protected without App Check: every request needs a valid login, and the Worker enforces every rule.

To try it in monitor mode: create a reCAPTCHA v3 key for your domains, register it under **Firebase → App Check**, paste the site key into `appCheckSiteKey` in `js/config.js`, set `APP_CHECK_MODE = "monitor"` in `wrangler.toml` and redeploy.

---

## Free-tier limits and what they mean for you

| Limit | Free allowance | What happens if reached |
|---|---|---|
| Firestore document reads | 50,000 per day (resets at midnight US Pacific time, about 12:30–1:30 pm IST) | Further reads fail until the reset; the game shows an error |
| Firestore document writes | 20,000 per day | Further writes fail until the reset |
| Firestore storage | 1 GiB | New data cannot be saved |
| Cloudflare Worker requests | 100,000 per day (resets 5:30 am IST) | The API returns an error until the reset |
| Cloudflare Worker CPU | 10 ms per request | Requests that exceed it fail. The Worker is designed to stay well inside this |
| reCAPTCHA (only if App Check is on) | 10,000 checks per month | App Check tokens fail |

**Usage estimate per player:**

- Creating an explorer: 2 reads, 6 writes.
- Viewing the Chronicle: 1 read (shared by everyone for 10 seconds).
- Each visit to the laboratory: 2 reads, 1 Worker request (plus 1 read if an expedition is under way). The first visit of the day adds 3 reads and 2 writes for the Daily Offering.
- Opening the Golden Pouch: up to 20 reads.
- **One expedition** (enter, a few position saves, search, reveal, answer): about 25 reads, 12 writes and 10 Worker requests. Positions are saved at most every 10 seconds while walking, not on every step.

So 500 players each making 2 expeditions a day use roughly 35,000 reads, 13,000 writes and 15,000 Worker requests: inside the free allowance (50,000 reads, 20,000 writes, 100,000 requests). If the game grows beyond that, the first limit you will meet is Firestore writes; the game shows an error until the daily reset rather than charging anything.

Watch your usage in **Firebase → Firestore → Usage** and **Cloudflare → Workers → the-20th-key-api → Metrics**.

---

## If something goes wrong

| What you see | Likely cause | Fix |
|---|---|---|
| "The path to the jungle is lost" on every screen | `apiBase` in `config.js` is wrong, or the site's address is missing from `ALLOWED_ORIGINS` | Check both, then `npx wrangler deploy` |
| Sign-in fails with "auth/unauthorized-domain" in the browser console | The site's domain is not in Firebase's authorized domains | Step 8 / step 9.5 |
| "Sign-in is not switched on for this game yet" | Email/Password is off | Step 2 |
| "This account has not been prepared by the Keeper" | The login exists in Firebase but was not made by the game | Delete it in Firebase → Authentication → Users and create it in the Keeper's Chamber |
| Creating an explorer says "Firebase Authentication refused the change" | The Worker's key lacks the Firebase Authentication Admin role | Use the key from Firebase → Project settings → Service accounts (step 5); it has that role |
| The Keeper's Chamber says the chamber is for the Keeper | Your account is not an administrator | Create it with `--admin`, or run `node scripts/set-admin-claim.mjs <key.json> "Username"`, then sign out and in |
| "Your session has expired" straight after signing in | `FIREBASE_PROJECT_ID` in `wrangler.toml` does not match the web config | Fix it and redeploy |
| Errors mentioning permission or 403 in `npx wrangler tail` | The service-account secret is missing or from another project | Repeat step 6.4 |
| `/v1/health` works but registration fails | Firestore database not created, or created in a different project | Step 3 |

To watch the Worker's live log while you test: `npx wrangler tail` in the Worker folder.

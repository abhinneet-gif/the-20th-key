// THE 20TH KEY — application entry point: boot, session restoration and screen routing.

import { showScreen, whisper } from './ui.js';

const offline = document.getElementById('offline');

function showOffline(on) {
  offline.hidden = !on;
}

// ---------- landing atmosphere (runs before Firebase loads, so the first impression is instant) ----------

const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗ'; // twenty Elder Futhark runes, one per ingredient

function buildRuneRing() {
  const g = document.querySelector('.ring-runes');
  if (!g || g.childElementCount) return;
  const chars = [...RUNES];
  g.innerHTML = chars
    .map((c, i) => {
      const a = (i / chars.length) * Math.PI * 2 - Math.PI / 2;
      const x = 200 + Math.cos(a) * 150;
      const y = 200 + Math.sin(a) * 150;
      return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" style="--i:${i}">${c}</text>`;
    })
    .join('');
}

function buildFireflies() {
  const box = document.querySelector('.fireflies');
  if (!box || box.childElementCount) return;
  let html = '';
  for (let i = 0; i < 16; i++) {
    const left = 5 + Math.random() * 90;
    const top = 45 + Math.random() * 50;
    html += `<span class="firefly" style="left:${left}%;top:${top}%;--dx:${(Math.random() * 60 - 30).toFixed(0)}px;--dy:${(Math.random() * -50).toFixed(0)}px;--dur:${(7 + Math.random() * 7).toFixed(1)}s;--delay:${(Math.random() * 6).toFixed(1)}s"></span>`;
  }
  box.innerHTML = html;
}

function showLanding() {
  buildRuneRing();
  showScreen('landing');
  const hero = document.querySelector('.hero');
  requestAnimationFrame(() => hero.classList.add('is-awake'));
}

buildFireflies();
buildRuneRing();

// ---------- boot ----------

let modules;
try {
  modules = await Promise.all([
    import('./firebase-config.js'),
    import('./api.js'),
    import('./auth.js'),
    import('./laboratory.js'),
    import('./story.js'),
    import('./expeditions.js'),
    import('./tutorial.js'),
    import('./content.js'),
    import('./leaderboard.js'),
  ]);
} catch (e) {
  console.error(e);
  showScreen('boot');
  document.querySelector('#screen-boot p').textContent = 'The manuscript could not be opened. Check your connection and reload the page.';
  showOffline(true);
  throw e;
}

const [{ auth, sdk }, { Api }, authUi, lab, story, expeditions, { tutorial }, content, chronicle] = modules;
await content.loadContent();

let state = null;
const getState = () => state;
function setState(next) {
  state = next;
  if (state && state.registered) lab.renderLab(state);
}

async function refresh() {
  const s = await Api.state();
  setState(s);
  return s;
}

async function enterLab(s, { greet = true } = {}) {
  setState(s);
  showScreen('lab');
  if (greet && s.daily && s.daily.justClaimed > 0) {
    whisper(`The Daily Offering: ${s.daily.justClaimed} Gold Coins have been added to your pouch.`);
  }
}

async function replayPrologue() {
  await story.playPrologue();
  await enterLab(state, { greet: false });
}

async function goLab({ greet = false } = {}) {
  try {
    const s = await refresh();
    if (s.expedition) return expeditions.resumeExpedition(s.expedition);
    await enterLab(s, { greet });
  } catch (e) {
    if (e.code === 'NETWORK') showOffline(true);
    else whisper(e.message, { bad: true });
  }
}

tutorial.init({ goLab });
chronicle.initChronicle({ goLab });
expeditions.initExpeditions({ getState, setState, refresh, goLab });
lab.initLab({
  getState,
  setState,
  refresh,
  replayPrologue,
  openKeeper: () => expeditions.openKeeper().catch((e) => whisper(e.message, { bad: true })),
  openChronicle: () => chronicle.openChronicle(),
  resumeExpedition: (exp) => expeditions.resumeExpedition(exp),
});

await authUi.initAuthScreens({
  async onSetupDone(s) {
    state = s;
    await story.playPrologue(); // the opening plays automatically only on an explorer's first visit
    await enterLab(s, { greet: false });
    whisper(s.passwordChanged
      ? `Welcome, ${s.explorer.username}. Your new password is set, and the Keeper has left you ${s.progress.coins} Gold Coins.`
      : `Welcome, ${s.explorer.username}. The Keeper has left you ${s.progress.coins} Gold Coins.`);
    tutorial.labTour();
  },
});

document.addEventListener('click', (e) => {
  const go = e.target.closest('[data-go]');
  if (!go) return;
  const where = go.dataset.go;
  if (where === 'landing') showLanding();
  else authUi.openAuth();
});

async function route(user) {
  if (!user) {
    state = null;
    showLanding();
    return;
  }
  showScreen('boot');
  try {
    const s = await Api.state();
    if (!s.registered) {
      await sdk.signOut(auth);
      whisper('This account has not been prepared by the Keeper. Ask for a username and password.', { bad: true, ms: 8000 });
      return;
    }
    if (s.explorer.status === 'suspended') {
      await sdk.signOut(auth);
      whisper('This explorer has been suspended by the Keeper.', { bad: true, ms: 8000 });
      return;
    }
    if (!s.explorer.setupComplete) {
      state = s;
      authUi.openSetup(s);
      return;
    }
    showOffline(false);
    state = s;
    if (s.expedition) {
      await expeditions.resumeExpedition(s.expedition);
      return;
    }
    if (expeditions.maybeShowMissedOutcome(s)) return;
    await enterLab(s);
    tutorial.labTour();
  } catch (e) {
    if (e.code === 'NETWORK') { showOffline(true); return; }
    if (e.code === 'UNAUTHENTICATED' || e.code === 'SUSPENDED') { await sdk.signOut(auth); if (e.code === 'SUSPENDED') whisper(e.message, { bad: true, ms: 8000 }); return; }
    whisper(e.message, { bad: true });
    showLanding();
  }
}

sdk.onAuthStateChanged(auth, (user) => { route(user); });

// ---------- connection handling ----------

document.querySelector('[data-action="retry-connection"]').addEventListener('click', () => {
  if (!navigator.onLine) return;
  showOffline(false);
  route(auth.currentUser);
});
window.addEventListener('offline', () => showOffline(true));
window.addEventListener('online', () => { showOffline(false); if (auth.currentUser) refresh().catch(() => {}); });

// A new IST day may begin while the laboratory is open: refresh when the player returns to the tab.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && state && state.registered && document.body.dataset.screen === 'lab') {
    refresh()
      .then((s) => { if (s.daily.justClaimed > 0) whisper(`The Daily Offering: ${s.daily.justClaimed} Gold Coins have been added to your pouch.`); })
      .catch(() => {});
  }
});

// ---------- installable app ----------

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('service-worker.js').catch(() => {});
}

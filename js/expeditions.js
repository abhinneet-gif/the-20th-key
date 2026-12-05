// Expedition flow: the Jungle Keeper → the jungle → a cage → a spell → the outcome → the laboratory.
// Every step is decided by the Worker; a refresh at any point resumes exactly where the player was.

import { Api } from './api.js';
import { auth } from './firebase-config.js';
import { cageSvg, dialogue, ingredient, ingredientOrb, keySvg, loadContent, location as locInfo } from './content.js';
import { closeJungle, currentPosition, initJungle, openJungle } from './jungle.js';
import { initSpells, startSpell } from './spells.js';
import { busy, esc, formatSeconds, prefersReducedMotion, showScreen, whisper } from './ui.js';
import { tutorial } from './tutorial.js';

let ctx = null; // { getState, setState, refresh, goLab }
let exp = null; // current expedition (public view)

const SEEN_KEY = 't20k-seen-outcome';

// ---------------- Keeper ----------------

const KEEPER_SVG = `<svg viewBox="0 0 220 360" role="img" aria-label="The Jungle Keeper, a tall figure of roots and old wood in a carved mask">
  <defs>
    <radialGradient id="kglow" cx="50%" cy="30%" r="60%"><stop offset="0%" stop-color="#f3a64a" stop-opacity=".35"/><stop offset="100%" stop-color="#f3a64a" stop-opacity="0"/></radialGradient>
    <linearGradient id="krobe" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1d3b2c"/><stop offset="100%" stop-color="#07120d"/></linearGradient>
  </defs>
  <ellipse cx="110" cy="110" rx="100" ry="110" fill="url(#kglow)"/>
  <path d="M182 40 C186 120 184 240 188 350" stroke="#5a3d22" stroke-width="9" stroke-linecap="round" fill="none"/>
  <circle cx="182" cy="34" r="12" fill="#7ff0d8" opacity=".85" class="keeper-staff"/>
  <path d="M60 140 C40 200 34 290 30 352 H170 C166 290 160 200 140 140 C130 120 90 120 60 140Z" fill="url(#krobe)"/>
  <path d="M70 150 C64 220 60 300 58 352 M100 140 C98 220 98 300 100 352 M130 150 C134 220 140 300 142 352" stroke="#2e5a3f" stroke-width="3" fill="none" opacity=".7"/>
  <path d="M60 140 C50 160 40 170 26 176 M140 140 C150 156 166 166 182 170" stroke="#5a3d22" stroke-width="10" stroke-linecap="round" fill="none"/>
  <path d="M30 352 C24 336 14 330 6 332 M170 352 C178 334 190 330 200 334 M90 352 C86 340 80 334 72 334" stroke="#4a3320" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M74 58 C74 30 146 30 146 58 L142 112 C130 128 90 128 78 112Z" fill="#7a5532" stroke="#3a2512" stroke-width="3"/>
  <path d="M84 64 C96 58 104 66 104 74 M136 64 C124 58 116 66 116 74 M110 80 V100 M96 108 C104 114 116 114 124 108" stroke="#3a2512" stroke-width="3" fill="none"/>
  <ellipse cx="94" cy="78" rx="7" ry="4" fill="#ffb347" class="keeper-eye"/><ellipse cx="126" cy="78" rx="7" ry="4" fill="#ffb347" class="keeper-eye"/>
  <path d="M74 50 C60 30 64 14 72 8 M146 50 C160 30 156 14 148 8 M100 34 C96 20 100 10 106 4" stroke="#5a3d22" stroke-width="5" fill="none" stroke-linecap="round"/>
  <g fill="#9fe0a8" opacity=".8" class="keeper-motes"><circle cx="40" cy="120" r="2.5"/><circle cx="170" cy="210" r="2"/><circle cx="56" cy="250" r="2"/><circle cx="150" cy="96" r="2.5"/><circle cx="30" cy="300" r="2"/></g>
</svg>`;

function keeperLine(s) {
  const d = dialogue();
  const p = s.progress;
  if (s.expedition) return d.resume;
  if (p.completed) return d.completion;
  if (p.coins < s.settings.expeditionCost) return d.insufficient;
  if (!p.expeditionCount) return d.first;
  const last = p.lastOutcome && p.lastOutcome.kind;
  if (['incorrect', 'timeout', 'abandon-spell'].includes(last)) return d.afterFailure;
  if (p.level >= 19) return d.nineteen;
  if (p.level >= 15) return d.fifteen;
  if (p.level >= 10) return d.ten;
  if (p.level >= 5) return d.five;
  return d.regular;
}

let typeTimer = null;
function typeLine(el, text) {
  clearInterval(typeTimer);
  if (prefersReducedMotion()) { el.textContent = `“${text}”`; return; }
  let i = 0;
  el.textContent = '“';
  el.dataset.full = `“${text}”`;
  typeTimer = setInterval(() => {
    i++;
    el.textContent = `“${text.slice(0, i)}${i >= text.length ? '”' : ''}`;
    if (i >= text.length) clearInterval(typeTimer);
  }, 32);
}

export async function openKeeper() {
  await loadContent();
  const s = await ctx.refresh();
  const screen = document.getElementById('screen-keeper');
  screen.querySelector('.keeper-figure').innerHTML = KEEPER_SVG;
  const line = screen.querySelector('.keeper-line');
  const note = screen.querySelector('.keeper-note');
  const actions = screen.querySelector('.keeper-actions');
  const p = s.progress;
  const cost = s.settings.expeditionCost;
  let buttons = '';
  note.textContent = '';

  if (s.expedition) {
    buttons = '<button class="btn btn--gold" data-action="resume">Return to your expedition</button>';
    note.textContent = 'Your offering was already accepted. You will not pay again.';
  } else if (p.completed) {
    note.textContent = 'All twenty ingredients are yours.';
  } else if (!s.explorer.emailVerified) {
    note.textContent = 'Confirm your email address to pass the Keeper. The link is in your inbox.';
  } else if (s.settings.competitionPhase === 'upcoming') {
    note.textContent = `The jungle opens on ${new Date(s.settings.competitionStartMs).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Kolkata' })} IST.`;
  } else if (s.settings.competitionPhase === 'ended') {
    note.textContent = 'The competition has ended. The Keeper accepts no more offerings.';
  } else if (p.coins < cost) {
    note.textContent = `You have ${p.coins} Gold Coin${p.coins === 1 ? '' : 's'}. The Keeper asks for ${cost}. The Daily Offering brings ${s.settings.dailyReward} more after midnight IST.`;
  } else {
    buttons = `<button class="btn btn--gold" data-action="pay-keeper">Offer ${cost} Gold Coins</button>`;
    note.textContent = `You carry ${p.coins} Gold Coins. Each expedition lets you search one place in the jungle.`;
  }
  actions.innerHTML = `${buttons}<button class="btn btn--ghost" data-action="keeper-leave">Return to the laboratory</button>`;
  showScreen('keeper');
  typeLine(line, keeperLine(s));
  actions.querySelector('button').focus({ preventScroll: true });
}

// ---------------- Jungle ----------------

async function goJungle(expedition) {
  exp = expedition;
  const s = ctx.getState();
  showScreen('jungle');
  openJungle({
    expedition,
    progress: s.progress,
    avatarId: s.explorer.avatarId,
    onSearch: searchHere,
    onSavePosition: (pos) => { Api.position(exp.id, pos).catch(() => {}); },
  });
  document.querySelector('#screen-jungle .jungle-viewport').focus({ preventScroll: true });
  tutorial.jungleTips();
}

async function searchHere(loc, pos, button) {
  busy(button, true);
  try {
    const r = await Api.search(exp.id, loc.id, pos);
    if (r.outcome) return showOutcome(r.outcome);
    closeJungle();
    showCage(r.expedition);
  } catch (e) {
    handleError(e);
  } finally {
    busy(button, false);
  }
}

// ---------------- Cage ----------------

function showCage(expedition) {
  exp = expedition;
  const screen = document.getElementById('screen-cage');
  const loc = locInfo(exp.locationId);
  const ing = ingredient(exp.ingredientId);
  screen.querySelector('.cage-place').textContent = loc.coord;
  screen.querySelector('.cage-title').textContent = loc.name;
  screen.querySelector('.cage-tale').innerHTML = `<p>${esc(loc.teaser)}</p>
    <p>Deep inside, half hidden by roots and mist, you find a cage that no ordinary key could open. Something glows within it, waiting.</p>
    <p>Symbols kindle along the bars. The cage is not locked. It is enchanted, and it is waiting for a spell.</p>`;
  screen.querySelector('.cage-art').innerHTML = cageSvg(exp.ingredientId);
  screen.querySelector('.cage-ingredient').textContent = ing.name;
  screen.querySelector('.cage-essence').textContent = `Essence of ${ing.essence}`;
  screen.querySelector('.cage-legend').textContent = `Freed, it becomes one of the twenty essences of the vanished creature, and forges the ${ing.key}.`;
  showScreen('cage');
  tutorial.cageTip();
}

async function reveal(button) {
  busy(button, true);
  try {
    const r = await Api.reveal(exp.id);
    if (r.outcome) return showOutcome(r.outcome);
    beginSpell(r.expedition);
  } catch (e) {
    handleError(e);
  } finally {
    busy(button, false);
  }
}

// ---------------- Spell ----------------

function beginSpell(expedition) {
  exp = expedition;
  const spell = expedition.spell;
  startSpell({
    spell,
    onChoose: (optionId) => answer(spell.attemptId, optionId),
    onExpire: settleAfterDeadline,
    onSignal: (kind) => { Api.signal(exp.id, kind).catch(() => {}); },
  });
}

async function answer(attemptId, optionId) {
  // The answer is idempotent on the server, so retrying after a network blip is safe.
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await Api.answer(exp.id, attemptId, optionId);
      return showOutcome(r.outcome);
    } catch (e) {
      if (e.code !== 'NETWORK' || attempt === 2) return handleError(e);
      await new Promise((res) => setTimeout(res, 700));
    }
  }
}

async function settleAfterDeadline() {
  try {
    const s = await ctx.refresh();
    if (s.expedition && s.expedition.status === 'spell') {
      // Server clock still within grace: ask again shortly.
      setTimeout(settleAfterDeadline, 1000);
      return;
    }
    if (s.progress.lastOutcome) showOutcome(s.progress.lastOutcome);
    else ctx.goLab();
  } catch (e) {
    handleError(e);
  }
}

async function abandon() {
  if (!exp) return;
  const inSpell = exp.status === 'spell';
  const ok = await confirmBox(inSpell
    ? { title: 'Abandon the spell?', text: 'The jungle records 16 seconds, as for a failed spell.', yes: 'Abandon the spell', no: 'Keep casting' }
    : { title: 'Leave the jungle?', text: 'The Keeper keeps your two coins. No time is recorded, and any cage you found stays in the jungle.', yes: 'Leave the jungle', no: 'Stay' });
  if (!ok) { if (inSpell) beginSpell(exp); return; }
  try {
    const r = await Api.abandon(exp.id);
    closeJungle();
    showOutcome(r.outcome);
  } catch (e) {
    handleError(e);
  }
}

// ---------------- Outcome ----------------

const OUTCOME_TEXT = {
  success: ['Spell Successful', 'The key turns. The cage dissolves into light.'],
  incorrect: ['Spell Backfired', 'The spell was corrupted. The wilderness has reclaimed its secret.'],
  timeout: ['Spell Faded', 'The final rune has faded. The enchantment remains unbroken.'],
  'abandon-spell': ['Spell Abandoned', 'You turned away from the cage. The jungle remembers the attempt.'],
  abandon: ['Expedition Ended', 'You leave the jungle. The Keeper keeps his two coins; nothing else is lost.'],
};

export function showOutcome(outcome) {
  closeJungle();
  exp = null;
  try { localStorage.setItem(SEEN_KEY, outcome.expeditionId); } catch { /* private mode */ }
  const screen = document.getElementById('screen-result');
  const [title, line] = OUTCOME_TEXT[outcome.kind] || OUTCOME_TEXT.abandon;
  const ing = outcome.ingredientId ? ingredient(outcome.ingredientId) : null;
  screen.dataset.kind = outcome.kind;
  screen.querySelector('.result-title').textContent = title;
  let lineText = line;
  if (outcome.kind === 'success' && ing) lineText = `${line} ${ing.name} is yours, and the ${ing.key} hangs on your keyring.`;
  screen.querySelector('.result-line').textContent = lineText;
  const art = screen.querySelector('.result-art');
  if (outcome.kind === 'success' && ing) {
    art.innerHTML = `<div class="unlock"><div class="unlock-cage">${cageSvg(ing.id)}</div><div class="unlock-key">${keySvg(ing.id)}</div></div>`;
  } else if (ing && outcome.kind !== 'abandon') {
    art.innerHTML = `<div class="backfire">${cageSvg(ing.id)}</div>`;
  } else {
    art.innerHTML = '';
  }
  const rows = [];
  if (outcome.kind !== 'abandon') rows.push(['Recorded spell time', formatSeconds(outcome.recordedMs)]);
  if (outcome.kind === 'success') {
    rows.push(['Gold Coins', `+${outcome.coinsAwarded}`]);
    rows.push(['Ingredients', `${outcome.level} of 20`]);
  }
  screen.querySelector('.result-stats').innerHTML = rows.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('');
  screen.querySelector('[data-action="return-to-lab"]').textContent = outcome.completed ? 'Return to the laboratory: the Chamber of Genesis awaits' : 'Return to the laboratory';
  showScreen('result');
  screen.querySelector('[data-action="return-to-lab"]').focus({ preventScroll: true });
}

/** Shows an outcome the player has not seen yet (for example a spell that faded while they were away). */
export function maybeShowMissedOutcome(state) {
  const o = state.progress.lastOutcome;
  // Only spells that faded while the player was away need to be shown; answered ones were seen already.
  if (!o || state.expedition || o.kind !== 'timeout') return false;
  let seen = null;
  try { seen = localStorage.getItem(SEEN_KEY); } catch { /* ignore */ }
  if (seen === o.expeditionId || Date.now() - o.atMs > 6 * 3600 * 1000) return false;
  showOutcome(o);
  return true;
}

/** Continues an active expedition after a refresh or a return visit. */
export async function resumeExpedition(expedition) {
  await loadContent();
  exp = expedition;
  if (expedition.status === 'walking') return goJungle(expedition);
  if (expedition.status === 'cage') return showCage(expedition);
  if (expedition.status === 'spell') return beginSpell(expedition);
  return ctx.goLab();
}

// ---------------- helpers ----------------

function handleError(e) {
  if (e.code === 'EXPEDITION_OVER' && e.outcome) return showOutcome(e.outcome);
  if (e.code === 'EXPEDITION_OVER') { whisper(e.message); return ctx.goLab(); }
  whisper(e.message, { bad: true, ms: 6000 });
  if (['NO_SPELLS', 'COMPETITION_ENDED', 'MAINTENANCE', 'SUSPENDED'].includes(e.code)) ctx.goLab();
}

function confirmBox({ title, text, yes, no }) {
  const d = document.getElementById('confirm');
  d.querySelector('h2').textContent = title;
  d.querySelector('p').textContent = text;
  d.querySelector('[value="yes"]').textContent = yes;
  d.querySelector('[value="no"]').textContent = no;
  d.returnValue = 'no';
  d.showModal();
  d.querySelector('[value="no"]').focus();
  return new Promise((resolve) => d.addEventListener('close', () => resolve(d.returnValue === 'yes'), { once: true }));
}

export function initExpeditions(context) {
  ctx = context;
  initJungle();
  initSpells({ onAbandon: abandon });

  document.getElementById('screen-keeper').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-action]');
    if (!b) return;
    if (b.dataset.action === 'keeper-leave') return ctx.goLab();
    if (b.dataset.action === 'resume') return resumeExpedition(ctx.getState().expedition);
    if (b.dataset.action === 'pay-keeper') {
      busy(b, true);
      try {
        const r = await Api.enter();
        if (r.previousOutcome) return showOutcome(r.previousOutcome);
        whisper(r.resumed ? 'Your expedition continues.' : `The Keeper accepts your ${ctx.getState().settings.expeditionCost} coins. The way is open.`);
        await goJungle(r.expedition);
      } catch (err) {
        if (err.code === 'EMAIL_NOT_VERIFIED') {
          await auth.currentUser.reload().catch(() => {});
          await auth.currentUser.getIdToken(true).catch(() => {});
        }
        handleError(err);
      } finally {
        busy(b, false);
      }
    }
  });
  document.querySelector('#screen-keeper .keeper-line').addEventListener('click', (e) => {
    clearInterval(typeTimer);
    if (e.currentTarget.dataset.full) e.currentTarget.textContent = e.currentTarget.dataset.full;
  });

  document.getElementById('screen-jungle').addEventListener('click', (e) => {
    if (e.target.closest('[data-action="abandon-expedition"]')) abandon();
  });
  document.getElementById('screen-cage').addEventListener('click', (e) => {
    const b = e.target.closest('[data-action]');
    if (!b) return;
    if (b.dataset.action === 'reveal-spell') reveal(b);
    if (b.dataset.action === 'abandon-expedition') abandon();
  });
  document.querySelector('#screen-result [data-action="return-to-lab"]').addEventListener('click', () => ctx.goLab({ greet: false }));
}

export const currentExpedition = () => exp;
export { currentPosition, ingredientOrb };

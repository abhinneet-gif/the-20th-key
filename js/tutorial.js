// The tutorial: a short guided tour of the laboratory, an optional practice spell that never
// counts, and one-time tips the first time a player enters the jungle and finds a cage.
// Progress is remembered on this device; the tour can be replayed from the Rules scroll.

import { startSpell } from './spells.js';
import { esc, formatSeconds, showScreen } from './ui.js';

const KEYS = { tour: 't20k-tour-done', jungle: 't20k-tip-jungle', cage: 't20k-tip-cage' };
const seen = (k) => { try { return localStorage.getItem(k) === '1'; } catch { return false; } };
const mark = (k) => { try { localStorage.setItem(k, '1'); } catch { /* ignore */ } };

let ctx = null; // { goLab }

const LAB_TOUR = [
  { title: 'Welcome to your laboratory', text: 'Every expedition begins and ends here. This short tour shows how the game works. It takes under a minute.', next: 'Show me' },
  { target: '.lab-bar__coins', title: 'The Golden Pouch', text: 'Gold Coins pay for expeditions. You began with 3. Coins cannot be bought; they are earned by playing.' },
  { target: '.lab-scene [data-object="offering"]', title: 'The Daily Offering', text: 'Every day after midnight IST, 3 more coins arrive the first time you visit. Unused coins carry forward, but missed days are not repaid.' },
  { target: '.lab-scene [data-object="portal"]', title: 'The Jungle Portal', text: 'The Jungle Keeper waits beyond this arch. Pay him 2 coins to enter the jungle and search one of its twenty locations.' },
  { target: '.lab-scene [data-object="circle"]', title: 'The Alchemical Circle', text: 'Each location hides a cage holding one of twenty ingredients. Break the cage with the right spell and its slot lights up here. Fill all twenty to awaken what was lost.' },
  { target: '.lab-scene [data-object="hourglass"]', title: 'Spells are timed', text: 'A spell is a question with four answers and 15 seconds. Your first choice is final. A correct answer keeps the ingredient and returns 1 coin. A wrong answer records 16 seconds; letting time run out records 15. Forty spells hide in the jungle, and twenty correct ones clear the game.' },
  { target: '.home-chronicle', title: 'The Chronicle of Alchemists', text: 'Your rank is always shown here. Explorers are ranked first by ingredients collected, then by the lowest total spell time. Walking and reading never count against you. Open the Chronicle to see every explorer.' },
  { target: '.lab-scene [data-object="rules"]', title: 'The Rules of the Expedition', text: 'Everything you have just seen is written here. You can replay this tour from the Rules scroll at any time.' },
  { title: 'Try a practice spell?', text: 'A practice spell works exactly like a real one, but it costs nothing and is never recorded.', next: 'Try a practice spell', alt: 'Finish the tour' },
];

const JUNGLE_TIPS = [
  { target: '.jungle-viewport', title: 'Walking is free', text: 'Use the arrow keys or W, A, S, D, the arrows on screen, or tap a place to walk there. Mountains, deep water and ancient trees block the way.' },
  { target: '.jungle-viewport', title: 'Twenty glowing sigils', text: 'Each sigil is a location. Gold ones are unexplored, violet ones you searched before, and grey ones are already yours. Stand on one to search it.' },
  { target: '.jungle-where', title: 'Choose freely, then commit', text: 'Change your mind as often as you like. Once you search a place, this expedition is committed to it.' },
];

const CAGE_TIPS = [
  { target: '[data-action="reveal-spell"]', title: 'No clock is running yet', text: 'Read the cage at your own pace. When you choose Reveal the Spell, fifteen runes begin to fade, one per second. Your first choice is final.' },
];

// ---------------- coach ----------------

let run = null;

function place(step) {
  const coach = document.getElementById('coach');
  const hole = coach.querySelector('.coach-hole');
  const card = coach.querySelector('.coach-card');
  const target = step.target ? document.querySelector(step.target) : null;
  coach.classList.toggle('no-hole', !target);
  card.style.left = '';
  card.style.top = '';
  if (!target) {
    hole.style.cssText = 'display:none';
    card.classList.add('is-centred');
    return;
  }
  card.classList.remove('is-centred');
  target.scrollIntoView({ block: 'center', behavior: 'instant' });
  const r = target.getBoundingClientRect();
  const pad = 8;
  hole.style.cssText = `display:block;left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px`;
  const cw = Math.min(380, window.innerWidth - 24);
  const ch = card.offsetHeight || 220;
  let top = r.bottom + 16;
  if (top + ch > window.innerHeight - 12) top = Math.max(12, r.top - ch - 16);
  if (top + ch > window.innerHeight - 12) top = Math.max(12, window.innerHeight - ch - 12);
  const left = Math.min(Math.max(12, r.left + r.width / 2 - cw / 2), window.innerWidth - cw - 12);
  card.style.left = `${left}px`;
  card.style.top = `${top}px`;
}

function render() {
  const { steps, i } = run;
  const step = steps[i];
  const coach = document.getElementById('coach');
  coach.querySelector('.coach-step').textContent = steps.length > 1 ? `${i + 1} of ${steps.length}` : '';
  coach.querySelector('#coach-title').textContent = step.title;
  coach.querySelector('.coach-text').textContent = step.text;
  const next = coach.querySelector('[data-coach="next"]');
  const skip = coach.querySelector('[data-coach="skip"]');
  next.textContent = step.next || (i === steps.length - 1 ? 'Got it' : 'Next');
  skip.textContent = step.alt || (steps.length > 1 ? 'Skip tutorial' : 'Close');
  coach.hidden = false;
  place(step);
  requestAnimationFrame(() => place(step));
  next.focus({ preventScroll: true });
}

function finish(choice) {
  const r = run;
  run = null;
  document.getElementById('coach').hidden = true;
  if (r && r.onDone) r.onDone(choice);
}

function startCoach(steps, onDone) {
  run = { steps, i: 0, onDone };
  render();
}

function onCoachClick(e) {
  const b = e.target.closest('[data-coach]');
  if (!b || !run) return;
  const last = run.i === run.steps.length - 1;
  if (b.dataset.coach === 'skip') return finish(last ? 'alt' : 'skip');
  if (last) return finish('next');
  run.i += 1;
  render();
}

// ---------------- practice spell ----------------

const PRACTICE = {
  text: 'Which vessel do alchemists use to distil liquids?',
  options: [
    { id: 'p-a', text: 'Alembic' },
    { id: 'p-b', text: 'Astrolabe' },
    { id: 'p-c', text: 'Sextant' },
    { id: 'p-d', text: 'Hourglass' },
  ],
  correct: 'p-a',
};

function practiceSpell() {
  const options = PRACTICE.options.slice().sort(() => Math.random() - 0.5);
  const started = Date.now();
  const show = (kind, ms) => {
    const screen = document.getElementById('screen-result');
    screen.dataset.kind = kind;
    screen.querySelector('.result-art').innerHTML = '';
    screen.querySelector('.result-title').textContent = kind === 'success' ? 'Practice spell successful' : kind === 'timeout' ? 'Practice spell faded' : 'Practice spell backfired';
    screen.querySelector('.result-line').textContent = kind === 'success'
      ? 'Well cast. In the jungle, that would free the ingredient and return 1 Gold Coin.'
      : `The answer was “Alembic”. In the jungle, the correct answer is never revealed, and the ingredient would slip back into the wilds.`;
    screen.querySelector('.result-stats').innerHTML = `<dt>Time it would record</dt><dd>${esc(formatSeconds(ms))}</dd><dt>Counted towards your rank</dt><dd>No</dd>`;
    screen.querySelector('[data-action="return-to-lab"]').textContent = 'Return to the laboratory';
    showScreen('result');
  };
  startSpell({
    spell: { text: PRACTICE.text, options, durationMs: 15000 },
    practice: true,
    onChoose: async (id) => show(id === PRACTICE.correct ? 'success' : 'incorrect', id === PRACTICE.correct ? Date.now() - started : 16000),
    onExpire: async () => show('timeout', 15000),
  });
}

// ---------------- public ----------------

export const tutorial = {
  init(context) {
    ctx = context;
    document.getElementById('coach').addEventListener('click', onCoachClick);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && run) finish('skip'); });
    window.addEventListener('resize', () => { if (run) place(run.steps[run.i]); });
  },

  /** Runs the laboratory tour on first visit, or whenever force is true. */
  labTour(force = false) {
    if (!force && seen(KEYS.tour)) return;
    if (run) return;
    startCoach(LAB_TOUR, (choice) => {
      mark(KEYS.tour);
      if (choice === 'next') practiceSpell();
    });
  },

  jungleTips(force = false) {
    if ((!force && seen(KEYS.jungle)) || run) return;
    setTimeout(() => startCoach(JUNGLE_TIPS, () => mark(KEYS.jungle)), 400);
  },

  cageTip(force = false) {
    if ((!force && seen(KEYS.cage)) || run) return;
    setTimeout(() => startCoach(CAGE_TIPS, () => mark(KEYS.cage)), 300);
  },

  practice: practiceSpell,

  reset() {
    for (const k of Object.values(KEYS)) { try { localStorage.removeItem(k); } catch { /* ignore */ } }
  },
};

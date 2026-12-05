// The spell screen: one question, four inscriptions, fifteen runes that go dark one per second.
// The deadline comes from the server; the browser only displays it.

import { serverNow } from './api.js';
import { esc, prefersReducedMotion, showScreen } from './ui.js';

const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉ';
let active = null;

function buildRunes(total) {
  const g = document.querySelector('#screen-spell .timer-runes');
  g.innerHTML = [...RUNES].slice(0, total).map((r, i) => {
    const a = (i / total) * Math.PI * 2 - Math.PI / 2;
    return `<text x="${(100 + Math.cos(a) * 82).toFixed(1)}" y="${(100 + Math.sin(a) * 82).toFixed(1)}" class="trune" data-i="${i}">${r}</text>`;
  }).join('');
}

function stop() {
  if (!active) return;
  cancelAnimationFrame(active.raf);
  document.removeEventListener('visibilitychange', active.onVis);
  window.removeEventListener('blur', active.onBlur);
  const area = document.querySelector('#screen-spell .spell-area');
  area.removeEventListener('copy', active.onCopy);
  area.removeEventListener('cut', active.onCopy);
  area.removeEventListener('contextmenu', active.onContext);
  document.body.classList.remove('spell-urgent', 'spell-critical');
  active = null;
}

/**
 * Shows a spell.
 *   spell: { text, options: [{id,text}], deadlineMs, durationMs }
 *   practice: local timer, nothing sent to the server
 *   onChoose(optionId) → Promise   (resolves when the server has answered)
 *   onExpire() → Promise           (called once after the last rune fades)
 *   onSignal(kind)                 (fair-play signals; not used in practice)
 */
export function startSpell({ spell, practice = false, onChoose, onExpire, onSignal = () => {} }) {
  stop();
  const screen = document.getElementById('screen-spell');
  const total = Math.round((spell.durationMs || 15000) / 1000);
  screen.querySelector('.spell-practice').hidden = !practice;
  screen.querySelector('.spell-abandon').hidden = practice;
  screen.querySelector('.spell-question').textContent = spell.text;
  const opts = screen.querySelector('.spell-options');
  opts.innerHTML = spell.options.map((o, i) => `<button class="inscription" data-option="${esc(o.id)}"><span class="inscription__mark" aria-hidden="true">${['ᚨ', 'ᛒ', 'ᚲ', 'ᛞ'][i]}</span><span class="inscription__text">${esc(o.text)}</span></button>`).join('');
  buildRunes(total);
  showScreen('spell');

  const now = practice ? () => Date.now() : serverNow;
  const deadline = practice ? Date.now() + spell.durationMs : spell.deadlineMs;
  let signals = 0;
  const sig = (kind) => { if (!practice && signals < 5) { signals++; onSignal(kind); } };

  active = {
    done: false,
    raf: 0,
    onVis: () => { if (document.visibilityState === 'hidden') sig('hidden'); },
    onBlur: () => sig('blur'),
    onCopy: (e) => { e.preventDefault(); sig('copy'); },
    onContext: (e) => e.preventDefault(),
  };
  const me = active;
  document.addEventListener('visibilitychange', me.onVis);
  window.addEventListener('blur', me.onBlur);
  const area = screen.querySelector('.spell-area');
  area.addEventListener('copy', me.onCopy);
  area.addEventListener('cut', me.onCopy);
  area.addEventListener('contextmenu', me.onContext);

  const number = screen.querySelector('.timer-number');
  const sr = screen.querySelector('.timer-sr');
  const runes = [...screen.querySelectorAll('.trune')];
  let lastShown = -1;

  function frame() {
    if (active !== me || me.done) return;
    const leftMs = Math.max(0, deadline - now());
    const secs = Math.ceil(leftMs / 1000);
    if (secs !== lastShown) {
      lastShown = secs;
      number.textContent = secs;
      runes.forEach((r, i) => r.classList.toggle('is-out', i >= secs));
      document.body.classList.toggle('spell-urgent', secs <= 5 && secs > 2);
      document.body.classList.toggle('spell-critical', secs <= 2);
      if (secs === 10 || secs === 5 || secs <= 3) sr.textContent = `${secs} seconds left`;
    }
    if (leftMs <= 0) {
      me.done = true;
      lock(null);
      screen.querySelector('.spell-question').insertAdjacentHTML('afterend', '<p class="spell-faded">The final rune has faded…</p>');
      // Give the server's grace period time to pass before asking it to settle the spell.
      setTimeout(() => { if (active === me) { stop(); onExpire(); } }, practice ? 600 : 1600);
      return;
    }
    me.raf = requestAnimationFrame(frame);
  }

  function lock(chosen) {
    for (const b of opts.querySelectorAll('.inscription')) {
      b.disabled = true;
      if (b.dataset.option === chosen) b.classList.add('is-chosen');
    }
  }

  opts.onclick = async (e) => {
    const b = e.target.closest('.inscription');
    if (!b || me.done) return;
    me.done = true;
    lock(b.dataset.option);
    stop();
    await onChoose(b.dataset.option);
  };

  screen.querySelector('.spell-faded')?.remove();
  me.raf = requestAnimationFrame(frame);
  opts.querySelector('.inscription').focus({ preventScroll: true });
}

export function stopSpell() { stop(); }

export function initSpells({ onAbandon }) {
  document.querySelector('#screen-spell .spell-abandon').addEventListener('click', () => {
    if (!active || active.done) return;
    active.done = true;
    stop();
    onAbandon();
  });
}

export const reducedMotion = prefersReducedMotion;

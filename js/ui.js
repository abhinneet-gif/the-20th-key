// Small UI helpers shared by every screen.

const screens = ['boot', 'landing', 'auth', 'prologue', 'lab', 'keeper', 'jungle', 'cage', 'spell', 'result', 'chronicle'];

export function showScreen(name) {
  for (const s of screens) {
    const el = document.getElementById(`screen-${s}`);
    if (el) el.hidden = s !== name;
  }
  document.body.classList.toggle('indoors', !['boot', 'landing', 'auth'].includes(name));
  document.body.dataset.screen = name;
  const target = document.getElementById(`screen-${name}`);
  const heading = target && target.querySelector('h1, h2:not([hidden])');
  if (heading && name !== 'landing') {
    heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
  }
  window.scrollTo(0, 0);
}

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

let whisperTimer;
export function whisper(message, { bad = false, ms = 4200 } = {}) {
  const el = document.getElementById('whisper');
  el.textContent = message;
  el.classList.toggle('is-bad', bad);
  el.hidden = false;
  clearTimeout(whisperTimer);
  whisperTimer = setTimeout(() => { el.hidden = true; }, ms);
}

export function busy(button, on) {
  if (!button) return;
  button.setAttribute('aria-busy', on ? 'true' : 'false');
  button.disabled = on;
}

/** Seconds with two decimals, e.g. 12.34 s. Null shows an em dash. */
export function formatSeconds(ms) {
  if (ms === null || ms === undefined) return '—';
  return `${(ms / 1000).toFixed(2)} s`;
}

export function formatDuration(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h) return `${h} h ${String(m).padStart(2, '0')} min`;
  if (m) return `${m} min ${String(s).padStart(2, '0')} s`;
  return `${s} s`;
}

export function formatWhen(ms) {
  return new Date(ms).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }) + ' IST';
}

export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('reduce-motion');
}

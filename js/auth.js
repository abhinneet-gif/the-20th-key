// Account screens: choosing an alchemist, registration, sign-in, password recovery,
// and finishing an account that exists in Firebase but has no explorer yet.

import { auth, sdk } from './firebase-config.js';
import { Api } from './api.js';
import { avatarInfo, avatarSvg, loadAvatars } from './avatars.js';
import { busy, esc, showScreen } from './ui.js';

const screen = () => document.getElementById('screen-auth');
const modeEl = (m) => screen().querySelector(`[data-mode="${m}"]`);

let selectedAvatar = null;
let completing = false; // signed in already, explorer still to be created
let flowBusy = false;
let callbacks = { onRegistered: () => {} };

export const authFlowBusy = () => flowBusy;

// Mirrors the server's rules so players get instant feedback. The server stays authoritative.
const RESERVED = new Set(['admin', 'administrator', 'moderator', 'mod', 'support', 'system', 'staff', 'official', 'keeper', 'the-keeper', 'jungle-keeper', 'the-jungle-keeper', 'aetheryon', 'audigital', 'au-digital']);
export function nameProblem(raw) {
  const n = (raw || '').trim();
  if (n.length < 3) return 'Explorer names need at least 3 characters.';
  if (n.length > 20) return 'Explorer names can have at most 20 characters.';
  if (!/^[A-Za-z0-9][A-Za-z0-9 _-]*[A-Za-z0-9]$/.test(n)) return 'Use letters, numbers, spaces, hyphens or underscores, starting and ending with a letter or number.';
  if (/[ _-]{2,}/.test(n)) return 'Avoid repeating spaces, hyphens or underscores.';
  if (RESERVED.has(n.toLowerCase().replace(/[ _-]+/g, '-'))) return 'That name belongs to the jungle. Choose another.';
  return null;
}

const FIREBASE_ERRORS = {
  'auth/email-already-in-use': 'An explorer already uses this email. Sign in instead.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/missing-email': 'Enter your email address.',
  'auth/weak-password': 'Choose a stronger password of at least 8 characters.',
  'auth/missing-password': 'Enter your password.',
  'auth/invalid-credential': 'That email and password do not match.',
  'auth/invalid-login-credentials': 'That email and password do not match.',
  'auth/wrong-password': 'That email and password do not match.',
  'auth/user-not-found': 'That email and password do not match.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes, then try again.',
  'auth/network-request-failed': 'No connection. Check your network and try again.',
  'auth/user-disabled': 'This account has been disabled. Contact contact@audigital.in.',
  'auth/operation-not-allowed': 'Email sign-in is not switched on for this game yet.',
};
export const authMessage = (e) => FIREBASE_ERRORS[e && e.code] || (e && e.message) || 'Something went wrong. Try again.';

function setMode(mode) {
  for (const el of screen().querySelectorAll('.auth-mode')) el.hidden = el.dataset.mode !== mode;
  for (const el of screen().querySelectorAll('.form-error, .form-ok')) el.textContent = '';
  showScreen('auth');
  const first = modeEl(mode).querySelector('h2');
  if (first) { first.setAttribute('tabindex', '-1'); first.focus({ preventScroll: true }); }
}

export function openAuth(mode) {
  if (mode === 'register') {
    completing = false;
    renderAvatarGrid();
    setMode('register-avatar');
  } else {
    setMode(mode);
  }
}

/** Shown when someone signs in but never finished creating their explorer. */
export function openCompleteRegistration() {
  completing = true;
  renderAvatarGrid();
  setMode('register-avatar');
}

// ---------- alchemist choice ----------

function renderAvatarGrid() {
  const grid = modeEl('register-avatar').querySelector('.avatar-grid');
  const list = (window.__avatars || []);
  grid.innerHTML = list
    .map((a, i) => `<button type="button" class="avatar-choice" role="radio" data-id="${a.id}"
        aria-checked="${a.id === selectedAvatar}" tabindex="${(selectedAvatar ? a.id === selectedAvatar : i === 0) ? 0 : -1}"
        aria-label="${esc(a.name)}">${avatarSvg(a.id)}</button>`)
    .join('');
  updateAvatarCaption();
}

function updateAvatarCaption() {
  const cap = modeEl('register-avatar').querySelector('.avatar-caption');
  const info = selectedAvatar && avatarInfo(selectedAvatar);
  cap.innerHTML = info ? `<strong>${esc(info.name)}</strong><span>${esc(info.description)}</span>` : '<span>Select a portrait to see who they are.</span>';
  modeEl('register-avatar').querySelector('[data-action="avatar-next"]').disabled = !selectedAvatar;
}

function selectAvatar(id, focus) {
  selectedAvatar = id;
  for (const b of modeEl('register-avatar').querySelectorAll('.avatar-choice')) {
    const on = b.dataset.id === id;
    b.setAttribute('aria-checked', String(on));
    b.tabIndex = on ? 0 : -1;
    if (on && focus) b.focus();
  }
  updateAvatarCaption();
}

/** Arrow-key navigation for any avatar radiogroup. */
export function radiogroupKeys(e, choose) {
  const items = [...e.currentTarget.querySelectorAll('[role="radio"]')];
  const idx = items.indexOf(document.activeElement);
  if (idx < 0) return;
  const cols = getComputedStyle(e.currentTarget).gridTemplateColumns.split(' ').length;
  const delta = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
  if (!delta) return;
  e.preventDefault();
  const next = items[(idx + delta + items.length) % items.length];
  choose(next.dataset.id, true);
}

// ---------- details ----------

function showDetails() {
  const form = modeEl('register-details');
  form.querySelector('.chosen-avatar__art').innerHTML = avatarSvg(selectedAvatar);
  form.querySelector('.when-new-account').hidden = completing;
  form.querySelector('.page-title').textContent = completing ? 'Name your explorer' : 'Sign the manuscript';
  setMode('register-details');
  form.querySelector('[name="explorerName"]').focus();
}

let nameTimer = null;
let nameSeq = 0;
function setNameHint(text, kind) {
  const hint = modeEl('register-details').querySelector('[data-hint="name"]');
  const input = modeEl('register-details').querySelector('[name="explorerName"]');
  hint.textContent = text;
  hint.classList.toggle('is-bad', kind === 'bad');
  hint.classList.toggle('is-good', kind === 'good');
  input.setAttribute('aria-invalid', String(kind === 'bad'));
}

function onNameInput(e) {
  const value = e.target.value;
  clearTimeout(nameTimer);
  const problem = nameProblem(value);
  if (problem) {
    setNameHint(value.trim() ? problem : '3–20 letters or numbers. Other explorers will see this name.', value.trim() ? 'bad' : null);
    return;
  }
  setNameHint('Checking the registry…', null);
  const seq = ++nameSeq;
  nameTimer = setTimeout(async () => {
    try {
      const r = await Api.checkName(value.trim());
      if (seq !== nameSeq) return;
      setNameHint(r.available ? 'This name is free.' : r.reason, r.available ? 'good' : 'bad');
    } catch {
      if (seq === nameSeq) setNameHint('Could not check the name right now. You can still continue.', null);
    }
  }, 550);
}

async function onRegisterSubmit(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const err = form.querySelector('.form-error');
  const submit = form.querySelector('[type="submit"]');
  err.textContent = '';
  const explorerName = form.explorerName.value.trim();
  const email = form.email.value.trim();
  const password = form.password.value;

  const problem = nameProblem(explorerName);
  if (problem) { setNameHint(problem, 'bad'); form.explorerName.focus(); return; }
  if (!completing) {
    if (!email || !form.email.checkValidity()) { err.textContent = 'Enter a valid email address.'; form.email.focus(); return; }
    if (password.length < 8) { err.textContent = 'Choose a password of at least 8 characters.'; form.password.focus(); return; }
  }
  if (!form.acceptTerms.checked) { err.textContent = 'Accept the Terms of Play and Privacy Policy to continue.'; return; }

  flowBusy = true;
  busy(submit, true);
  try {
    const check = await Api.checkName(explorerName);
    if (!check.available) { setNameHint(check.reason, 'bad'); form.explorerName.focus(); return; }

    if (!completing) {
      await sdk.createUserWithEmailAndPassword(auth, email, password);
      completing = true; // from here on the Firebase account exists
    }
    const state = await Api.register({ explorerName, avatarId: selectedAvatar, acceptTerms: true });
    if (auth.currentUser && !auth.currentUser.emailVerified) {
      sdk.sendEmailVerification(auth.currentUser, { url: location.origin + location.pathname }).catch(() => {});
    }
    form.reset();
    await callbacks.onRegistered(state);
  } catch (ex) {
    if (ex.code === 'NAME_TAKEN' || ex.code === 'INVALID_NAME') {
      setNameHint(ex.message, 'bad');
      form.explorerName.focus();
    } else {
      err.textContent = ex.code && ex.code.startsWith('auth/') ? authMessage(ex) : ex.message;
    }
    if (completing) form.querySelector('.when-new-account').hidden = true;
  } finally {
    flowBusy = false;
    busy(submit, false);
  }
}

async function onLoginSubmit(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const err = form.querySelector('.form-error');
  const submit = form.querySelector('[type="submit"]');
  err.textContent = '';
  const email = form.email.value.trim();
  if (!email || !form.password.value) { err.textContent = 'Enter your email and password.'; return; }
  busy(submit, true);
  try {
    await sdk.signInWithEmailAndPassword(auth, email, form.password.value);
    form.reset(); // the app's auth listener takes the explorer to the laboratory
  } catch (ex) {
    err.textContent = authMessage(ex);
  } finally {
    busy(submit, false);
  }
}

async function onResetSubmit(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const err = form.querySelector('.form-error');
  const ok = form.querySelector('.form-ok');
  const submit = form.querySelector('[type="submit"]');
  err.textContent = ''; ok.textContent = '';
  const email = form.email.value.trim();
  if (!email || !form.email.checkValidity()) { err.textContent = 'Enter a valid email address.'; return; }
  busy(submit, true);
  try {
    await sdk.sendPasswordResetEmail(auth, email, { url: location.origin + location.pathname });
    ok.textContent = 'If an explorer is registered with that email, a recovery link is on its way. Check your spam folder too.';
  } catch (ex) {
    if (ex.code === 'auth/user-not-found') ok.textContent = 'If an explorer is registered with that email, a recovery link is on its way. Check your spam folder too.';
    else err.textContent = authMessage(ex);
  } finally {
    busy(submit, false);
  }
}

export async function initAuthScreens({ onRegistered }) {
  callbacks.onRegistered = onRegistered;
  window.__avatars = await loadAvatars();
  const root = screen();

  root.addEventListener('click', (e) => {
    const choice = e.target.closest('.avatar-choice');
    if (choice && modeEl('register-avatar').contains(choice)) selectAvatar(choice.dataset.id, false);
    const act = e.target.closest('[data-action]');
    if (!act) return;
    switch (act.dataset.action) {
      case 'avatar-next': if (selectedAvatar) showDetails(); break;
      case 'change-avatar':
      case 'details-back': renderAvatarGrid(); setMode('register-avatar'); break;
      case 'toggle-password': {
        const input = act.parentElement.querySelector('input');
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        act.textContent = show ? 'Hide' : 'Show';
        act.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
        break;
      }
      default:
    }
  });
  modeEl('register-avatar').querySelector('.avatar-grid').addEventListener('keydown', (e) => radiogroupKeys(e, selectAvatar));
  modeEl('register-details').addEventListener('submit', onRegisterSubmit);
  modeEl('register-details').querySelector('[name="explorerName"]').addEventListener('input', onNameInput);
  modeEl('login').addEventListener('submit', onLoginSubmit);
  modeEl('reset').addEventListener('submit', onResetSubmit);

  // "Back" from the avatar step leaves the flow; for an unfinished account that means signing out.
  modeEl('register-avatar').querySelector('[data-go="landing"]').addEventListener('click', (e) => {
    if (completing && auth.currentUser) { e.stopPropagation(); sdk.signOut(auth); }
  }, true);
}

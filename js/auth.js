// Signing in with a username and password made by the Keeper, and the first-visit choice of alchemist.
// There is no public registration and no password recovery: the Keeper creates and resets accounts.

import { auth, sdk } from './firebase-config.js';
import { Api } from './api.js';
import { CONFIG } from './config.js';
import { avatarInfo, avatarSvg, loadAvatars } from './avatars.js';
import { busy, esc, showScreen } from './ui.js';

const screen = () => document.getElementById('screen-auth');
const modeEl = (m) => screen().querySelector(`[data-mode="${m}"]`);

let selectedAvatar = null;
let callbacks = { onSetupDone: () => {} };

/** Usernames become a private sign-in address that is never shown and never receives email. */
export function loginEmailFor(username) {
  const u = username.trim();
  if (u.includes('@')) return u; // accounts created before usernames existed
  return `${u.toLowerCase().replace(/[ _-]+/g, '-')}@${CONFIG.loginDomain}`;
}

export function newPasswordProblem(pw, confirm) {
  if (pw.length < 8) return 'Your new password needs at least 8 characters.';
  if (pw.length > 100) return 'Your new password can have at most 100 characters.';
  if (pw !== confirm) return 'The two new passwords do not match.';
  return null;
}

/** Changes the signed-in explorer's password. Firebase asks for a recent sign-in first. */
export async function changeOwnPassword(pw) {
  try {
    await sdk.updatePassword(auth.currentUser, pw);
  } catch (e) {
    if (e.code === 'auth/requires-recent-login') {
      const err = new Error('For your safety, sign out and sign in again, then choose your new password.');
      err.code = e.code;
      throw err;
    }
    throw new Error(authMessage(e));
  }
}

const FIREBASE_ERRORS = {
  'auth/weak-password': 'Choose a stronger password of at least 8 characters.',
  'auth/invalid-email': 'That username is not recognised.',
  'auth/missing-password': 'Enter your password.',
  'auth/invalid-credential': 'That username and password do not match.',
  'auth/invalid-login-credentials': 'That username and password do not match.',
  'auth/wrong-password': 'That username and password do not match.',
  'auth/user-not-found': 'That username and password do not match.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes, then try again.',
  'auth/network-request-failed': 'No connection. Check your network and try again.',
  'auth/user-disabled': 'This explorer has been suspended by the Keeper.',
  'auth/operation-not-allowed': 'Sign-in is not switched on for this game yet.',
};
export const authMessage = (e) => FIREBASE_ERRORS[e && e.code] || (e && e.message) || 'Something went wrong. Try again.';

function setMode(mode) {
  for (const el of screen().querySelectorAll('.auth-mode')) el.hidden = el.dataset.mode !== mode;
  for (const el of screen().querySelectorAll('.form-error')) el.textContent = '';
  showScreen('auth');
  const h = modeEl(mode).querySelector('h2');
  if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
}

export function openAuth() {
  setMode('login');
  modeEl('login').querySelector('[name="username"]').focus();
}

/** First sign-in: choose an alchemist and accept the terms. */
export function openSetup(state) {
  selectedAvatar = null;
  modeEl('setup').querySelector('.setup-name').textContent = state.explorer.username || '';
  modeEl('setup').reset();
  renderAvatarGrid();
  setMode('setup');
}

// ---------- alchemist choice ----------

function renderAvatarGrid() {
  const grid = modeEl('setup').querySelector('.avatar-grid');
  const list = window.__avatars || [];
  grid.innerHTML = list
    .map((a, i) => `<button type="button" class="avatar-choice" role="radio" data-id="${a.id}"
        aria-checked="${a.id === selectedAvatar}" tabindex="${(selectedAvatar ? a.id === selectedAvatar : i === 0) ? 0 : -1}"
        aria-label="${esc(a.name)}">${avatarSvg(a.id)}</button>`)
    .join('');
  updateCaption();
}

function updateCaption() {
  const form = modeEl('setup');
  const info = selectedAvatar && avatarInfo(selectedAvatar);
  form.querySelector('.avatar-caption').innerHTML = info ? `<strong>${esc(info.name)}</strong><span>${esc(info.description)}</span>` : '<span>Select a portrait to see who they are.</span>';
  form.querySelector('[data-action="setup-done"]').disabled = !selectedAvatar;
}

function selectAvatar(id, focus) {
  selectedAvatar = id;
  for (const b of modeEl('setup').querySelectorAll('.avatar-choice')) {
    const on = b.dataset.id === id;
    b.setAttribute('aria-checked', String(on));
    b.tabIndex = on ? 0 : -1;
    if (on && focus) b.focus();
  }
  updateCaption();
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

// ---------- forms ----------

async function onLoginSubmit(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const err = form.querySelector('.form-error');
  const submit = form.querySelector('[type="submit"]');
  err.textContent = '';
  const username = form.username.value.trim();
  if (!username || !form.password.value) { err.textContent = 'Enter your username and password.'; return; }
  busy(submit, true);
  try {
    await sdk.signInWithEmailAndPassword(auth, loginEmailFor(username), form.password.value);
    form.reset(); // the app's auth listener takes the explorer onward
  } catch (ex) {
    err.textContent = authMessage(ex);
  } finally {
    busy(submit, false);
  }
}

async function onSetupSubmit(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const err = form.querySelector('.form-error');
  const submit = form.querySelector('[type="submit"]');
  err.textContent = '';
  if (!selectedAvatar) { err.textContent = 'Choose an alchemist first.'; return; }
  if (!form.acceptTerms.checked) { err.textContent = 'Accept the Terms of Play and Privacy Policy to continue.'; return; }
  const newPw = form.newPassword.value;
  const wantsNewPw = Boolean(newPw || form.confirmPassword.value);
  if (wantsNewPw) {
    const problem = newPasswordProblem(newPw, form.confirmPassword.value);
    if (problem) { err.textContent = problem; form.newPassword.focus(); return; }
  }
  busy(submit, true);
  try {
    if (wantsNewPw) await changeOwnPassword(newPw);
    const state = await Api.setup({ avatarId: selectedAvatar, acceptTerms: true });
    if (wantsNewPw) state.passwordChanged = true;
    await callbacks.onSetupDone(state);
  } catch (ex) {
    err.textContent = ex.message;
  } finally {
    busy(submit, false);
  }
}

export async function initAuthScreens({ onSetupDone }) {
  callbacks.onSetupDone = onSetupDone;
  window.__avatars = await loadAvatars();
  const root = screen();

  root.addEventListener('click', (e) => {
    const choice = e.target.closest('.avatar-choice');
    if (choice && modeEl('setup').contains(choice)) selectAvatar(choice.dataset.id, false);
    const act = e.target.closest('[data-action]');
    if (!act) return;
    if (act.dataset.action === 'toggle-password') {
      const input = act.parentElement.querySelector('input');
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      act.textContent = show ? 'Hide' : 'Show';
      act.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    }
    if (act.dataset.action === 'setup-signout') sdk.signOut(auth);
  });
  modeEl('setup').querySelector('.avatar-grid').addEventListener('keydown', (e) => radiogroupKeys(e, selectAvatar));
  modeEl('login').addEventListener('submit', onLoginSubmit);
  modeEl('setup').addEventListener('submit', onSetupSubmit);
}

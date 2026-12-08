// The Keeper's Chamber: create explorer accounts (username + password), reset passwords,
// suspend, reinstate and delete. Every action is checked again by the Worker (admin claim).

import { auth, sdk } from './firebase-config.js';
import { Api } from './api.js';
import { CONFIG } from './config.js';
import { loginEmailFor, authMessage } from './auth.js';
import { busy, esc, formatSeconds, whisper } from './ui.js';

const $ = (s) => document.querySelector(s);
let players = [];

const WORDS = ['amber', 'aurora', 'cedar', 'comet', 'ember', 'fern', 'glade', 'lotus', 'lunar', 'mist', 'opal', 'raven', 'river', 'sage', 'solar', 'star', 'storm', 'tiger', 'willow', 'zephyr'];
function generatePassword() {
  const n = new Uint32Array(3);
  crypto.getRandomValues(n);
  return `${WORDS[n[0] % WORDS.length]}-${WORDS[n[1] % WORDS.length]}-${1000 + (n[2] % 9000)}`;
}

function nameProblem(raw) {
  const n = (raw || '').trim();
  if (n.length < 3) return 'Usernames need at least 3 characters.';
  if (n.length > 20) return 'Usernames can have at most 20 characters.';
  if (!/^[A-Za-z0-9][A-Za-z0-9 _-]*[A-Za-z0-9]$/.test(n)) return 'Use letters, numbers, spaces, hyphens or underscores, starting and ending with a letter or number.';
  if (/[ _-]{2,}/.test(n)) return 'Avoid repeating spaces, hyphens or underscores.';
  return null;
}

function show(which) {
  $('#admin-login').hidden = which !== 'login';
  $('#admin-denied').hidden = which !== 'denied';
  $('#admin-main').hidden = which !== 'main';
  $('#admin-signout').hidden = which === 'login';
}

function credentialsText(list) {
  const url = CONFIG.gameUrl.includes('GAME_SUBDOMAIN') ? location.origin + location.pathname.replace(/admin\.html$/, '') : CONFIG.gameUrl;
  return `The 20th Key\n${url}\n\n${list.map((p) => `Username: ${p.username}\nPassword: ${p.password}`).join('\n\n')}`;
}

function showCredentials(box, list) {
  const text = credentialsText(list);
  box.innerHTML = `<pre>${esc(text)}</pre><button class="btn btn--ghost" type="button">Copy</button>`;
  box.hidden = false;
  box.querySelector('button').onclick = async () => {
    try { await navigator.clipboard.writeText(text); whisper('Copied. Share it privately with the explorer.'); } catch { whisper('Select the text and copy it manually.', { bad: true }); }
  };
}

// ---------------- players list ----------------

async function loadPlayers() {
  const r = await Api.admin.list();
  players = r.players;
  renderPlayers();
}

function renderPlayers() {
  const q = $('#filter').value.trim().toLowerCase();
  const list = players.filter((p) => !q || p.username.toLowerCase().includes(q));
  $('#count').textContent = `(${players.length})`;
  const me = auth.currentUser && auth.currentUser.uid;
  $('.players tbody').innerHTML = list.map((p) => `<tr data-uid="${p.uid}">
    <td>${esc(p.username)}${p.isAdmin ? '<span class="tag admin">Keeper</span>' : ''}${p.setupComplete ? '' : ' <span class="quiet">(not signed in yet)</span>'}</td>
    <td><span class="tag ${p.status}">${p.status === 'suspended' ? 'Suspended' : 'Active'}</span>${p.inExpedition ? ' <span class="quiet">in the jungle</span>' : ''}</td>
    <td class="num">${p.level} / 20</td>
    <td class="num">${formatSeconds(p.totalTimeMs)}</td>
    <td class="num">${p.coins}</td>
    <td class="num">${p.expeditions}</td>
    <td class="num">${p.suspicious || 0}</td>
    <td>${p.createdAtMs ? new Date(p.createdAtMs).toLocaleDateString('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' }) : ''}</td>
    <td class="actions">
      <button data-act="password">New password</button>
      ${p.uid === me ? '' : `<button data-act="status">${p.status === 'suspended' ? 'Reinstate' : 'Suspend'}</button><button data-act="delete" class="danger">Delete</button>`}
    </td>
  </tr>`).join('') || '<tr><td colspan="9" class="quiet">No explorers yet.</td></tr>';
}

function dialog({ title, body, yes, onYes }) {
  const d = $('#admin-dialog');
  d.querySelector('h2').textContent = title;
  d.querySelector('.dialog-body').innerHTML = body;
  d.querySelector('[value="yes"]').textContent = yes;
  d.querySelector('.form-error').textContent = '';
  d.showModal();
  const yesBtn = d.querySelector('[value="yes"]');
  const handler = async (e) => {
    e.preventDefault();
    busy(yesBtn, true);
    try {
      await onYes(d);
      d.close();
      yesBtn.removeEventListener('click', handler);
    } catch (err) {
      d.querySelector('.form-error').textContent = err.message;
    } finally {
      busy(yesBtn, false);
    }
  };
  yesBtn.addEventListener('click', handler);
  d.addEventListener('close', () => yesBtn.removeEventListener('click', handler), { once: true });
}

async function onRowAction(e) {
  const b = e.target.closest('button[data-act]');
  if (!b) return;
  const uid = b.closest('tr').dataset.uid;
  const p = players.find((x) => x.uid === uid);
  if (b.dataset.act === 'password') {
    const pw = generatePassword();
    dialog({
      title: `New password for ${p.username}`,
      body: `<p>The old password stops working immediately.</p><label class="field"><span>New password</span><input name="pw" value="${esc(pw)}" minlength="8"></label>`,
      yes: 'Set password',
      onYes: async (d) => {
        const value = d.querySelector('[name="pw"]').value;
        await Api.admin.password(uid, value);
        showCredentials($('#created'), [{ username: p.username, password: value }]);
        $('#created').scrollIntoView({ block: 'center', behavior: 'smooth' });
        whisper(`Password changed for ${p.username}.`);
      },
    });
  }
  if (b.dataset.act === 'status') {
    const suspend = p.status !== 'suspended';
    dialog({
      title: `${suspend ? 'Suspend' : 'Reinstate'} ${p.username}?`,
      body: suspend ? '<p>They will be signed out, cannot sign in, and leave the Chronicle until reinstated. Their progress is kept.</p>' : '<p>They can sign in again and return to the Chronicle with their progress.</p>',
      yes: suspend ? 'Suspend' : 'Reinstate',
      onYes: async () => { await Api.admin.status(uid, suspend ? 'suspended' : 'active'); await loadPlayers(); },
    });
  }
  if (b.dataset.act === 'delete') {
    dialog({
      title: `Delete ${p.username}?`,
      body: `<p>This removes the account, its progress and its place in the Chronicle. It cannot be undone. The username becomes free again.</p><label class="field"><span>Type the username to confirm</span><input name="confirm" autocomplete="off"></label>`,
      yes: 'Delete permanently',
      onYes: async (d) => {
        if (d.querySelector('[name="confirm"]').value.trim() !== p.username) throw new Error('The username does not match.');
        await Api.admin.remove(uid);
        await loadPlayers();
        whisper(`${p.username} was deleted.`);
      },
    });
  }
}

function exportCsv() {
  const head = ['username', 'status', 'ingredients', 'spell_time_seconds', 'coins', 'expeditions', 'fair_play_flags', 'created'];
  const rows = players.map((p) => [p.username, p.status, p.level, (p.totalTimeMs / 1000).toFixed(2), p.coins, p.expeditions, p.suspicious || 0, p.createdAtMs ? new Date(p.createdAtMs).toISOString() : '']);
  const csv = [head, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = `the-20th-key-explorers-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
}

// ---------------- creating ----------------

async function onCreate(e) {
  e.preventDefault();
  const f = e.currentTarget;
  const err = f.querySelector('.form-error');
  err.textContent = '';
  const username = f.username.value.trim();
  const password = f.password.value;
  const problem = nameProblem(username);
  if (problem) { err.textContent = problem; return; }
  if (password.length < 8) { err.textContent = 'Passwords need at least 8 characters.'; return; }
  const btn = f.querySelector('[type="submit"]');
  busy(btn, true);
  try {
    await Api.admin.create(username, password, f.admin.checked);
    showCredentials($('#created'), [{ username, password }]);
    f.reset();
    f.password.value = generatePassword();
    await loadPlayers();
  } catch (ex) {
    err.textContent = ex.message;
  } finally {
    busy(btn, false);
  }
}

async function onBulk() {
  const lines = $('#bulk').value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return;
  const btn = $('#bulk-go');
  busy(btn, true);
  const made = [];
  const failed = [];
  for (const line of lines) {
    const [u, pw] = line.split(',').map((x) => (x || '').trim());
    const password = pw || generatePassword();
    const problem = nameProblem(u) || (password.length < 8 ? 'password too short' : null);
    if (problem) { failed.push(`${u || '(blank)'}: ${problem}`); continue; }
    try {
      await Api.admin.create(u, password);
      made.push({ username: u, password });
    } catch (ex) {
      failed.push(`${u}: ${ex.message}`);
    }
  }
  busy(btn, false);
  const box = $('#bulk-result');
  if (made.length) showCredentials(box, made); else { box.innerHTML = ''; box.hidden = false; }
  if (failed.length) box.insertAdjacentHTML('beforeend', `<p class="form-error">Not created:<br>${failed.map(esc).join('<br>')}</p>`);
  $('#bulk').value = failed.map((f) => f.split(':')[0]).join('\n');
  await loadPlayers();
}

// ---------------- boot ----------------

$('#admin-login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.currentTarget;
  const err = f.querySelector('.form-error');
  err.textContent = '';
  const btn = f.querySelector('[type="submit"]');
  busy(btn, true);
  try { await sdk.signInWithEmailAndPassword(auth, loginEmailFor(f.username.value), f.password.value); } catch (ex) { err.textContent = authMessage(ex); } finally { busy(btn, false); }
});
$('#admin-signout').addEventListener('click', () => sdk.signOut(auth));
$('#create-form').addEventListener('submit', onCreate);
$('#create-form [data-action="generate"]').addEventListener('click', () => { $('#create-form').password.value = generatePassword(); });
$('#create-form').password.value = generatePassword();
$('#bulk-go').addEventListener('click', onBulk);
$('#refresh').addEventListener('click', () => loadPlayers().catch((e) => whisper(e.message, { bad: true })));
$('#export').addEventListener('click', exportCsv);
$('#filter').addEventListener('input', renderPlayers);
$('.players tbody').addEventListener('click', onRowAction);

sdk.onAuthStateChanged(auth, async (user) => {
  if (!user) { show('login'); return; }
  try {
    await loadPlayers();
    show('main');
  } catch (e) {
    if (e.code === 'NOT_ADMIN') show('denied');
    else { whisper(e.message, { bad: true }); show('denied'); }
  }
});

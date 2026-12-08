// The Chronicle of Alchemists: the leaderboard as a celestial tree of tiers, and a short version
// on the laboratory's home view. Ranks come from the Worker (ingredients first, then lowest total
// spell time; equal explorers share a rank).

import { Api } from './api.js';
import { avatarSvg } from './avatars.js';
import { ingredient } from './content.js';
import { esc, formatSeconds, showScreen, whisper } from './ui.js';

let board = null; // { entries, me, total, at }
let ctx = null; // { goLab }
const FRESH_MS = 15_000;

async function load(force = false, fresh = false) {
  if (!force && board && Date.now() - board.at < FRESH_MS) return board;
  const r = await Api.leaderboard(fresh);
  board = { entries: r.entries, me: r.me, total: r.total, at: Date.now() };
  return board;
}

const auraClass = (rank) => (rank === 1 ? 'aura-gold' : rank === 2 ? 'aura-silver' : rank === 3 ? 'aura-bronze' : '');

function dots(nums) {
  const set = new Set(nums);
  return `<span class="mini-dots" aria-label="${set.size} of 20 ingredients">${Array.from({ length: 20 }, (_, i) => `<i class="${set.has(i + 1) ? 'on' : ''}"></i>`).join('')}</span>`;
}

// ---------------- home view ----------------

function homeRow(e, me) {
  return `<li class="${e.uid === me ? 'is-me' : ''}">
    <span class="hc-rank ${auraClass(e.rank)}">${e.rank}</span>
    <span class="hc-avatar">${avatarSvg(e.avatarId)}</span>
    <span class="hc-name">${esc(e.name)}${e.uid === me ? ' <em>(you)</em>' : ''}</span>
    <span class="hc-stat">${e.level}/20</span>
    <span class="hc-time">${e.level ? formatSeconds(e.totalTimeMs) : '—'}</span>
  </li>`;
}

export async function renderHomeChronicle(state, { force = false } = {}) {
  const box = document.querySelector('#screen-lab .home-chronicle');
  if (!box) return;
  try {
    let b = await load(force);
    let mine = b.entries.find((e) => e.uid === b.me);
    // Our own result just changed: fetch a fresh copy so the explorer sees it immediately.
    if (mine && state && state.progress && (mine.level !== state.progress.level || mine.totalTimeMs !== state.progress.totalTimeMs)) {
      b = await load(true, true);
      mine = b.entries.find((e) => e.uid === b.me);
    }
    const meLine = box.querySelector('.home-chronicle__me');
    meLine.textContent = mine
      ? `You stand at rank ${mine.rank} of ${b.total}, with ${mine.level} of 20 ingredients${mine.level ? ` and ${formatSeconds(mine.totalTimeMs)} of spell time` : ''}.`
      : `${b.total} explorer${b.total === 1 ? '' : 's'} in the Chronicle.`;
    const top = b.entries.slice(0, 5);
    let rows = top.map((e) => homeRow(e, b.me)).join('');
    if (mine && !top.some((e) => e.uid === b.me)) rows += `<li class="hc-gap" aria-hidden="true">⋯</li>${homeRow(mine, b.me)}`;
    box.querySelector('.home-chronicle__list').innerHTML = rows || '<li class="quiet">No explorers yet. They appear here as soon as the Keeper creates them.</li>';
  } catch (e) {
    box.querySelector('.home-chronicle__me').textContent = 'The Chronicle could not be read just now.';
  }
}

// ---------------- full Chronicle ----------------

function card(e, me) {
  const names = e.ingredients.map((n) => ingredient(`I${String(n).padStart(2, '0')}`)).filter(Boolean).map((i) => i.name);
  return `<article class="portrait ${auraClass(e.rank)}${e.uid === me ? ' is-me' : ''}" data-uid="${e.uid}" data-name="${esc(e.name.toLowerCase())}">
    <button class="portrait__main" aria-expanded="false">
      <span class="portrait__avatar">${avatarSvg(e.avatarId)}</span>
      <span class="portrait__rank">Rank ${e.rank}</span>
      <span class="portrait__name">${esc(e.name)}${e.uid === me ? ' <em>(you)</em>' : ''}</span>
      <span class="portrait__title">${esc(e.title)}</span>
      ${dots(e.ingredients)}
      <span class="portrait__stats"><span>${e.level} of 20</span><span>${e.level ? formatSeconds(e.totalTimeMs) : 'No time yet'}</span></span>
    </button>
    <div class="portrait__more" hidden>
      <dl class="stat-list">
        <dt>Total recorded time</dt><dd>${formatSeconds(e.totalTimeMs)}</dd>
        <dt>Average score</dt><dd>${formatSeconds(e.averageMs)}</dd>
        <dt>Ingredients</dt><dd>${e.level} of 20</dd>
      </dl>
      ${names.length ? `<p class="quiet">${names.map(esc).join(', ')}</p>` : ''}
    </div>
  </article>`;
}

function render() {
  const screen = document.getElementById('screen-chronicle');
  const { entries, me, total } = board;
  const mine = entries.find((e) => e.uid === me);
  screen.querySelector('.chronicle-sub').textContent = mine
    ? `${total} explorers. You stand at rank ${mine.rank}.`
    : `${total} explorers.`;

  const altar = entries.filter((e) => e.rank <= 3 && e.level > 0).slice(0, 9);
  screen.querySelector('.chronicle-altar').innerHTML = altar.length
    ? `<h3>The Celestial Altar</h3><div class="altar-row">${altar.map((e) => `<div class="altar-seat ${auraClass(e.rank)}${e.uid === me ? ' is-me' : ''}">
        <span class="altar-halo">${avatarSvg(e.avatarId)}</span>
        <span class="altar-rank">Rank ${e.rank}</span>
        <span class="altar-name">${esc(e.name)}</span>
        <span class="altar-stat">${e.level} of 20, ${formatSeconds(e.totalTimeMs)}</span>
      </div>`).join('')}</div>`
    : '<p class="quiet altar-empty">The altar waits for the first explorer to free an ingredient.</p>';

  const tiers = new Map();
  for (const e of entries) {
    if (!tiers.has(e.level)) tiers.set(e.level, []);
    tiers.get(e.level).push(e);
  }
  screen.querySelector('.chronicle-tree').innerHTML = [...tiers.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([level, list]) => `<section class="tier" data-level="${level}">
      <header class="tier__head"><span class="tier__num">${level}</span><span class="tier__label">${level === 1 ? '1 ingredient' : `${level} ingredients`}<br><small>${esc(list[0].title)}</small></span></header>
      <div class="tier__portraits">${list.map((e) => card(e, me)).join('')}</div>
    </section>`)
    .join('') || '<p class="quiet">No explorers yet.</p>';
  applySearch();
}

function applySearch() {
  const screen = document.getElementById('screen-chronicle');
  const q = screen.querySelector('#chronicle-search').value.trim().toLowerCase();
  for (const c of screen.querySelectorAll('.portrait')) c.hidden = Boolean(q) && !c.dataset.name.includes(q);
  for (const t of screen.querySelectorAll('.tier')) t.hidden = ![...t.querySelectorAll('.portrait')].some((c) => !c.hidden);
}

export async function openChronicle() {
  showScreen('chronicle');
  const screen = document.getElementById('screen-chronicle');
  screen.querySelector('.chronicle-tree').innerHTML = '<p class="quiet">Reading the Chronicle…</p>';
  try {
    await load(true, true);
    render();
  } catch (e) {
    whisper(e.message, { bad: true });
  }
}

export function initChronicle(context) {
  ctx = context;
  const screen = document.getElementById('screen-chronicle');
  screen.addEventListener('click', (e) => {
    const act = e.target.closest('[data-action]');
    if (act) {
      if (act.dataset.action === 'chronicle-back') ctx.goLab();
      if (act.dataset.action === 'chronicle-me' && board) {
        const searchBox = screen.querySelector('#chronicle-search');
        searchBox.value = '';
        applySearch();
        const mine = screen.querySelector(`.portrait[data-uid="${board.me}"]`);
        if (mine) { mine.scrollIntoView({ block: 'center', behavior: 'smooth' }); mine.querySelector('button').focus({ preventScroll: true }); }
      }
      if (act.dataset.action === 'chronicle-view') {
        const on = act.getAttribute('aria-pressed') !== 'true';
        act.setAttribute('aria-pressed', String(on));
        act.textContent = on ? 'Celestial view' : 'Compact view';
        screen.classList.toggle('is-compact', on);
      }
      return;
    }
    const main = e.target.closest('.portrait__main');
    if (main) {
      const more = main.nextElementSibling;
      const open = more.hidden;
      more.hidden = !open;
      main.setAttribute('aria-expanded', String(open));
      main.parentElement.classList.toggle('is-open', open);
    }
  });
  screen.querySelector('#chronicle-search').addEventListener('input', applySearch);
}

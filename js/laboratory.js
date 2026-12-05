// The Alchemist's Laboratory: a room of objects rather than a dashboard.
// The Jungle Portal leads to the Keeper (Milestone 2). The Chronicle opens with the leaderboard
// update, and the Chamber of Genesis after the twentieth ingredient.

import { auth, sdk } from './firebase-config.js';
import { Api, serverNow } from './api.js';
import { avatarInfo, avatarSvg } from './avatars.js';
import { radiogroupKeys } from './auth.js';
import { busy, esc, formatDuration, formatSeconds, formatWhen, whisper } from './ui.js';
import { ingredient, ingredientIndex, ingredientOrb, keySvg, location as locInfo } from './content.js';
import { tutorial } from './tutorial.js';

let ctx = null; // { getState, setState, refresh, replayPrologue, openKeeper, resumeExpedition }

const TOTAL = 20;

function levelBand(level) {
  if (level <= 0) return 0;
  if (level <= 4) return 1;
  if (level <= 8) return 2;
  if (level <= 12) return 3;
  if (level <= 16) return 4;
  if (level <= 19) return 5;
  return 6;
}

// ---------------- object artwork (simple, replaceable SVG) ----------------

function circleArt(lit = []) {
  const slots = Array.from({ length: TOTAL }, (_, i) => {
    const a = (i / TOTAL) * Math.PI * 2 - Math.PI / 2;
    const x = 100 + Math.cos(a) * 78;
    const y = 100 + Math.sin(a) * 78;
    return `<circle class="slot${lit.includes(i) ? ' is-lit' : ''}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7"/>`;
  }).join('');
  return `<svg viewBox="0 0 200 200" aria-hidden="true">
    <circle cx="100" cy="100" r="92" class="art-gold" stroke-opacity=".55"/>
    <circle cx="100" cy="100" r="64" class="art-dim"/>
    <path d="M100 36 L155 132 H45 Z" class="art-dim"/>
    <path d="M100 164 L45 68 H155 Z" class="art-dim"/>
    <circle cx="100" cy="100" r="16" class="art-gold" stroke-opacity=".7"/>
    ${slots}
  </svg>`;
}

const ART = {
  grimoire: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M18 30 C30 24 42 25 50 31 C58 25 70 24 82 30 V76 C70 70 58 71 50 77 C42 71 30 70 18 76 Z" class="art-dark"/><path d="M18 30 C30 24 42 25 50 31 C58 25 70 24 82 30 V76 C70 70 58 71 50 77 C42 71 30 70 18 76 Z M50 31 V77" class="art-gold"/><path d="M26 40 C32 38 38 38 44 41 M26 48 C32 46 38 46 44 49 M56 41 C62 38 68 38 74 40 M56 49 C62 46 68 46 74 48" class="art-dim"/></svg>`,
  offering: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M24 70 Q50 86 76 70 L72 80 Q50 92 28 80 Z" class="art-dark"/><path d="M24 70 Q50 86 76 70 M28 80 Q50 92 72 80 M24 70 L28 80 M76 70 L72 80" class="art-gold"/><rect x="45" y="44" width="10" height="26" rx="2" fill="#e9dfc7"/><path class="flame" d="M50 28 C55 35 56 40 50 44 C44 40 45 35 50 28 Z"/><circle cx="34" cy="72" r="4" class="art-gold-fill"/><circle cx="66" cy="72" r="4" class="art-gold-fill"/></svg>`,
  pouch: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M38 34 C30 44 22 56 24 70 C26 82 38 86 50 86 C62 86 74 82 76 70 C78 56 70 44 62 34 Z" fill="#5a3d16"/><path d="M38 34 C30 44 22 56 24 70 C26 82 38 86 50 86 C62 86 74 82 76 70 C78 56 70 44 62 34" class="art-gold"/><path d="M36 34 Q50 28 64 34 M42 26 Q50 32 58 26" class="art-gold"/><circle cx="50" cy="62" r="9" class="art-gold-fill"/><circle cx="50" cy="62" r="5.5" fill="none" stroke="#5a3d16" stroke-width="1.5"/></svg>`,
  hourglass: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M30 16 H70 M30 84 H70" class="art-gold" stroke-width="4"/><path d="M34 18 C34 40 48 44 48 50 C48 56 34 60 34 82 H66 C66 60 52 56 52 50 C52 44 66 40 66 18 Z" class="art-glass"/><path d="M40 76 Q50 66 60 76 Z" fill="var(--candle)" opacity=".85"/><circle cx="50" cy="56" r=".9" fill="var(--candle)"/><circle cx="50" cy="62" r=".9" fill="var(--candle)"/><path d="M38 30 l1.2 2.6 2.8 .2 -2.2 1.8 .8 2.7 -2.6 -1.6 -2.4 1.6 .7 -2.7 -2.1 -1.8 2.8 -.2z" fill="var(--violet-soft)"/></svg>`,
  keyring: `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="38" r="18" class="art-gold"/><path d="M38 52 L30 78 M30 70 h-6 M30 76 h-5" class="art-dim"/><path d="M50 56 V84 M50 74 h-6 M50 80 h-5" class="art-dim"/><path d="M62 52 L70 78 M70 70 h6 M70 76 h5" class="art-dim"/></svg>`,
  chronicle: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 88 V46 M50 62 L34 46 M50 56 L66 40 M50 46 L42 28 M50 46 L60 24" class="art-gold"/><path d="M38 88 Q50 80 62 88" class="art-gold"/><circle cx="34" cy="44" r="3" fill="var(--silver)"/><circle cx="66" cy="38" r="3" fill="var(--silver)"/><circle cx="42" cy="26" r="2.5" fill="var(--silver)"/><circle cx="60" cy="22" r="2.5" fill="var(--candle)"/><circle cx="24" cy="20" r=".8" fill="#fff"/><circle cx="78" cy="16" r=".8" fill="#fff"/></svg>`,
  rules: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M28 24 H72 V76 H28 Z" fill="#e3d3ab" opacity=".9"/><path d="M24 22 a4 4 0 0 1 8 0 V78 a4 4 0 0 1 -8 0 Z M68 22 a4 4 0 0 1 8 0 V78 a4 4 0 0 1 -8 0 Z" class="art-gold-fill"/><path d="M38 36 H62 M38 44 H62 M38 52 H58 M38 60 H62" stroke="#5a3d16" stroke-width="2" stroke-linecap="round"/></svg>`,
  portal: `<svg viewBox="0 0 100 124" aria-hidden="true"><path d="M14 120 V54 C14 26 30 8 50 8 C70 8 86 26 86 54 V120 Z" fill="#071a14"/><path d="M14 120 V54 C14 26 30 8 50 8 C70 8 86 26 86 54 V120" class="art-gold" stroke-width="3"/><path d="M24 120 V58 C24 36 36 20 50 20 C64 20 76 36 76 58 V120" class="art-dim"/><path d="M50 56 m-14 0 a14 14 0 1 0 14 -14 a9 9 0 1 0 9 9 a5 5 0 1 0 -5 5" fill="none" stroke="var(--emerald)" stroke-width="2.5" opacity=".9"/><path d="M30 104 C36 96 40 108 46 100 M56 108 C62 98 66 108 72 100" stroke="#0e5a43" stroke-width="2" fill="none"/></svg>`,
  genesis: `<svg viewBox="0 0 100 124" aria-hidden="true"><path d="M16 120 V50 C16 26 32 10 50 10 C68 10 84 26 84 50 V120 Z" fill="#0b0d17"/><path d="M16 120 V50 C16 26 32 10 50 10 C68 10 84 26 84 50 V120 M50 10 V120" class="art-gold" stroke-opacity=".6"/><circle cx="50" cy="66" r="13" fill="#0b0d17" class="art-gold"/>${Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return `<circle cx="${(50 + Math.cos(a) * 9).toFixed(1)}" cy="${(66 + Math.sin(a) * 9).toFixed(1)}" r=".9" fill="var(--gold)" opacity=".7"/>`; }).join('')}</svg>`,
};

function mirrorArt(avatarId) {
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="48" rx="30" ry="38" class="art-dark"/><foreignObject x="24" y="14" width="52" height="68"><div xmlns="http://www.w3.org/1999/xhtml" style="width:52px;height:68px;border-radius:50%/50%;overflow:hidden;opacity:.9">${avatarSvg(avatarId)}</div></foreignObject><ellipse cx="50" cy="48" rx="30" ry="38" class="art-gold" stroke-width="3"/><path d="M40 86 Q50 96 60 86" class="art-gold"/></svg>`;
}

// ---------------- objects ----------------

function objects(state) {
  const p = state.progress;
  const e = state.explorer;
  const lit = (p.acquiredIngredients || []).map(ingredientIndex).filter((i) => i >= 0);
  const verified = e.emailVerified;
  return {
    circle: { name: 'The Alchemical Circle', art: circleArt(lit), status: `${p.level} of ${TOTAL} essences` },
    grimoire: { name: 'The Ancient Grimoire', art: ART.grimoire, status: p.level ? `${p.level} legend${p.level === 1 ? '' : 's'} recorded` : 'The prologue rests within' },
    offering: {
      name: 'The Daily Offering',
      art: ART.offering,
      status: !state.daily.eligible ? 'At rest' : state.daily.claimedToday ? 'Received today' : 'Ready',
      ready: state.daily.justClaimed > 0,
    },
    pouch: { name: 'The Golden Pouch', art: ART.pouch, status: `${p.coins} Gold Coin${p.coins === 1 ? '' : 's'}` },
    mirror: { name: "The Explorer's Mirror", art: mirrorArt(e.avatarId), status: 'Your reflection' },
    portal: {
      name: 'The Jungle Portal',
      art: ART.portal,
      status: !verified ? 'Confirm your email to unseal' : state.expedition ? 'Your expedition is waiting' : p.completed ? 'The jungle is quiet' : 'The Keeper awaits',
      sealed: !verified,
      ready: Boolean(state.expedition),
    },
    rules: { name: 'The Rules of the Expedition', art: ART.rules, status: 'Read before you go' },
    hourglass: { name: 'The Celestial Hourglass', art: ART.hourglass, status: `Level ${p.level}` },
    keyring: { name: 'The Keyring of Destiny', art: ART.keyring, status: `${p.level} of ${TOTAL} keys` },
    chronicle: { name: 'The Chronicle of Alchemists', art: ART.chronicle, status: 'Opens with the next update', sealed: true },
    genesis: {
      name: 'The Chamber of Genesis',
      art: ART.genesis,
      status: p.level >= TOTAL ? 'The chamber is open' : `Sealed until ${TOTAL - p.level} more ingredients return`,
      sealed: p.level < TOTAL,
    },
  };
}

export function renderLab(state) {
  const lab = document.getElementById('screen-lab');
  const e = state.explorer;
  const p = state.progress;

  lab.querySelector('.lab-bar__avatar').innerHTML = avatarSvg(e.avatarId);
  lab.querySelector('.lab-bar__name').textContent = e.explorerName;
  lab.querySelector('.lab-bar__title').textContent = e.title;
  const coinEl = lab.querySelector('.lab-bar__coin-count');
  const prevCoins = Number(coinEl.textContent);
  coinEl.textContent = p.coins;
  if (p.coins > prevCoins) { coinEl.classList.remove('coin-gain'); void coinEl.offsetWidth; coinEl.classList.add('coin-gain'); }

  lab.querySelector('.lab-scene').dataset.levelBand = levelBand(p.level);

  const objs = objects(state);
  for (const btn of lab.querySelectorAll('.lab-scene .lab-object')) {
    const o = objs[btn.dataset.object];
    btn.classList.toggle('is-sealed', Boolean(o.sealed));
    btn.classList.toggle('is-ready', Boolean(o.ready));
    btn.setAttribute('aria-label', `${o.name}. ${o.status}`);
    btn.innerHTML = `<span class="lab-object__art">${o.art}</span><span class="lab-object__name">${esc(o.name)}</span><span class="lab-object__status">${esc(o.status)}</span>`;
  }

  renderNotice(state);
}

function renderNotice(state) {
  const n = document.querySelector('#screen-lab .lab-notice');
  const s = state.settings;
  if (s.maintenance) {
    n.innerHTML = '<p>The laboratory is being restored. Expeditions will reopen shortly.</p>';
    n.hidden = false;
  } else if (state.expedition) {
    n.innerHTML = `<p>Your expedition is still under way. The Keeper will not ask for coins again.</p>
      <div class="actions"><button class="btn btn--gold" data-action="resume-expedition">Return to the jungle</button></div>`;
    n.hidden = false;
  } else if (!state.explorer.emailVerified) {
    n.innerHTML = `<p>Confirm your email to unseal the Jungle Portal. We sent a link to <strong>${esc(auth.currentUser?.email || 'your inbox')}</strong>.</p>
      <div class="actions"><button class="btn btn--ghost" data-action="resend-verification">Send the link again</button>
      <button class="btn btn--gold" data-action="check-verification">I have confirmed it</button></div>`;
    n.hidden = false;
  } else {
    n.hidden = true;
    n.innerHTML = '';
  }
}

// ---------------- panels ----------------

const folio = () => document.getElementById('folio');
let tickTimer = null;

function openFolio(title, html, after) {
  const d = folio();
  d.querySelector('#folio-title').textContent = title;
  d.querySelector('.folio__body').innerHTML = html;
  if (!d.open) d.showModal();
  d.querySelector('.folio__close').focus();
  if (after) after(d.querySelector('.folio__body'));
}

function closeFolio() {
  clearInterval(tickTimer);
  if (folio().open) folio().close();
}

function ingredientList(ids = []) {
  if (!ids.length) return '';
  return `<ul class="essences">${ids.map((id) => { const i = ingredient(id); return i ? `<li><span class="orb-mini">${ingredientOrb(id)}</span><span><strong>${esc(i.name)}</strong><br><span class="quiet">Essence of ${esc(i.essence)}</span></span></li>` : ''; }).join('')}</ul>`;
}

const PANELS = {
  circle(state) {
    const p = state.progress;
    openFolio('The Alchemical Circle', `
      <div class="panel-circle">${circleArt(p.acquiredSlots || [])}</div>
      <p>Twenty slots wait in the stone, one for every essence of the vanished creature. When you free an ingredient from its cage, its slot will burn with light.</p>
      <p class="quiet">${p.level === 0 ? 'Every slot is dark. The circle has not been fed for centuries.' : `${p.level} of ${TOTAL} slots are lit.`}</p>
      ${ingredientList(p.acquiredIngredients)}`);
  },

  grimoire(state) {
    const p = state.progress;
    const explored = (p.exploredLocations || []).map((id) => locInfo(id)).filter(Boolean);
    openFolio('The Ancient Grimoire', `
      <section>
        <h3>The prologue</h3>
        <p>The first pages tell how the creature was unmade and why its twenty essences wait in the jungle.</p>
        <button class="btn btn--ghost" data-action="replay-prologue">Read the prologue again</button>
      </section>
      <section>
        <h3>Ingredient legends</h3>
        ${p.acquiredIngredients && p.acquiredIngredients.length ? ingredientList(p.acquiredIngredients) : '<p class="quiet">No legends yet. Each ingredient you free writes its own page here.</p>'}
      </section>
      <section>
        <h3>Explored locations</h3>
        ${explored.length ? `<ul class="ledger">${explored.map((l) => `<li><span>${esc(l.name)}</span><span class="amt">${esc(l.coord)}</span><span class="when">${esc(l.teaser)}</span></li>`).join('')}</ul>` : '<p class="quiet">The map is empty. Places where you free an ingredient are recorded here.</p>'}
      </section>
      <section>
        <h3>The tutorial</h3>
        <button class="btn btn--ghost" data-action="replay-tutorial">Replay the tutorial</button>
      </section>`);
  },

  offering(state) {
    const d = state.daily;
    const body = !d.eligible
      ? `<p>The offering rests for now. ${state.progress.completed ? 'Your expedition is complete; the jungle asks nothing more of you.' : ''}</p>`
      : `<div class="folio-figure"><span class="big">+${d.amount}</span><span class="sub">${d.claimedToday ? 'Received today' : 'Ready for you'}</span></div>
         <p>Each day the Keeper leaves ${d.amount} Gold Coins on this altar. They arrive the first time you visit the laboratory after midnight, Indian Standard Time.</p>
         <dl class="stat-list"><dt>Next offering in</dt><dd data-countdown></dd><dt>Arrives at</dt><dd>${esc(formatWhen(d.nextRewardAtMs))}</dd></dl>
         <p class="quiet" style="margin-top:1rem">Unused coins carry forward without limit. Days you miss are not repaid.</p>`;
    openFolio('The Daily Offering', body, (root) => {
      const el = root.querySelector('[data-countdown]');
      if (!el) return;
      const tick = () => {
        const left = d.nextRewardAtMs - serverNow();
        el.textContent = formatDuration(left);
        if (left <= 0) { clearInterval(tickTimer); ctx.refresh(); }
      };
      tick();
      tickTimer = setInterval(tick, 1000);
    });
  },

  async pouch(state) {
    openFolio('The Golden Pouch', `
      <div class="folio-figure"><span class="big">${state.progress.coins}</span><span class="sub">Gold Coins</span></div>
      <p class="quiet">Each expedition costs ${state.settings.expeditionCost} coins. Each spell you break returns ${state.settings.correctReward}. Coins cannot be bought, sold or given to other explorers.</p>
      <section><h3>Recent entries</h3><ul class="ledger" aria-busy="true"><li><span class="quiet">Reading the ledger…</span></li></ul></section>`);
    const list = folio().querySelector('.ledger');
    try {
      const { items } = await Api.coinHistory(20);
      list.innerHTML = items.length
        ? items.map((t) => `<li><span>${esc(t.description || t.type)}</span><span class="amt${t.amount < 0 ? ' neg' : ''}">${t.amount > 0 ? '+' : ''}${t.amount}</span><span class="when">${esc(formatWhen(t.createdAtMs))}. Balance ${t.balanceAfter}</span></li>`).join('')
        : '<li><span class="quiet">No entries yet.</span></li>';
    } catch (e) {
      list.innerHTML = `<li><span class="quiet">${esc(e.message)}</span></li>`;
    }
    list.setAttribute('aria-busy', 'false');
  },

  mirror(state) {
    const e = state.explorer;
    const info = avatarInfo(e.avatarId) || {};
    const list = window.__avatars || [];
    openFolio("The Explorer's Mirror", `
      <div class="folio-figure">
        <div style="width:120px;height:120px">${avatarSvg(e.avatarId)}</div>
        <span class="big" style="font-size:var(--step-2);margin-top:.5rem">${esc(e.explorerName)}</span>
        <span class="sub">${esc(e.title)}</span><span class="sub" data-avatar-name>${esc(info.name || '')}</span>
      </div>
      <section>
        <h3>Change your alchemist</h3>
        <p class="quiet">Appearance only. Your progress and rank stay exactly as they are.</p>
        <div class="avatar-grid avatar-grid--folio" role="radiogroup" aria-label="Alchemists">
          ${list.map((a) => `<button type="button" class="avatar-choice" role="radio" data-id="${a.id}" aria-checked="${a.id === e.avatarId}" tabindex="${a.id === e.avatarId ? 0 : -1}" aria-label="${esc(a.name)}">${avatarSvg(a.id)}</button>`).join('')}
        </div>
      </section>
      <section>
        <h3>Account</h3>
        <dl class="stat-list">
          <dt>Email</dt><dd style="font-family:var(--font-text)">${esc(auth.currentUser?.email || '')}</dd>
          <dt>Email confirmed</dt><dd>${e.emailVerified ? 'Yes' : 'Not yet'}</dd>
          <dt>Joined</dt><dd style="font-family:var(--font-text)">${esc(formatWhen(e.joinedAtMs))}</dd>
        </dl>
        <p class="quiet" style="margin-top:1rem">Your email is never shown to other explorers. To delete your account, write to ${esc('contact@audigital.in')}.</p>
        <button class="btn btn--ghost" data-action="sign-out">Sign out</button>
      </section>`, (root) => {
      const grid = root.querySelector('.avatar-grid');
      const choose = async (id, focus) => {
        if (id === ctx.getState().explorer.avatarId) return;
        const btn = grid.querySelector(`[data-id="${id}"]`);
        for (const b of grid.querySelectorAll('.avatar-choice')) { b.setAttribute('aria-checked', String(b === btn)); b.tabIndex = b === btn ? 0 : -1; }
        if (focus) btn.focus();
        try {
          await Api.changeAvatar(id);
          const s = ctx.getState();
          ctx.setState({ ...s, explorer: { ...s.explorer, avatarId: id } });
          root.querySelector('.folio-figure > div').innerHTML = avatarSvg(id);
          root.querySelector('[data-avatar-name]').textContent = (avatarInfo(id) || {}).name || '';
          whisper(`You now walk as ${(avatarInfo(id) || {}).name}.`);
        } catch (err) {
          whisper(err.message, { bad: true });
        }
      };
      grid.addEventListener('click', (ev) => { const b = ev.target.closest('.avatar-choice'); if (b) choose(b.dataset.id, false); });
      grid.addEventListener('keydown', (ev) => radiogroupKeys(ev, choose));
    });
  },

  portal(state) {
    const verified = state.explorer.emailVerified;
    openFolio('The Jungle Portal', verified
      ? `<p>Roots have grown across the arch, and the air beyond smells of rain and old stone.</p>
         <p>The Keeper has not yet taken his place at the gate. When he arrives, two Gold Coins will open the way into the jungle.</p>
         <p class="quiet">Keep your coins. They will be waiting in your pouch.</p>`
      : `<p>The portal stays sealed until you confirm your email address. This keeps the jungle fair: one explorer, one expedition.</p>
         <button class="btn btn--gold" data-action="check-verification">I have confirmed it</button>
         <button class="btn btn--ghost" data-action="resend-verification">Send the link again</button>`);
  },

  rules(state) {
    const s = state.settings;
    openFolio('The Rules of the Expedition', `<div class="rules">
      <h3>Gold Coins</h3>
      <ul>
        <li>You begin with ${s.dailyReward} Gold Coins, and the Keeper leaves ${s.dailyReward} more every day after midnight IST.</li>
        <li>Unused coins carry forward. Missed days are not repaid.</li>
        <li>Coins cannot be bought, sold or transferred.</li>
      </ul>
      <h3>Expeditions</h3>
      <ul>
        <li>Each expedition costs ${s.expeditionCost} coins and lets you search one of twenty locations.</li>
        <li>Every search reveals an enchanted cage holding one ingredient you do not yet have.</li>
        <li>Break the cage with the right spell to keep the ingredient and earn ${s.correctReward} coin back.</li>
      </ul>
      <h3>Spells</h3>
      <ul>
        <li>Each spell is a question with four inscriptions and one true answer. You have ${Math.round(s.questionDurationMs / 1000)} seconds.</li>
        <li>Your first choice is final.</li>
        <li>A wrong answer records ${Math.round(s.incorrectPenaltyMs / 1000)} seconds. A spell that fades records ${Math.round(s.timeoutPenaltyMs / 1000)} seconds.</li>
      </ul>
      <h3>The Chronicle</h3>
      <ul>
        <li>Explorers rank first by ingredients acquired, then by lowest total recorded spell time.</li>
        <li>Walking, reading and choosing take no time from your score. Only spells do.</li>
      </ul>
      <button class="btn btn--ghost" data-action="replay-tutorial">Replay the tutorial</button>
      <button class="btn btn--ghost" data-action="practice-spell">Try a practice spell</button>
    </div>`);
  },

  hourglass(state) {
    const p = state.progress;
    openFolio('The Celestial Hourglass', `
      <div class="folio-figure"><span class="big">Level ${p.level}</span><span class="sub">${esc(state.explorer.title)}</span></div>
      <dl class="stat-list">
        <dt>Total recorded time</dt><dd>${formatSeconds(p.totalTimeMs)}</dd>
        <dt>Average score</dt><dd>${formatSeconds(p.averageMs)}</dd>
        <dt>Spells broken</dt><dd>${p.successCount}</dd>
        <dt>Spells failed or faded</dt><dd>${p.failCount + p.timeoutCount}</dd>
      </dl>
      <p class="quiet" style="margin-top:1rem">Average score is your total recorded time divided by the ingredients you hold. Lower is better.</p>`);
  },

  keyring(state) {
    const ids = state.progress.acquiredIngredients || [];
    openFolio('The Keyring of Destiny', ids.length
      ? `<p>${ids.length} of ${TOTAL} Mystic Keys hang from the ring.</p>
         <ul class="keys">${ids.map((id) => { const i = ingredient(id); return `<li><span class="key-art">${keySvg(id)}</span><span><strong>${esc(i.key)}</strong><br><span class="quiet">${esc(i.name)}</span></span></li>`; }).join('')}</ul>`
      : `<p>The ring is empty. Every spell you break forges a Mystic Key, and each key is shaped by the ingredient it freed.</p>`);
  },

  chronicle() {
    openFolio('The Chronicle of Alchemists', `<p>A great tree of light will one day hold the portrait of every explorer, rising tier by tier with their progress.</p>
      <p class="quiet">Its pages are still blank. The Chronicle opens once explorers begin returning from the jungle.</p>`);
  },

  genesis(state) {
    const left = TOTAL - state.progress.level;
    openFolio('The Chamber of Genesis', `<p>A door of black stone, sealed with a ring of twenty dim points.</p>
      <p class="quiet">It will not open until all twenty ingredients rest in the Alchemical Circle. ${left} remain.</p>`);
  },
};

// ---------------- events ----------------

async function checkVerification(button) {
  busy(button, true);
  try {
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    await ctx.refresh();
    if (ctx.getState().explorer.emailVerified) {
      whisper('Email confirmed. The portal recognises you.');
      closeFolio();
    } else {
      whisper('Not confirmed yet. Open the link in the email, then try again.', { bad: true });
    }
  } catch (e) {
    whisper(e.message, { bad: true });
  } finally {
    busy(button, false);
  }
}

async function resendVerification(button) {
  busy(button, true);
  try {
    await sdk.sendEmailVerification(auth.currentUser, { url: location.origin + location.pathname });
    whisper('A new confirmation link is on its way. Check your spam folder too.');
  } catch (e) {
    whisper(e.code === 'auth/too-many-requests' ? 'Links were sent recently. Wait a few minutes, then try again.' : e.message, { bad: true });
  } finally {
    busy(button, false);
  }
}

export function initLab(context) {
  ctx = context;
  const lab = document.getElementById('screen-lab');

  lab.addEventListener('click', (e) => {
    const obj = e.target.closest('[data-object]');
    if (obj) {
      const st = ctx.getState();
      if (obj.dataset.object === 'portal' && st.explorer.emailVerified) { ctx.openKeeper(); return; }
      PANELS[obj.dataset.object](st);
      return;
    }
    const act = e.target.closest('[data-action]');
    if (!act) return;
    if (act.dataset.action === 'check-verification') checkVerification(act);
    if (act.dataset.action === 'resend-verification') resendVerification(act);
    if (act.dataset.action === 'resume-expedition') ctx.resumeExpedition(ctx.getState().expedition);
  });

  const d = folio();
  d.addEventListener('click', async (e) => {
    if (e.target === d) { closeFolio(); return; }
    const act = e.target.closest('[data-action]');
    if (!act) return;
    switch (act.dataset.action) {
      case 'close-folio': closeFolio(); break;
      case 'sign-out': closeFolio(); await sdk.signOut(auth); break;
      case 'replay-prologue': closeFolio(); await ctx.replayPrologue(); break;
      case 'replay-tutorial': closeFolio(); tutorial.labTour(true); break;
      case 'practice-spell': closeFolio(); tutorial.practice(); break;
      case 'check-verification': checkVerification(act); break;
      case 'resend-verification': resendVerification(act); break;
      default:
    }
  });
  d.addEventListener('close', () => clearInterval(tickTimer));
}

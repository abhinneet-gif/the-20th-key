// The opening prologue: sixteen short scenes. Tap, Space or Enter to continue; Skip ends it.

import { esc, prefersReducedMotion, showScreen } from './ui.js';

let prologue = null;

async function loadPrologue() {
  if (prologue) return prologue;
  const res = await fetch('data/story.json');
  prologue = (await res.json()).prologue;
  return prologue;
}

/** Plays the prologue and resolves when it ends or is skipped. */
export async function playPrologue() {
  const scenes = await loadPrologue();
  const screen = document.getElementById('screen-prologue');
  const stage = screen.querySelector('.prologue-stage');
  const text = screen.querySelector('.prologue-text');
  const progress = screen.querySelector('.prologue-progress');
  const nextBtn = screen.querySelector('[data-action="prologue-next"]');
  const skipBtn = screen.querySelector('[data-action="prologue-skip"]');

  progress.innerHTML = scenes.map(() => '<i></i>').join('');
  showScreen('prologue');
  nextBtn.focus({ preventScroll: true });

  return new Promise((resolve) => {
    let i = -1;
    let timer = null;

    const finish = () => {
      clearTimeout(timer);
      stage.removeEventListener('click', advance);
      nextBtn.removeEventListener('click', advance);
      skipBtn.removeEventListener('click', finish);
      document.removeEventListener('keydown', onKey);
      resolve();
    };

    function show(idx) {
      const scene = scenes[idx];
      stage.dataset.mood = scene.mood;
      const step = prefersReducedMotion() ? 0 : 900;
      text.innerHTML = scene.lines
        .map((l, k) => `<p style="animation-delay:${k * step}ms">${esc(l)}</p>`)
        .join('');
      [...progress.children].forEach((dot, k) => dot.classList.toggle('on', k <= idx));
      nextBtn.textContent = idx === scenes.length - 1 ? 'Enter the laboratory' : 'Continue';
      // Auto-advance after enough time to read comfortably.
      const chars = scene.lines.join(' ').length;
      clearTimeout(timer);
      timer = setTimeout(advance, 2600 + chars * 55 + scene.lines.length * step);
    }

    function advance(e) {
      if (e) e.stopPropagation();
      i += 1;
      if (i >= scenes.length) return finish();
      show(i);
    }

    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); finish(); }
      else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        if (document.activeElement && document.activeElement.tagName === 'BUTTON') return; // the button's own click handles it
        e.preventDefault();
        advance();
      }
    }

    stage.addEventListener('click', advance);
    nextBtn.addEventListener('click', advance);
    skipBtn.addEventListener('click', finish);
    document.addEventListener('keydown', onKey);
    advance();
  });
}
